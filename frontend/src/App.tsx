import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { SessionTimeoutWrapper } from './components/auth/SessionTimeoutWrapper';

import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

import { LandingPage } from './pages/public/LandingPage';
import { PublicServicesPortalPage } from './pages/public/PublicServicesPortalPage';
import { EScholarPage } from './pages/public/EScholarPage';
import { ScholarEguidePage } from './pages/public/ScholarEguidePage';
import { ScholarProgAvailablePage } from './pages/public/ScholarProgAvailablePage';
import { BursaryProgramsPage } from './pages/public/BursaryProgramsPage';
import { WorkStudyProgramsPage } from './pages/public/WorkStudyProgramsPage';
import { ContactPage } from './pages/public/ContactPage';
import { NewsroomPage } from './pages/public/NewsroomPage';
import { MobileAppPage } from './pages/public/MobileAppPage';
import { NewsroomAdminPage } from './pages/admin/NewsroomAdminPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';

import { DashboardPage } from './pages/DashboardPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { ScholarshipsPage } from './pages/ScholarshipsPage';
import { KeepQueryRedirect } from './components/auth/KeepQueryRedirect';
import { ScholarshipApplyPage } from './pages/ScholarshipApplyPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { DocumentVaultPage } from './pages/DocumentVaultPage';
import { DocumentViewerPage } from './pages/DocumentViewerPage';
import { MessagesPage } from './pages/MessagesPage';
import { CalendarPage } from './pages/CalendarPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotificationDetailPage } from './pages/NotificationDetailPage';
import { SupportPage } from './pages/SupportPage';
import { ProfileManagementPage } from './pages/ProfileManagementPage';
import { AdminPartnerSchoolsPage } from './pages/admin/AdminPartnerSchoolsPage';

import { ReportsModulePage } from './pages/admin/ReportsModulePage';
import { StudentProfilesSearchPage } from './pages/admin/StudentProfilesSearchPage';
import { ApplicationReviewQueuePage } from './pages/admin/ApplicationReviewQueuePage';

import { StudentEvaluationsPage } from './pages/supervisor/StudentEvaluationsPage';
import { EnrollmentVerificationPage } from './pages/supervisor/EnrollmentVerificationPage';
import { MyAssignedStudentsPage } from './pages/supervisor/MyAssignedStudentsPage';
import { SupervisorWorkStudyPage } from './pages/supervisor/SupervisorWorkStudyPage';
import { ApplicantReviewPage } from './pages/shared/ApplicantReviewPage';

import { AcademicMonitoringPage } from './pages/school/AcademicMonitoringPage';
import { BudgetPage } from './pages/treasury/BudgetPage';
import { ReconciliationPage } from './pages/treasury/ReconciliationPage';
import { PayrollAuthorizationPage } from './pages/treasury/PayrollAuthorizationPage';
import { PayoutLedgerPage } from './pages/treasury/PayoutLedgerPage';
import { WalletReviewPage } from './pages/treasury/WalletReviewPage';

import { BasicFormPage } from './pages/student/BasicFormPage';
import { ApplicationForm } from './pages/student/ApplicationForm';
import { SchoolAidDistributionPage } from './pages/student/SchoolAidDistributionPage';
import { StudentRegistryPage } from './pages/student/StudentRegistryPage';
import { EducationMonitoringReportsPage } from './pages/student/EducationMonitoringReportsPage';

import { ScholarshipQuizPage } from './pages/student/ScholarshipQuizPage';
import { SmartRecommendationsPage } from './pages/student/SmartRecommendationsPage';
import { OneClickRenewalPage } from './pages/student/OneClickRenewalPage';
import { SurveysPage } from './pages/student/SurveysPage';
import { BatchVerificationPage } from './pages/school/BatchVerificationPage';

