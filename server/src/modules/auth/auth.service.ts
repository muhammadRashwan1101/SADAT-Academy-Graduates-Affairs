import { User } from '../../models/User';
import { Graduate } from '../../models/Graduate';
import { Company } from '../../models/Company';
import { LocalAuthenticationAdapter } from '../../integrations/AuthenticationAdapter';
import { BadRequestError, UnauthorizedError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { UserRole } from '../../../../shared/types';

const authAdapter = new LocalAuthenticationAdapter();

export class AuthService {
  async login(emailOrStudentId: string, password: string, ipAddress?: string) {
    const trimmed = emailOrStudentId.trim();

    // Check if logging in via Student ID
    let user = await User.findOne({ email: trimmed.toLowerCase() });
    if (!user) {
      // Try finding student by studentId
      const graduate = await Graduate.findOne({ studentId: trimmed.toUpperCase() });
      if (graduate) {
        user = await User.findById(graduate.userId);
      }
    }

    if (!user) {
      throw new UnauthorizedError('بيانات الدخول غير صحيحة، يرجى التأكد من البريد الإلكتروني أو الرقم الأكاديمي وكلمة المرور');
    }

    if (user.accountStatus !== 'active') {
      throw new UnauthorizedError('هذا الحساب معطل أو قيد المراجعة الإدارية. يرجى مراجعة إدارة شؤون الخريجين.');
    }

    const isMatch = await authAdapter.comparePassword(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('بيانات الدخول غير صحيحة');
    }

    user.lastLogin = new Date();
    await user.save();

    const token = authAdapter.generateToken({
      userId: user._id.toString(),
      role: user.role,
      department: user.department,
      email: user.email,
      name: user.name,
    });

    let extraProfile: any = null;
    if (user.role === 'student') {
      extraProfile = await Graduate.findOne({ userId: user._id });
    } else if (user.role === 'company') {
      extraProfile = await Company.findOne({ userId: user._id });
    }

    await recordAuditLog({
      actorId: user._id.toString(),
      actorRole: user.role,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id.toString(),
      ipAddress,
      notes: `User ${user.email} signed in successfully`,
    });

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        accountStatus: user.accountStatus,
        lastLogin: user.lastLogin,
      },
      profile: extraProfile,
    };
  }

  async getCurrentUser(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new UnauthorizedError();
    }

    let extraProfile: any = null;
    if (user.role === 'student') {
      extraProfile = await Graduate.findOne({ userId: user._id });
    } else if (user.role === 'company') {
      extraProfile = await Company.findOne({ userId: user._id });
    }

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        accountStatus: user.accountStatus,
      },
      profile: extraProfile,
    };
  }
}

