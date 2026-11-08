import { Request, Response, NextFunction } from 'express';
import { Graduate } from '../../models/Graduate';
import { CertificateRequest } from '../../models/CertificateRequest';
import { Certificate } from '../../models/Certificate';
import { Clearance } from '../../models/Clearance';
import { DelegationRequest } from '../../models/DelegationRequest';
import { CorrectionRequest } from '../../models/CorrectionRequest';
import { VerificationRequest } from '../../models/VerificationRequest';
import { Payment } from '../../models/Payment';

export class AnalyticsController {
  async getDashboardMetrics(_req: Request, res: Response, next: NextFunction) {
    try {
      const [
        totalGraduates,
        totalCertificateRequests,
        pendingCertificateRequests,
        issuedCertificates,
        rejectedCertificateRequests,
        pendingDelegations,
        pendingCorrections,
        totalVerifications,
        verifiedCount,
        totalPaymentsAgg,
        clearances,
      ] = await Promise.all([
        Graduate.countDocuments(),
        CertificateRequest.countDocuments(),
        CertificateRequest.countDocuments({ requestStatus: { $in: ['submitted', 'under_review'] } }),
        Certificate.countDocuments({ verificationStatus: 'valid' }),
        CertificateRequest.countDocuments({ requestStatus: 'rejected' }),
        DelegationRequest.countDocuments({ status: 'pending' }),
        CorrectionRequest.countDocuments({ status: { $in: ['pending', 'under_review', 'escalated'] } }),
        VerificationRequest.countDocuments(),
        VerificationRequest.countDocuments({ verificationStatus: 'verified' }),
        Payment.aggregate([
          { $match: { status: 'completed' } },
          { $group: { _id: null, totalRevenue: { $sum: '$amount' }, count: { $sum: 1 } } },
        ]),
        Clearance.find().select('overallStatus stages'),
      ]);

      // Calculate clearance stats
      let completedClearanceCount = 0;
      let inProgressClearanceCount = 0;
      let pendingClearanceCount = 0;

      const departmentBreakdown: Record<string, { approved: number; pending: number; rejected: number }> = {
        student_affairs: { approved: 0, pending: 0, rejected: 0 },
        finance: { approved: 0, pending: 0, rejected: 0 },
        library: { approved: 0, pending: 0, rejected: 0 },
        military_education: { approved: 0, pending: 0, rejected: 0 },
      };

      clearances.forEach((c) => {
        if (c.overallStatus === 'completed') completedClearanceCount++;
        else if (c.overallStatus === 'in_progress') inProgressClearanceCount++;
        else pendingClearanceCount++;

        c.stages.forEach((s) => {
          if (!departmentBreakdown[s.department]) {
            departmentBreakdown[s.department] = { approved: 0, pending: 0, rejected: 0 };
          }
          if (s.status === 'approved') departmentBreakdown[s.department].approved++;
          else if (s.status === 'rejected') departmentBreakdown[s.department].rejected++;
          else departmentBreakdown[s.department].pending++;
        });
      });

      // Calculate approval rate
      const totalDecided = issuedCertificates + rejectedCertificateRequests;
      const approvalRate = totalDecided > 0 ? Math.round((issuedCertificates / totalDecided) * 100) : 100;

      // Certificate type distribution
      const certTypeBreakdown = await Certificate.aggregate([
        { $group: { _id: '$certificateType', count: { $sum: 1 } } },
      ]);

      res.json({
        success: true,
        data: {
          summary: {
            totalGraduates,
            totalCertificateRequests,
            pendingCertificateRequests,
            issuedCertificates,
            approvalRate,
            pendingDelegations,
            pendingCorrections,
            totalVerifications,
            verifiedCompanyRequests: verifiedCount,
            totalRevenueEgp: totalPaymentsAgg[0]?.totalRevenue || 0,
            completedClearanceCount,
            inProgressClearanceCount,
            pendingClearanceCount,
          },
          departmentBreakdown,
          certTypeBreakdown: certTypeBreakdown.map((item) => ({
            type: item._id,
            count: item.count,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