import { UserManagementPage } from './pages/admin/UserManagementPage';
import { SuperAdminPage } from './pages/admin/SuperAdminPage';
import { RolePermissionManagementPage } from './pages/admin/RolePermissionManagementPage';
import { SystemConfigPage } from './pages/admin/SystemConfigPage';
import { MasterStudentDatabasePage } from './pages/admin/MasterStudentDatabasePage';
import { EmployerManagementPage } from './pages/admin/EmployerManagementPage';
import { FundPoolsManagementPage } from './pages/admin/FundPoolsManagementPage';
import { BursaryManagementPage } from './pages/admin/BursaryManagementPage';
import { WorkStudyManagementPage } from './pages/admin/WorkStudyManagementPage';
import { SystemWorkflowsPage } from './pages/admin/SystemWorkflowsPage';
import { ApiIntegrationsPage } from './pages/admin/ApiIntegrationsPage';
import { SystemLogsPage } from './pages/admin/SystemLogsPage';
import { DatabaseManagementPage } from './pages/admin/DatabaseManagementPage';
import { MaintenanceModePage } from './pages/admin/MaintenanceModePage';
import { SecurityManagementPage } from './pages/admin/SecurityManagementPage';

import { AdvancedAnalyticsPage } from './pages/admin/AdvancedAnalyticsPage';

