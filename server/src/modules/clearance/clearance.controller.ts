import { Request, Response, NextFunction } from 'express';
import { ClearanceService } from './clearance.service';
import { z } from 'zod';
import { ClearanceDepartment, ClearanceStageStatus, OverallClearanceStatus } from '../../../../shared/types';

const clearanceService = new ClearanceService();

export const updateStageSchema = z.object({
  body: z.object({
    department: z.enum(['student_affairs', 'finance', 'library', 'military_education']),
    status: z.enum(['pending', 'in_review', 'approved', 'rejected', 'action_required']),
    comments: z.string().optional(),
  }),
});

export class ClearanceController {
  async getMyClearance(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const data = await clearanceService.getMyClearance(userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getClearanceByGraduateId(req: Request, res: Response, next: NextFunction) {
    try {
      const { graduateId } = req.params;
      const data = await clearanceService.getClearanceByGraduateId(graduateId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, department, stageStatus, search, page, limit } = req.query;
      const data = await clearanceService.listClearanceRecords({
        status: status as OverallClearanceStatus,
        department: department as ClearanceDepartment,
        stageStatus: stageStatus as ClearanceStageStatus,
        search: search as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateStage(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { department, status, comments } = req.body;

      const updated = await clearanceService.updateStageStatus({
        clearanceId: id,
        department,
        newStatus: status,
        comments,
        reviewerId: req.user!.userId,
        reviewerName: req.user!.name,
        reviewerRole: req.user!.role,
        reviewerDept: req.user!.department,
      });

      res.json({
        success: true,
        message: 'تم تحديث حالة القسم بسجل إخلاء الطرف بنجاح',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  async checkEligibility(req: Request, res: Response, next: NextFunction) {
    try {
      const { graduateId } = req.params;
      const result = await clearanceService.checkEligibility(graduateId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

