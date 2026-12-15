import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from '@/components/common/Navbar';
import { Footer } from '@/components/common/Footer';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { WebsiteLayout } from '@/components/layout/WebsiteLayout';
import { GraduationCap, Building2, ShieldCheck } from 'lucide-react';

// Website Section Homepages
import { CareerHubHome } from '@/pages/websites/CareerHubHome';
import { EmployerSuiteHome } from '@/pages/websites/EmployerSuiteHome';
import { GovernanceDeskHome } from '@/pages/websites/GovernanceDeskHome';

// Public Pages
import { LandingPage } from '@/pages/public/LandingPage';
import { InternshipsPage } from '@/pages/public/InternshipsPage';
import { InternshipDetailPage } from '@/pages/public/InternshipDetailPage';
import { CompaniesPage } from '@/pages/public/CompaniesPage';
import { CompanyDetailPage } from '@/pages/public/CompanyDetailPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ForgotPasswordPage } from '@/pages/public/ForgotPasswordPage';

// Student Portal Pages
import { StudentDashboard } from '@/pages/student/StudentDashboard';
import { StudentProfilePage } from '@/pages/student/StudentProfilePage';
import { StudentInternshipsPage } from '@/pages/student/StudentInternshipsPage';
import { StudentApplicationsPage } from '@/pages/student/StudentApplicationsPage';
import { StudentApplicationDetailPage } from '@/pages/student/StudentApplicationDetailPage';
import { StudentResumePage } from '@/pages/student/StudentResumePage';
import { StudentNotificationsPage } from '@/pages/student/StudentNotificationsPage';
import { StudentPaymentsPage } from '@/pages/student/StudentPaymentsPage';
import { StudentSettingsPage } from '@/pages/student/StudentSettingsPage';

// Company Portal Pages
import { CompanyDashboard } from '@/pages/company/CompanyDashboard';
import { CompanyProfilePage } from '@/pages/company/CompanyProfilePage';
import { CompanyInternshipsPage } from '@/pages/company/CompanyInternshipsPage';
import { CreateInternshipPage } from '@/pages/company/CreateInternshipPage';
import { EditInternshipPage } from '@/pages/company/EditInternshipPage';
import { CompanyApplicantsPage } from '@/pages/company/CompanyApplicantsPage';
import { CompanyApplicantDetailPage } from '@/pages/company/CompanyApplicantDetailPage';
import { CompanyAnalyticsPage } from '@/pages/company/CompanyAnalyticsPage';
import { CompanyPaymentsPage } from '@/pages/company/CompanyPaymentsPage';
import { CompanySettingsPage } from '@/pages/company/CompanySettingsPage';

// Admin Portal Pages
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminStudentsPage } from '@/pages/admin/AdminStudentsPage';
import { AdminCompaniesPage } from '@/pages/admin/AdminCompaniesPage';
import { AdminInternshipsPage } from '@/pages/admin/AdminInternshipsPage';
import { AdminApplicationsPage } from '@/pages/admin/AdminApplicationsPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';

const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

const CareerHubLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <WebsiteLayout
    websiteName="Student Career Hub"
    websiteCode="Website 01"
    tagline="Academic Internship Discovery, Resume & Fee Management"
    basePath="/career-hub"
    accent="blue"
    icon={GraduationCap}
    dashboardPath="/career-hub/dashboard"
    allowedRole="STUDENT"
    navLinks={[
      { to: '/career-hub', label: 'Hub Home', end: true },
      { to: '/career-hub/internships', label: 'Internships' },
      { to: '/career-hub/applications', label: 'Applications' },
      { to: '/career-hub/resume', label: 'Resume Vault' },
      { to: '/career-hub/payments', label: 'Payments' },
      { to: '/career-hub/dashboard', label: 'Dashboard' },
    ]}
  >
    {children}
  </WebsiteLayout>
);

const EmployerSuiteLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <WebsiteLayout
    websiteName="Employer Recruitment Suite"
    websiteCode="Website 02"
    tagline="Corporate Internship Publishing, Screening & Pipeline CRM"
    basePath="/employer-suite"
    accent="indigo"
    icon={Building2}
    dashboardPath="/employer-suite/dashboard"
    allowedRole="COMPANY"
    navLinks={[
      { to: '/employer-suite', label: 'Suite Home', end: true },
      { to: '/employer-suite/companies', label: 'Companies' },
      { to: '/employer-suite/internships', label: 'My Postings', end: true },
      { to: '/employer-suite/internships/create', label: 'Post Role' },
      { to: '/employer-suite/applicants', label: 'Applicants' },
      { to: '/employer-suite/dashboard', label: 'Dashboard' },
    ]}
  >
    {children}
  </WebsiteLayout>
);

const GovernanceDeskLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <WebsiteLayout
    websiteName="Governance & Payment Desk"
    websiteCode="Website 03"
    tagline="Institutional Verification, Financial Oversight & Audit Logs"
    basePath="/governance-desk"
    accent="emerald"
    icon={ShieldCheck}
    dashboardPath="/governance-desk/dashboard"
    allowedRole="ADMIN"
    showRegisterButton={false}
    navLinks={[
      { to: '/governance-desk', label: 'Desk Home', end: true },
      { to: '/governance-desk/companies', label: 'Verifications' },
      { to: '/governance-desk/payments', label: 'Payments' },
      { to: '/governance-desk/reports', label: 'Reports' },
      { to: '/governance-desk/audit-logs', label: 'Audit Logs' },
      { to: '/governance-desk/dashboard', label: 'Dashboard' },
    ]}
  >
    {children}
  </WebsiteLayout>
);

export const App: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={
          <PublicLayout>
            <LandingPage />
          </PublicLayout>
        }
      />
      <Route
        path="/internships"
        element={
          <PublicLayout>
            <InternshipsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/internships/:id"
        element={
          <PublicLayout>
            <InternshipDetailPage />
          </PublicLayout>
        }
      />
      <Route
        path="/companies"
        element={
          <PublicLayout>
            <CompaniesPage />
          </PublicLayout>
        }
      />
      <Route
        path="/companies/:id"
        element={
          <PublicLayout>
            <CompanyDetailPage />
          </PublicLayout>
        }
      />
      <Route
        path="/login"
        element={
          <PublicLayout>
            <LoginPage />
          </PublicLayout>
        }
      />
      <Route
        path="/register"
        element={
          <PublicLayout>
            <RegisterPage />
          </PublicLayout>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicLayout>
            <ForgotPasswordPage />
          </PublicLayout>
        }
      />

      {/* ===================================================================== */}
      {/* WEBSITE 1: Student Career & Internship Hub (/career-hub/*)            */}
      {/* ===================================================================== */}
      <Route
        path="/career-hub"
        element={
          <CareerHubLayout>
            <CareerHubHome />
          </CareerHubLayout>
        }
      />
      <Route
        path="/career-hub/internships"
        element={
          <CareerHubLayout>
            <InternshipsPage />
          </CareerHubLayout>
        }
      />
      <Route
        path="/career-hub/internships/:id"
        element={
          <CareerHubLayout>
            <InternshipDetailPage />
          </CareerHubLayout>
        }
      />
      <Route
        path="/career-hub/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/profile"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentProfilePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/applications"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentApplicationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/applications/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentApplicationDetailPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/resume"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentResumePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/notifications"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentNotificationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/payments"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/career-hub/settings"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentSettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* ===================================================================== */}
      {/* WEBSITE 2: Employer & Talent Recruitment Suite (/employer-suite/*)    */}
      {/* ===================================================================== */}
      <Route
        path="/employer-suite"
        element={
          <EmployerSuiteLayout>
            <EmployerSuiteHome />
          </EmployerSuiteLayout>
        }
      />
      <Route
        path="/employer-suite/companies"
        element={
          <EmployerSuiteLayout>
            <CompaniesPage />
          </EmployerSuiteLayout>
        }
      />
      <Route
        path="/employer-suite/companies/:id"
        element={
          <EmployerSuiteLayout>
            <CompanyDetailPage />
          </EmployerSuiteLayout>
        }
      />
      <Route
        path="/employer-suite/dashboard"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/profile"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyProfilePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/internships"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyInternshipsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/internships/create"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CreateInternshipPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/internships/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <EditInternshipPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/applicants"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyApplicantsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/applicants/:id"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyApplicantDetailPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/analytics"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyAnalyticsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/payments"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employer-suite/settings"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanySettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* ===================================================================== */}
      {/* WEBSITE 3: Placement Governance & Payment Desk (/governance-desk/*)   */}
      {/* ===================================================================== */}
      <Route
        path="/governance-desk"
        element={
          <GovernanceDeskLayout>
            <GovernanceDeskHome />
          </GovernanceDeskLayout>
        }
      />
      <Route
        path="/governance-desk/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/students"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminStudentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/companies"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminCompaniesPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/internships"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminInternshipsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/applications"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminApplicationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/payments"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/reports"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminReportsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminAuditLogsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/governance-desk/settings"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminSettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* Student Portal Routes */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/profile"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentProfilePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/internships"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentInternshipsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/applications"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentApplicationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/applications/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentApplicationDetailPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/resume"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentResumePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/notifications"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentNotificationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/payments"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/settings"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PortalLayout>
              <StudentSettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* Company Portal Routes */}
      <Route
        path="/company/dashboard"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/profile"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyProfilePage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/internships"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyInternshipsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/internships/create"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CreateInternshipPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/internships/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <EditInternshipPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/applicants"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyApplicantsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/applicants/:id"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyApplicantDetailPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/analytics"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyAnalyticsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/payments"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanyPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/company/settings"
        element={
          <ProtectedRoute allowedRoles={['COMPANY']}>
            <PortalLayout>
              <CompanySettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* Administrator Portal Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminDashboard />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminStudentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/companies"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminCompaniesPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/internships"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminInternshipsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminApplicationsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminPaymentsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminReportsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminAuditLogsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <PortalLayout>
              <AdminSettingsPage />
            </PortalLayout>
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
export default App;

