import { Clearance } from '../../models/Clearance';
import { Graduate } from '../../models/Graduate';
import { Notification } from '../../models/Notification';
import { ClearanceDepartment, ClearanceStageStatus, OverallClearanceStatus } from '../../../../shared/types';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';

export class ClearanceService {
  async getMyClearance(userId: string) {
    const graduate = await Graduate.findOne({ userId });
    if (!graduate) {
      throw new NotFoundError('سجل الخريج غير موجود');
    }
    let clearance = await Clearance.findOne({ graduateId: graduate._id });
    if (!clearance) {
      // Initialize clearance if not already present
      clearance = await this.initializeClearance(graduate._id.toString(), graduate.studentId);
    }
    return { clearance, graduate };
  }

  async getClearanceByGraduateId(graduateId: string) {
    const clearance = await Clearance.findOne({ graduateId }).populate('graduateId');
    if (!clearance) {
      throw new NotFoundError('سجل إخلاء الطرف غير موجود');
    }
    return clearance;
  }

  async listClearanceRecords(query: {
    status?: OverallClearanceStatus;
    department?: ClearanceDepartment;
    stageStatus?: ClearanceStageStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status) {
      filter.overallStatus = query.status;
    }
    if (query.department && query.stageStatus) {
      filter.stages = {
        $elemMatch: {
          department: query.department,
          status: query.stageStatus,
        },
      };
    } else if (query.department) {
      filter['stages.department'] = query.department;
    }

    if (query.search) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.studentId = regex;
    }

    const [records, total] = await Promise.all([
      Clearance.find(filter)
        .populate('graduateId')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Clearance.countDocuments(filter),
    ]);