import { WebSocketProvider } from './context/WebSocketContext';
import { ResponsiveToaster } from './components/common/ResponsiveToaster';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TermsConditionsPage } from './pages/public/TermsConditionsPage';
import { RefundPolicyPage } from './pages/public/RefundPolicyPage';
import { CookiePolicyPage } from './pages/public/CookiePolicyPage';
import { SchoolVerificationPage } from './pages/public/SchoolVerificationPage';
import { SessionLockModal } from './components/common/SessionLockModal';

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <WebSocketProvider>
            <BrowserRouter>
              <SessionLockModal />
              <ResponsiveToaster />
              <CookieConsentBanner />
              <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/education-scholarship" element={<Navigate to="/" replace />} />
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/scholar-eguide" element={<ScholarEguidePage />} />
          <Route path="/scholarship-eguide" element={<ScholarEguidePage />} />
          <Route path="/scholar-prog-available" element={<ScholarProgAvailablePage />} />
          <Route path="/bursary-programs" element={<BursaryProgramsPage />} />
          <Route path="/work-study-programs" element={<WorkStudyProgramsPage />} />
          <Route path="/scholarships" element={<KeepQueryRedirect to="/scholar-prog-available" />} />
          <Route path="/bursaries" element={<KeepQueryRedirect to="/bursary-programs" />} />
          <Route path="/bursary" element={<KeepQueryRedirect to="/bursary-programs" />} />
          <Route path="/work-study" element={<KeepQueryRedirect to="/work-study-programs" />} />
          <Route path="/workstudy" element={<KeepQueryRedirect to="/work-study-programs" />} />
          <Route path="/apply/work-study" element={<KeepQueryRedirect to="/work-study-programs" />} />
          <Route path="/campus-aid-hub" element={<PublicServicesPortalPage />} />
          <Route path="/public" element={<PublicServicesPortalPage />} />
          <Route path="/e-scholar" element={<EScholarPage />} />
          <Route path="/escholar" element={<EScholarPage />} />
          <Route path="/e%20scholar" element={<EScholarPage />} />
          <Route path="/eservices/education-scholarship" element={<EScholarPage />} />
          <Route path="/student/application-form" element={<ApplicationForm />} />
          <Route path="/application-form" element={<ApplicationForm />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/newsroom" element={<NewsroomPage />} />
          <Route path="/mobile-app" element={<MobileAppPage />} />
          <Route path="/app" element={<Navigate to="/mobile-app" replace />} />
          <Route path="/download" element={<Navigate to="/mobile-app" replace />} />
          <Route path="/announcements" element={<Navigate to="/newsroom?tab=announcements" replace />} />
          <Route path="/news" element={<Navigate to="/newsroom" replace />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsConditionsPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/verify-school/:token" element={<SchoolVerificationPage />} />
          <Route path="/404" element={<NotFoundPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<RegisterPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />

          <Route path="/renewal" element={<OneClickRenewalPage />} />
          <Route path="/student/renewal" element={<OneClickRenewalPage />} />

          <Route element={<ProtectedRoute />}>
            {/* Full-page file viewer, outside the portal layout so the file gets the whole screen. */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/documents/:id/view" element={<SessionTimeoutWrapper><DocumentViewerPage /></SessionTimeoutWrapper>} />
            </Route>
            <Route element={<SessionTimeoutWrapper><AppLayout /></SessionTimeoutWrapper>}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route path="/admin/home" element={<DashboardPage />} />
              <Route path="/student/dashboard" element={<DashboardPage />} />
              <Route path="/supervisor/dashboard" element={<DashboardPage />} />
              <Route path="/school/dashboard" element={<DashboardPage />} />
              <Route path="/treasury/dashboard" element={<DashboardPage />} />
              <Route path="/system-admin/dashboard" element={<DashboardPage />} />
              <Route path="/basic-form" element={<BasicFormPage />} />
              <Route path="/apply" element={<OpportunitiesPage />} />
              <Route path="/reports" element={<ReportsModulePage />} />
              <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                <Route path="/apply/scholarship" element={<ScholarshipApplyPage />} />
                <Route path="/applications" element={<ApplicationsPage />} />
                <Route path="/applications/certificate" element={<ApplicationsPage />} />
                <Route path="/certificate" element={<ApplicationsPage />} />
                <Route path="/documents" element={<DocumentVaultPage />} />
              </Route>
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/notifications/:id" element={<NotificationDetailPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/student/registry" element={<StudentRegistryPage />} />
              <Route path="/student-registry" element={<StudentRegistryPage />} />
              <Route path="/student/profile" element={<StudentRegistryPage />} />
              <Route path="/profile" element={<ProfileManagementPage />} />
              <Route path="/profile-management" element={<ProfileManagementPage />} />
              <Route path="/settings" element={<ProfileManagementPage />} />
              <Route path="/user/profile" element={<ProfileManagementPage />} />

              <Route path="/quiz" element={<ScholarshipQuizPage />} />
              <Route path="/recommendations" element={<SmartRecommendationsPage />} />
              <Route path="/surveys" element={<SurveysPage />} />

              <Route element={<ProtectedRoute allowedRoles={['admin', 'system_admin', 'school_coordinator']} />}>
                <Route path="/admin/partner-schools" element={<AdminPartnerSchoolsPage />} />
                <Route path="/admin/partners" element={<AdminPartnerSchoolsPage />} />
                <Route path="/school/partner-schools" element={<AdminPartnerSchoolsPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['admin', 'system_admin']} />}>
                <Route path="/admin/review-queue" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/application-review" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/review" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/queue" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/applications" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/review-applications" element={<ApplicationReviewQueuePage />} />
                <Route path="/admin/endorsements" element={<BatchVerificationPage />} />
                <Route path="/admin/scholarships" element={<ScholarshipsPage />} />
                <Route path="/admin/school-aid-distribution" element={<SchoolAidDistributionPage />} />
                <Route path="/school-aid-distribution" element={<SchoolAidDistributionPage />} />
                <Route path="/admin/student-registry" element={<StudentRegistryPage />} />
                <Route path="/student-registry" element={<StudentRegistryPage />} />
                <Route path="/admin/education-reports" element={<EducationMonitoringReportsPage />} />
                <Route path="/education-reports" element={<EducationMonitoringReportsPage />} />
                <Route path="/admin/reports" element={<ReportsModulePage />} />
                <Route path="/admin/student-profiles" element={<StudentProfilesSearchPage />} />
                <Route path="/analytics" element={<AdvancedAnalyticsPage />} />
              </Route>

              {/* Supervisors handle work-study only. */}
              <Route element={<ProtectedRoute allowedRoles={['supervisor', 'admin', 'system_admin']} />}>
                <Route path="/supervisor/work-study" element={<SupervisorWorkStudyPage />} />
                <Route path="/work-study/applicants/:id" element={<ApplicantReviewPage />} />
              </Route>

              {/* Scholarship evaluation and enrollment pages: admins only. */}
              <Route element={<ProtectedRoute allowedRoles={['admin', 'system_admin']} />}>
                <Route path="/supervisor/evaluations" element={<StudentEvaluationsPage />} />
                <Route path="/supervisor/enrollment-verification" element={<EnrollmentVerificationPage />} />
                <Route path="/supervisor/enrollment" element={<EnrollmentVerificationPage />} />
                <Route path="/supervisor/assigned-students" element={<MyAssignedStudentsPage />} />
                <Route path="/supervisor/endorsements" element={<BatchVerificationPage />} />
                <Route path="/supervisor/endorsements/*" element={<BatchVerificationPage />} />
                <Route path="/supervisor/batch-verification" element={<BatchVerificationPage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['school_coordinator', 'system_admin', 'admin']} />}>
                <Route path="/school/portal" element={<EnrollmentVerificationPage />} />
                <Route path="/school/enrollment" element={<EnrollmentVerificationPage />} />
                <Route path="/school/batch-verification" element={<BatchVerificationPage />} />
                <Route path="/school/batch-verification/*" element={<BatchVerificationPage />} />
                <Route path="/school/endorsements" element={<BatchVerificationPage />} />
                <Route path="/school/endorsements/*" element={<BatchVerificationPage />} />
                <Route path="/school/endorsement" element={<BatchVerificationPage />} />
                <Route path="/school/endorsement/*" element={<BatchVerificationPage />} />
                <Route path="/school/academic" element={<AcademicMonitoringPage />} />
                <Route path="/school/academic-monitoring" element={<AcademicMonitoringPage />} />
                <Route path="/school/reports" element={<ReportsModulePage />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['treasury', 'system_admin', 'admin']} />}>
                <Route path="/treasury/payroll" element={<PayrollAuthorizationPage />} />
                <Route path="/treasury/authorization" element={<PayrollAuthorizationPage />} />
                <Route path="/treasury/budget" element={<BudgetPage />} />
                <Route path="/treasury/payouts" element={<PayoutLedgerPage />} />
                <Route path="/treasury/wallets" element={<WalletReviewPage />} />
                <Route path="/treasury/reports" element={<ReportsModulePage />} />
                <Route path="/treasury/reconciliation" element={<ReconciliationPage />} />
              </Route>
              
              <Route element={<ProtectedRoute allowedRoles={['system_admin', 'admin']} />}>
                <Route path="/admin/super" element={<SuperAdminPage />} />
                <Route path="/admin/super-admin" element={<SuperAdminPage />} />
                <Route path="/admin/users" element={<UserManagementPage />} />
                <Route path="/admin/roles" element={<RolePermissionManagementPage />} />
                <Route path="/admin/roles-permissions" element={<RolePermissionManagementPage />} />
                <Route path="/admin/config" element={<SystemConfigPage />} />
                <Route path="/admin/system-config" element={<SystemConfigPage />} />
                <Route path="/admin/students" element={<MasterStudentDatabasePage />} />
                <Route path="/admin/master-students" element={<MasterStudentDatabasePage />} />
                <Route path="/admin/master-student-db" element={<MasterStudentDatabasePage />} />
                <Route path="/admin/employers" element={<EmployerManagementPage />} />
                <Route path="/admin/bursaries" element={<BursaryManagementPage />} />
                <Route path="/admin/work-study" element={<WorkStudyManagementPage />} />
                <Route path="/admin/newsroom" element={<NewsroomAdminPage />} />
                <Route path="/admin/funds" element={<FundPoolsManagementPage />} />
                <Route path="/admin/fund-pools" element={<FundPoolsManagementPage />} />
                <Route path="/admin/workflows" element={<SystemWorkflowsPage />} />
                <Route path="/admin/integrations" element={<ApiIntegrationsPage />} />
                <Route path="/admin/api-integrations" element={<ApiIntegrationsPage />} />
                <Route path="/admin/logs" element={<SystemLogsPage />} />
                <Route path="/admin/system-logs" element={<SystemLogsPage />} />
                <Route path="/admin/database" element={<DatabaseManagementPage />} />
                <Route path="/admin/maintenance" element={<MaintenanceModePage />} />
                <Route path="/admin/security" element={<SecurityManagementPage />} />
                <Route path="/admin/backups" element={<DatabaseManagementPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
          </WebSocketProvider>
        </AuthProvider>
    </LanguageProvider>
  </ThemeProvider>
  );
}

export default App;