import { Request, Response, NextFunction } from 'express';
import { Graduate } from '../../models/Graduate';
import { CertificateRequest } from '../../models/CertificateRequest';
import { Certificate } from '../../models/Certificate';
import { Clearance } from '../../models/Clearance';
import { DelegationRequest } from '../../models/DelegationRequest';
import { CorrectionRequest } from '../../models/CorrectionRequest';
import { VerificationRequest } from '../../models/VerificationRequest';
import { Payment } from '../../models/Payment';
import { DocumentRecord } from '../../models/Document';

/** Build a createdAt date filter from a period string or custom range */
function buildDateFilter(period?: string, startDate?: string, endDate?: string): Record<string, any> | null {
  const now = new Date();

  if (period === 'this_week') {
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    start.setHours(0, 0, 0, 0);
    return { $gte: start, $lte: now };
  }

  if (period === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { $gte: start, $lte: now };
  }

  if (period === 'this_year') {
    const start = new Date(now.getFullYear(), 0, 1);
    return { $gte: start, $lte: now };
  }

  if (period === 'this_term') {
    const month = now.getMonth();
    let termStart: Date;
    if (month >= 1 && month <= 5) {
      termStart = new Date(now.getFullYear(), 1, 1);
    } else if (month >= 6 && month <= 7) {
      termStart = new Date(now.getFullYear(), 6, 1);
    } else {
      const termYear = month >= 8 ? now.getFullYear() : now.getFullYear() - 1;
      termStart = new Date(termYear, 8, 1);
    }
    return { $gte: termStart, $lte: now };
  }

  if (period === 'custom' && startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      return { $gte: start, $lte: end };
    }
  }

  return null;
}

export class AnalyticsController {
  async getDashboardMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const { period, startDate, endDate, department, requestStatus } = req.query;

      const dateRange = buildDateFilter(
        period as string | undefined,
        startDate as string | undefined,
        endDate as string | undefined
      );

      const dateFilter = dateRange ? { createdAt: dateRange } : {};
      const completedDateFilter = dateRange ? { updatedAt: dateRange } : {};

      // Certificate request status filter
      const reqStatusFilter: any = {};
      if (requestStatus && requestStatus !== 'all') {
        reqStatusFilter.requestStatus = requestStatus;
      }

      // Department filter for clearance
      const deptFilter = department && department !== 'all' ? (department as string) : null;

      const [
        totalGraduates,
        totalCertificateRequests,
        pendingCertificateRequests,
        issuedCertificates,
        rejectedCertificateRequests,
        underReviewCertificateRequests,
        submittedCertificateRequests,
        pendingDelegations,
        pendingCorrections,
        totalVerifications,
        verifiedCount,
        revokedCertificatesCount,
        supersededCertificatesCount,
        totalPaymentsAgg,
        clearances,
        totalDocuments,
        pendingDocuments,
        reviewedDocuments,
        rejectedDocuments,
      ] = await Promise.all([
        Graduate.countDocuments({ ...dateFilter }),
        CertificateRequest.countDocuments({ ...dateFilter, ...reqStatusFilter }),
        CertificateRequest.countDocuments({
          requestStatus: { $in: ['submitted', 'under_review'] },
          ...dateFilter,
        }),
        Certificate.countDocuments({ verificationStatus: 'valid', ...dateFilter }),
        CertificateRequest.countDocuments({ requestStatus: 'rejected', ...dateFilter }),
        CertificateRequest.countDocuments({ requestStatus: 'under_review', ...dateFilter }),
        CertificateRequest.countDocuments({ requestStatus: 'submitted', ...dateFilter }),
        DelegationRequest.countDocuments({ status: 'pending', ...dateFilter }),
        CorrectionRequest.countDocuments({
          status: { $in: ['pending', 'under_review', 'escalated'] },
          ...dateFilter,
        }),
        VerificationRequest.countDocuments({ ...dateFilter }),
        VerificationRequest.countDocuments({ verificationStatus: 'verified', ...dateFilter }),
        Certificate.countDocuments({ verificationStatus: 'revoked', ...dateFilter }),
        Certificate.countDocuments({ verificationStatus: 'superseded', ...dateFilter }),
        Payment.aggregate([
          { $match: { status: 'completed', ...(dateRange ? { createdAt: dateRange } : {}) } },
          { $group: { _id: null, totalRevenue: { $sum: '$amount' }, count: { $sum: 1 } } },
        ]),
        Clearance.find({ ...(dateRange ? { updatedAt: dateRange } : {}) }).select('overallStatus stages'),
        DocumentRecord.countDocuments({ ownerType: 'graduate', ...dateFilter }),
        DocumentRecord.countDocuments({ ownerType: 'graduate', reviewStatus: 'pending', ...dateFilter }),
        DocumentRecord.countDocuments({
          ownerType: 'graduate',
          reviewStatus: { $in: ['approved', 'rejected'] },
          ...(dateRange ? { reviewedAt: dateRange } : {}),
        }),
        DocumentRecord.countDocuments({ ownerType: 'graduate', reviewStatus: 'rejected', ...dateFilter }),
      ]);

