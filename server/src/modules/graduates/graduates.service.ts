import { Graduate } from '../../models/Graduate';
import { User } from '../../models/User';
import { DocumentRecord } from '../../models/Document';
import { Clearance } from '../../models/Clearance';
import { Certificate } from '../../models/Certificate';
import { CertificateRequest } from '../../models/CertificateRequest';
import { NotFoundError, ForbiddenError } from '../../utils/errors';

export class GraduatesService {
  async getProfileByUserId(userId: string) {
    const graduate = await Graduate.findOne({ userId });
    if (!graduate) {
      throw new NotFoundError('ملف الخريج غير موجود');
    }
    const clearance = await Clearance.findOne({ graduateId: graduate._id });
    const documents = await DocumentRecord.find({ ownerId: graduate._id });
    const certificates = await Certificate.find({ graduateId: graduate._id });

    return {
      graduate,
      clearance,
      documents,
      certificates,
    };
  }

  async getGraduateDetailsForAdmin(graduateId: string) {
    const graduate = await Graduate.findById(graduateId).populate('userId', 'email accountStatus lastLogin');
    if (!graduate) {
      throw new NotFoundError('سجل الخريج غير موجود');
    }
    const clearance = await Clearance.findOne({ graduateId: graduate._id });
    const documents = await DocumentRecord.find({ ownerId: graduate._id });
    const certificateRequests = await CertificateRequest.find({ graduateId: graduate._id });
    const issuedCertificates = await Certificate.find({ graduateId: graduate._id });

    return {
      graduate,
      clearance,
      documents,
      certificateRequests,
      issuedCertificates,
    };
  }

  async searchGraduates(query: {
    searchTerm?: string;
    faculty?: string;
    graduationYear?: number;
    round?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 15;
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (query.searchTerm) {
      const term = query.searchTerm.trim();
      const regex = new RegExp(term, 'i');

      // Also search by student User email
      const matchingUsers = await User.find({ email: regex, role: 'student' }).select('_id');
      const userIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { 'personalInformation.fullNameAr': regex },
        { 'personalInformation.fullNameEn': regex },
        { studentId: regex },
        { nationalId: regex },
        ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
      ];
    }

    if (query.faculty) {
      filter['academicInformation.faculty'] = query.faculty;
    }

    if (query.graduationYear) {
      filter['academicInformation.graduationYear'] = query.graduationYear;
    }

    if (query.round) {
      filter['academicInformation.graduationRound'] = query.round;
    }

    const [graduates, total] = await Promise.all([
      Graduate.find(filter)
        .populate('userId', 'email accountStatus')
        .sort({ 'academicInformation.graduationYear': -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Graduate.countDocuments(filter),
    ]);

    return {
      graduates,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateContactInfo(graduateId: string, currentUserId: string, currentUserRole: string, phone: string, address: string) {
    const graduate = await Graduate.findById(graduateId);
    if (!graduate) {
      throw new NotFoundError('ملف الخريج غير موجود');
    }

    if (currentUserRole !== 'admin' && graduate.userId.toString() !== currentUserId) {
      throw new ForbiddenError('لا يمكنك تعديل بيانات خريج آخر');
    }

    graduate.personalInformation.phone = phone.trim();
    graduate.personalInformation.address = address.trim();
    await graduate.save();

    return graduate;
  }
}

