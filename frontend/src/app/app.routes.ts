import { Routes } from '@angular/router';
import { ConfidentialPage } from './pages/staff/confidential-page';
import { AiWorkspacePage } from './pages/ai/ai-workspace-page';
import { DesignSystemPage } from './pages/design-system/design-system';
import { ForgotPage } from './pages/register/forgot-page';
import { HomePage } from './pages/home/home-page';
import { LoginPage } from './pages/login/login-page';
import { ProfilePage } from './pages/profile/profile-page';
import { RegisterStepPage } from './pages/register/register-step-page';
import { CasePage } from './pages/requests/case-page';
import { DraftPage } from './pages/requests/draft-page';
import { Por1Page } from './pages/requests/por1-page';
import { Por2Page } from './pages/requests/por2-page';
import { Por2aPage } from './pages/requests/por2a-page';
import { Por3Page } from './pages/requests/por3-page';
import { Por3aPage } from './pages/requests/por3a-page';
import { Por4Page } from './pages/requests/por4-page';
import { Por5Page } from './pages/requests/por5-page';
import { Por6Page } from './pages/requests/por6-page';
import { Por7Page } from './pages/requests/por7-page';
import { Por8Page } from './pages/requests/por8-page';
import { SgPage } from './pages/requests/sg-page';
import { FormUploadPage } from './pages/requests/form-upload-page';
import { ApplicantDeskPage } from './pages/requests/applicant-desk-page';
import { filingGuard } from './pages/requests/filing-guard';
import { QnReplyPage } from './pages/requests/qn-reply-page';
import { InterestJoinPage } from './pages/requests/interest-join-page';
import { ProxyJoinPage } from './pages/requests/proxy-join-page';
import { CofilerJoinPage } from './pages/requests/cofiler-join-page';
import { RequestsPage } from './pages/requests/requests-page';
import { StaffChatPage } from './pages/requests/staff-chat-page';
import { BureauPage } from './pages/staff/bureau-page';
import { BureauStepPage } from './pages/staff/bureau-step';
import { CaseRegistryPage } from './pages/staff/case-registry-page';
import { OtherCommitteePage } from './pages/staff/other-committee-page';
import { StaffHomePage } from './pages/staff/staff-home-page';
import { StaffTaskPage } from './pages/staff/staff-task-page';
import { AdminUsersPage } from './pages/admin/admin-users-page';
import { AdminUserFormPage } from './pages/admin/admin-user-form-page';
import { AdminRegistrantDetailPage } from './pages/admin/admin-registrant-detail-page';
import { AdminRegistrantsPage } from './pages/admin/admin-registrants-page';
import { AdminFormMeasureMapPage } from './pages/admin/admin-form-measure-map-page';
import { AdminOrgSettingsPage } from './pages/admin/admin-org-settings-page';
import { AdminStaffPage } from './pages/admin/admin-staff-page';
import { AdminStaffDetailPage } from './pages/admin/admin-staff-detail-page';
import { AdminStaffFormPage } from './pages/admin/admin-staff-form-page';
import { AdminSystemSettingsPage } from './pages/admin/admin-system-settings-page';
import { AdminAuditLogPage } from './pages/admin/admin-audit-log-page';
import { AdminTemplatesPage } from './pages/admin/admin-templates-page';
import { AdminWorkspacePage } from './pages/admin/admin-workspace-page';
import { StaffPasswordPage } from './pages/admin/staff-password-page';
import { Error403Page } from './pages/error/error-403-page';
import { Error404Page } from './pages/error/error-404-page';
import { Error500Page } from './pages/error/error-500-page';
import { Error503Page } from './pages/error/error-503-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginPage },
  { path: 'error/403', component: Error403Page },
  { path: 'error/404', component: Error404Page },
  { path: 'error/500', component: Error500Page },
  { path: 'error/503', component: Error503Page },
  { path: 'join/:code', component: InterestJoinPage },
  { path: 'act/:id', component: ProxyJoinPage },
  { path: 'cofile/:id', component: CofilerJoinPage },
  { path: 'forgot-password', component: ForgotPage },
  { path: 'staff-password', component: StaffPasswordPage },
  { path: 'register', pathMatch: 'full', redirectTo: 'register/individual/2' },
  { path: 'register/:kind/:step', component: RegisterStepPage },
  { path: 'home', component: HomePage },
  { path: 'ai-workspace', component: AiWorkspacePage },
  { path: 'staff', component: StaffHomePage },
  { path: 'staff/filing', component: Por1Page, data: { review: 'staff' } },
  { path: 'staff/tasks/:code', component: StaffTaskPage },
  { path: 'director', component: StaffHomePage, data: { role: 'director' } },
  { path: 'cases', component: CaseRegistryPage },
  { path: 'confidential', component: ConfidentialPage },
  { path: 'director/filing', component: Por1Page, data: { review: 'director' } },
  { path: 'director/tasks/:code', component: StaffTaskPage, data: { role: 'director' } },
  { path: 'head', component: StaffHomePage, data: { role: 'head' } },
  { path: 'head/filing', component: Por1Page, data: { review: 'head' } },
  { path: 'head/tasks/:code', component: StaffTaskPage, data: { role: 'head' } },
  { path: 'officer', component: StaffHomePage, data: { role: 'officer' } },
  { path: 'officer/filing', component: Por1Page, data: { review: 'officer' } },
  { path: 'officer/tasks/:code', component: StaffTaskPage, data: { role: 'officer' } },
  { path: 'bureau', component: BureauPage, data: { view: 'home' } },
  { path: 'bureau/inbox', component: BureauPage, data: { view: 'inbox' } },
  { path: 'bureau/plan', component: BureauPage, data: { view: 'plan' } },
  { path: 'bureau/meetings', component: BureauPage, data: { view: 'meeting' } },
  { path: 'bureau/minutes', component: BureauPage, data: { view: 'minutes' } },
  { path: 'bureau/finance', component: BureauPage, data: { view: 'finance' } },
  { path: 'bureau/gazette', component: BureauPage, data: { view: 'gazette' } },
  { path: 'bureau/filing', component: BureauPage, data: { view: 'filing' } },
  { path: 'bureau/meetings/:id/:step', component: BureauStepPage, data: { area: 'meeting' } },
  { path: 'bureau/minutes/:id/:step', component: BureauStepPage, data: { area: 'minutes' } },
  { path: 'bureau/gazette/:id/:step', component: BureauStepPage, data: { area: 'gazette' } },
  { path: 'bureau/finance/visit/:id/:step', component: BureauStepPage, data: { area: 'visit' } },
  { path: 'committee', component: StaffHomePage, data: { role: 'committee' } },
  { path: 'committee/other', component: OtherCommitteePage },
  { path: 'committee/filing', component: Por1Page, data: { review: 'committee' } },
  { path: 'interest', component: StaffHomePage, data: { role: 'interest' } },
  { path: 'interest/filing', component: Por1Page, data: { review: 'interest' } },
  { path: 'external', component: StaffHomePage, data: { role: 'external' } },
  { path: 'external/filing', component: Por1Page, data: { review: 'external' } },
  { path: 'requests', component: RequestsPage },
  { path: 'requests/proxy', component: ApplicantDeskPage, data: { desk: 'proxy' } },
  { path: 'requests/interest', component: ApplicantDeskPage, data: { desk: 'interest' } },
  { path: 'requests/cases', component: ApplicantDeskPage, data: { desk: 'cases' } },
  { path: 'requests/exchange', component: ApplicantDeskPage, data: { desk: 'exchange' } },
  { path: 'requests/info', component: ApplicantDeskPage, data: { desk: 'info' } },
  { path: 'requests/questionnaire', component: QnReplyPage },
  { path: 'requests/por-1', component: Por1Page, canActivate: [filingGuard] },
  { path: 'requests/por-2', component: Por2Page, canActivate: [filingGuard] },
  { path: 'requests/por-2a', component: Por2aPage, canActivate: [filingGuard] },
  { path: 'requests/por-3', component: Por3Page, canActivate: [filingGuard] },
  { path: 'requests/por-3a', component: Por3aPage, canActivate: [filingGuard] },
  { path: 'requests/por-4', component: Por4Page, canActivate: [filingGuard] },
  { path: 'requests/por-5', component: Por5Page, canActivate: [filingGuard] },
  { path: 'requests/por-6', component: Por6Page, canActivate: [filingGuard] },
  { path: 'requests/por-7', component: Por7Page, canActivate: [filingGuard] },
  { path: 'requests/por-8', component: Por8Page, canActivate: [filingGuard] },
  { path: 'requests/sg', component: SgPage, data: { form: 'request' }, canActivate: [filingGuard] },
  { path: 'requests/sg-notice', component: SgPage, data: { form: 'notice' }, canActivate: [filingGuard] },
  { path: 'requests/upload', component: FormUploadPage, canActivate: [filingGuard] },
  { path: 'requests/draft/:id', component: DraftPage },
  { path: 'requests/chat', component: StaffChatPage },
  { path: 'requests/:code/fixes', component: CasePage, data: { view: 'fixes' } },
  { path: 'requests/:code/supplement', component: CasePage, data: { view: 'supplement' } },
  { path: 'requests/:code', component: CasePage },
  { path: 'profile', component: ProfilePage },
  { path: 'admin/users', component: AdminUsersPage },
  { path: 'admin/users/new', component: AdminUserFormPage },
  { path: 'admin/registrants', component: AdminRegistrantsPage },
  { path: 'admin/registrants/:id', component: AdminRegistrantDetailPage },
  { path: 'admin/org-settings', component: AdminOrgSettingsPage },
  { path: 'admin/form-measure-map', component: AdminFormMeasureMapPage },
  { path: 'admin/staff', component: AdminStaffPage },
  { path: 'admin/staff/new', component: AdminStaffFormPage },
  { path: 'admin/staff/:id', component: AdminStaffDetailPage },
  { path: 'admin/staff/:id/edit', component: AdminStaffFormPage },
  { path: 'admin/system', component: AdminSystemSettingsPage },
  { path: 'admin/system/s3', component: AdminSystemSettingsPage, data: { tab: 's3' } },
  { path: 'admin/system/smtp', component: AdminSystemSettingsPage, data: { tab: 'smtp' } },
  { path: 'admin/system/audit-log', component: AdminAuditLogPage },
  { path: 'admin/templates', redirectTo: '/admin/form-templates', pathMatch: 'full' },
  { path: 'admin/form-templates', component: AdminTemplatesPage, data: { page: 'form' } },
  { path: 'admin/notification-templates', component: AdminTemplatesPage, data: { page: 'notify' } },
  { path: 'admin/confidential', component: AdminWorkspacePage, data: { kind: 'confidential' } },
  { path: 'admin/cases', component: AdminWorkspacePage, data: { kind: 'cases' } },
  { path: 'admin/dashboard', component: AdminWorkspacePage, data: { kind: 'dashboard' } },
  { path: 'design-system', component: DesignSystemPage },
  { path: '**', component: Error404Page },
];