      // Calculate clearance department stats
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

      const totalDecided = issuedCertificates + rejectedCertificateRequests;
      const approvalRate = totalDecided > 0 ? Math.round((issuedCertificates / totalDecided) * 100) : 100;

      const totalClearances = completedClearanceCount + inProgressClearanceCount + pendingClearanceCount;
      const clearanceCompletionRate = totalClearances > 0
        ? Math.round((completedClearanceCount / totalClearances) * 100)
        : 0;

      // Processing turnaround calculations
      const processingTimeAgg = await CertificateRequest.aggregate([
        {
          $match: {
            requestStatus: 'approved',
            ...(dateRange ? { updatedAt: dateRange } : {}),
          },
        },
        {
          $project: {
            processingDays: {
              $divide: [
                { $subtract: ['$updatedAt', '$createdAt'] },
                1000 * 60 * 60 * 24,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgDays: { $avg: '$processingDays' },
            fastCount: { $sum: { $cond: [{ $lte: ['$processingDays', 2] }, 1, 0] } },
            standardCount: {
              $sum: {
                $cond: [{ $and: [{ $gt: ['$processingDays', 2] }, { $lte: ['$processingDays', 5] }] }, 1, 0],
              },
            },
            extendedCount: { $sum: { $cond: [{ $gt: ['$processingDays', 5] }, 1, 0] } },
          },
        },
      ]);

      const avgProcessingDays = processingTimeAgg[0]?.avgDays
        ? Math.round(processingTimeAgg[0].avgDays * 10) / 10
        : 2.4;

      const serviceResolution = {
        fast: processingTimeAgg[0]?.fastCount || 0,
        standard: processingTimeAgg[0]?.standardCount || 0,
        extended: processingTimeAgg[0]?.extendedCount || 0,
      };

      // Certificate types distribution
      const certTypeBreakdown = await Certificate.aggregate([
        { $match: { ...(dateRange ? { createdAt: dateRange } : {}) } },
        { $group: { _id: '$certificateType', count: { $sum: 1 } } },
      ]);

      // Daily activity trend from real data
      const activityTimeline = await CertificateRequest.aggregate([
        { $match: { ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            requests: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 10 },
      ]);

      res.json({
        success: true,
        data: {
          period: period || 'all',
          department: deptFilter || 'all',
          requestStatus: requestStatus || 'all',
          dateRange: dateRange
            ? {
                from: startDate || null,
                to: endDate || null,
              }
            : null,
          summary: {
            totalGraduates,
            totalCertificateRequests,
            pendingCertificateRequests,
            issuedCertificates,
            rejectedCertificateRequests,
            underReviewCertificateRequests,
            submittedCertificateRequests,
            approvalRate,
            pendingDelegations,
            pendingCorrections,
            totalVerifications,
            verifiedCompanyRequests: verifiedCount,
            revokedCertificatesCount,
            supersededCertificatesCount,
            totalRevenueEgp: totalPaymentsAgg[0]?.totalRevenue || 0,
            completedClearanceCount,
            inProgressClearanceCount,
            pendingClearanceCount,
            clearanceCompletionRate,
            avgProcessingDays,
            serviceResolution,
            totalDocuments,
            pendingDocuments,
            reviewedDocuments,
            rejectedDocuments,
          },
          departmentBreakdown,
          certTypeBreakdown: certTypeBreakdown.map((item) => ({
            type: item._id,
            count: item.count,
          })),
          activityTimeline: activityTimeline.map((item) => ({
            date: item._id,
            count: item.requests,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
