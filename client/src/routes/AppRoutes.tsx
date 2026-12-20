import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';

// Auth & Public
import { LoginPage } from '../features/auth/LoginPage';
import { UnauthorizedPage } from '../features/auth/UnauthorizedPage';
import { PublicVerificationPage } from '../features/verification/PublicVerificationPage';

// Student
import { StudentPortalSelector } from '../features/student/StudentPortalSelector';
import { StudentDashboard } from '../features/student/StudentDashboard';
import { StudentProfile } from '../features/student/StudentProfile';
import { ClearanceTracking } from '../features/student/ClearanceTracking';
import { DocumentUploadCenter } from '../features/student/DocumentUploadCenter';
import { CertificateRequestPage } from '../features/student/CertificateRequestPage';
import { MyRequestsPage } from '../features/student/MyRequestsPage';
import { IssuedCertificatesPage } from '../features/student/IssuedCertificatesPage';
import { DelegationPage } from '../features/student/DelegationPage';
import { CorrectionPage } from '../features/student/CorrectionPage';
import { OcrScannerPage } from '../features/student/OcrScannerPage';

// Admin
import { AdminDashboard } from '../features/admin/AdminDashboard';
import { GraduateRecordsPage } from '../features/admin/GraduateRecordsPage';
import { AdminRequestsPage } from '../features/admin/AdminRequestsPage';
import { AdminClearancePage } from '../features/admin/AdminClearancePage';
import { AdminCertificatesPage } from '../features/admin/AdminCertificatesPage';
import { AdminDelegationsPage } from '../features/admin/AdminDelegationsPage';
import { AdminCorrectionsPage } from '../features/admin/AdminCorrectionsPage';
import { AdminVerificationsPage } from '../features/admin/AdminVerificationsPage';
import { AdminAnalyticsPage } from '../features/admin/AdminAnalyticsPage';
import { AdminUsersPage } from '../features/admin/AdminUsersPage';
import { AdminDocumentReviewPage } from '../features/admin/AdminDocumentReviewPage';

// Company
import { CompanyDashboard } from '../features/company/CompanyDashboard';
import { CompanyNewRequestPage } from '../features/company/CompanyNewRequestPage';
import { CompanyHistoryPage } from '../features/company/CompanyHistoryPage';

export const AppRoutes: React.FC = () => {
  const { user, token } = useAuth();

  const getRootRedirect = () => {
    if (!token || !user) return <Navigate to="/login" replace />;
    if (user.role === 'admin' || user.role === 'department_reviewer') return <Navigate to="/admin" replace />;
    if (user.role === 'company') return <Navigate to="/company" replace />;
    return <Navigate to="/portal" replace />;
  };

  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={getRootRedirect()} />

      {/* Public Pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify" element={<PublicVerificationPage />} />
      <Route path="/verify/:serialNumber" element={<PublicVerificationPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Student Portal Entry & Graduates Affairs (Protected) */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/portal" element={<StudentPortalSelector />} />
        <Route element={<AppLayout />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/clearance" element={<ClearanceTracking />} />
          <Route path="/student/documents" element={<DocumentUploadCenter />} />
          <Route path="/student/request-certificate" element={<CertificateRequestPage />} />
          <Route path="/student/requests" element={<MyRequestsPage />} />
          <Route path="/student/certificates" element={<IssuedCertificatesPage />} />
          <Route path="/student/delegation" element={<DelegationPage />} />
          <Route path="/student/corrections" element={<CorrectionPage />} />
          <Route path="/student/ocr-scanner" element={<OcrScannerPage />} />
        </Route>
      </Route>

      {/* Admin Portal (Protected) */}
      <Route element={<ProtectedRoute allowedRoles={['admin', 'department_reviewer']} />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/graduates" element={<GraduateRecordsPage />} />
          <Route path="/admin/requests" element={<AdminRequestsPage />} />
          <Route path="/admin/clearance" element={<AdminClearancePage />} />
          <Route path="/admin/certificates" element={<AdminCertificatesPage />} />
          <Route path="/admin/delegations" element={<AdminDelegationsPage />} />
          <Route path="/admin/corrections" element={<AdminCorrectionsPage />} />
          <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/document-reviews" element={<AdminDocumentReviewPage />} />
        </Route>
      </Route>

      {/* Company Portal (Protected) */}
      <Route element={<ProtectedRoute allowedRoles={['company']} />}>
        <Route element={<AppLayout />}>
          <Route path="/company" element={<CompanyDashboard />} />
          <Route path="/company/new-request" element={<CompanyNewRequestPage />} />
          <Route path="/company/history" element={<CompanyHistoryPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