    return {
      records,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStageStatus(params: {
    clearanceId: string;
    department: ClearanceDepartment;
    newStatus: ClearanceStageStatus;
    comments?: string;
    reviewerId: string;
    reviewerName: string;
    reviewerRole: string;
    reviewerDept?: string;
  }) {
    const { clearanceId, department, newStatus, comments, reviewerId, reviewerName, reviewerRole, reviewerDept } = params;

    // Permissions check
    if (reviewerRole !== 'admin') {
      if (reviewerRole !== 'department_reviewer' || reviewerDept !== department) {
        throw new ForbiddenError(`غير مصرح لك باعتماد قسم (${department})`);
      }
    }

    if (['rejected', 'action_required'].includes(newStatus) && (!comments || comments.trim().length === 0)) {
      throw new BadRequestError('يجب كتابة سبب أو ملاحظات واضحة للخريج عند الرفض أو طلب إجراء.');
    }

    const clearance = await Clearance.findById(clearanceId);
    if (!clearance) {
      throw new NotFoundError('سجل إخلاء الطرف غير موجود');
    }

    const stage = clearance.stages.find((s) => s.department === department);
    if (!stage) {
      throw new NotFoundError(`قسم (${department}) غير موجود بسجل إخلاء الطرف`);
    }

    const previousStatus = stage.status;
    stage.status = newStatus;
    stage.reviewedBy = reviewerId as any;
    stage.reviewedByName = reviewerName;
    stage.reviewedAt = new Date().toISOString();
    stage.comments = comments || (newStatus === 'approved' ? 'تمت الموافقة واعتماد إخلاء الطرف' : '');

    stage.auditTrail.push({
      status: newStatus,
      changedBy: reviewerId,
      changedByName: reviewerName,
      changedAt: new Date().toISOString(),
      comments: stage.comments,
    });

    // Recompute overall status
    const allApproved = clearance.stages.every((s) => s.status === 'approved');
    const anyRejected = clearance.stages.some((s) => s.status === 'rejected');
    const anyInReview = clearance.stages.some((s) => s.status === 'in_review' || s.status === 'action_required');

    if (allApproved) {
      clearance.overallStatus = 'completed';
      clearance.completedAt = new Date();
    } else if (anyRejected) {
      clearance.overallStatus = 'rejected';
    } else if (anyInReview || clearance.stages.some((s) => s.status === 'approved')) {
      clearance.overallStatus = 'in_progress';
    } else {
      clearance.overallStatus = 'pending';
    }

    await clearance.save();

    // Notify Graduate
    const graduate = await Graduate.findById(clearance.graduateId);
    if (graduate) {
      let title = `تحديث إخلاء طرف: ${stage.departmentNameAr}`;
      let msg = `تم تحديث حالة إخلاء الطرف لقسم (${stage.departmentNameAr}) إلى: ${newStatus}`;
      if (newStatus === 'approved') {
        msg = `تم اعتماد إخلاء الطرف بنجاح من (${stage.departmentNameAr}).`;
      } else if (newStatus === 'rejected') {
        msg = `تم رفض إخلاء الطرف من (${stage.departmentNameAr}). السبب: ${comments}`;
      } else if (newStatus === 'action_required') {
        msg = `مطلوب إجراء من قبلك لقسم (${stage.departmentNameAr}): ${comments}`;
      }

      await Notification.create({
        recipientId: graduate.userId,
        title,
        message: msg,
        type: newStatus === 'approved' ? 'success' : newStatus === 'rejected' ? 'error' : 'warning',
        relatedEntity: { entityType: 'Clearance', entityId: clearance._id.toString() },
      });
    }

    await recordAuditLog({
      actorId: reviewerId,
      actorRole: reviewerRole,
      action: 'CLEARANCE_STAGE_UPDATED',
      entityType: 'Clearance',
      entityId: clearance._id.toString(),
      previousState: { department, status: previousStatus },
      newState: { department, status: newStatus, comments },
    });

    return clearance;
  }

  async checkEligibility(graduateId: string): Promise<{ eligible: boolean; outstandingDepartments: string[]; clearance: any }> {
    const clearance = await Clearance.findOne({ graduateId });
    if (!clearance) {
      return {
        eligible: false,
        outstandingDepartments: ['شؤون الطلاب', 'الحسابات والخزينة', 'المكتبة المركزية', 'التربية العسكرية'],
        clearance: null,
      };
    }

    const pendingStages = clearance.stages.filter((s) => s.status !== 'approved');
    const eligible = pendingStages.length === 0;

    return {
      eligible,
      outstandingDepartments: pendingStages.map((s) => s.departmentNameAr),
      clearance,
    };
  }

  async initializeClearance(graduateId: string, studentId: string) {
    const defaultStages: any[] = [
      {
        department: 'student_affairs',
        departmentNameAr: 'شؤون الطلاب والامتحانات',
        departmentNameEn: 'Student Affairs & Exams',
        status: 'pending',
        auditTrail: [{
          status: 'pending',
          changedBy: 'SYSTEM',
          changedByName: 'النظام الآلي لشؤون الخريجين',
          changedAt: new Date().toISOString(),
          comments: 'فتح ملف إخلاء طرف الخريج',
        }],
      },
      {
        department: 'finance',
        departmentNameAr: 'الحسابات والخزينة',
        departmentNameEn: 'Accounts & Treasury',
        status: 'pending',
        auditTrail: [{
          status: 'pending',
          changedBy: 'SYSTEM',
          changedByName: 'النظام الآلي لشؤون الخريجين',
          changedAt: new Date().toISOString(),
          comments: 'فتح ملف إخلاء طرف الخريج',
        }],
      },
      {
        department: 'library',
        departmentNameAr: 'المكتبة المركزية والأبحاث',
        departmentNameEn: 'Central Library & Research',
        status: 'pending',
        auditTrail: [{
          status: 'pending',
          changedBy: 'SYSTEM',
          changedByName: 'النظام الآلي لشؤون الخريجين',
          changedAt: new Date().toISOString(),
          comments: 'فتح ملف إخلاء طرف الخريج',
        }],
      },
      {
        department: 'military_education',
        departmentNameAr: 'إدارة التربية العسكرية',
        departmentNameEn: 'Military Education Directorate',
        status: 'pending',
        auditTrail: [{
          status: 'pending',
          changedBy: 'SYSTEM',
          changedByName: 'النظام الآلي لشؤون الخريجين',
          changedAt: new Date().toISOString(),
          comments: 'فتح ملف إخلاء طرف الخريج',
        }],
      },
    ];

    const clearance = await Clearance.create({
      graduateId,
      studentId,
      overallStatus: 'pending',
      stages: defaultStages,
    });

    // Link to graduate document
    await Graduate.findByIdAndUpdate(graduateId, { clearanceId: clearance._id });

    return clearance;
  }
}

