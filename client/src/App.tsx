import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import PageLoading from "./components/common/PageLoading";
import ErrorBoundary from "./components/common/ErrorBoundary";
import ScrollToTop from "./components/common/ScrollToTop";
import { PageTitleSynchronizer } from "./hooks/useDocumentTitle";

// Eagerly loaded landing page for instant first paint
import Home from "./pages/public/Home";

// Lazy-loaded Public Routes
const JobList = lazy(() => import("./pages/public/JobList"));
const JobDetails = lazy(() => import("./pages/public/JobDetails"));
const AboutUs = lazy(() => import("./pages/public/AboutUs"));
const Events = lazy(() => import("./pages/public/Events"));
const Blogs = lazy(() => import("./pages/public/Blogs"));
const Contact = lazy(() => import("./pages/public/Contact"));
const Tools = lazy(() => import("./pages/public/Tools"));
const ComingSoon = lazy(() => import("./pages/public/ComingSoon"));
const NotFound = lazy(() => import("./pages/public/NotFound"));

// Lazy-loaded Auth Routes
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));

// Lazy-loaded Modern Super Admin V1 Portal Layout & Pages
const SuperAdminLayout = lazy(() => import("./admin/layout/AdminLayout"));
const SuperAdminDashboard = lazy(() => import("./admin/pages/Dashboard/AdminDashboard"));
const SuperAdminAnalytics = lazy(() => import("./admin/pages/Analytics/AnalyticsPage"));
const SuperAdminCompanies = lazy(() => import("./admin/pages/Companies/CompaniesPage"));
const SuperAdminJobs = lazy(() => import("./admin/pages/Jobs/JobsModerationPage"));
const SuperAdminCategories = lazy(() => import("./admin/pages/Categories/CategoriesPage"));
const SuperAdminJobSeekers = lazy(() => import("./admin/pages/Users/JobSeekersPage"));
const SuperAdminCompanyAdmins = lazy(() => import("./admin/pages/Users/CompanyAdminsPage"));
const SuperAdminReports = lazy(() => import("./admin/pages/Reports/ReportsPage"));
const SuperAdminAuditLogs = lazy(() => import("./admin/pages/AuditLogs/AuditLogsPage"));
const SuperAdminSettings = lazy(() => import("./admin/pages/Settings/SettingsPage"));

// Lazy-loaded Employee Temporary Placeholder (Portal being rebuilt)
const EmployeePlaceholder = lazy(() => import("./pages/employee/EmployeePlaceholder"));

// Lazy-loaded Job Seeker Layout & Pages
const JobSeekerLayout = lazy(() => import("./layouts/JobSeekerLayout"));
const JobSeekerDashboard = lazy(() => import("./pages/job-seeker/JobSeekerDashboard"));
const Profile = lazy(() => import("./pages/job-seeker/Profile"));
const MyApplications = lazy(() => import("./pages/job-seeker/MyApplications"));
const SavedJobs = lazy(() => import("./pages/job-seeker/SavedJobs"));
const RecommendedJobs = lazy(() => import("./pages/job-seeker/RecommendedJobs"));
const MyInterviews = lazy(() => import("./pages/job-seeker/MyInterviews"));

// Lazy-loaded Employer Layout & Pages (Company Admin Portal V1)
const EmployerLayout = lazy(() => import("./layouts/EmployerLayout"));
const EmployerDashboard = lazy(() => import("./pages/employer/EmployerDashboard"));
const EmployerAnalytics = lazy(() => import("./pages/employer/EmployerAnalytics"));
const CompanyProfile = lazy(() => import("./pages/employer/CompanyProfile"));
const MyJobs = lazy(() => import("./pages/employer/MyJobs"));
const CreateJob = lazy(() => import("./pages/employer/CreateJob"));
const EditJob = lazy(() => import("./pages/employer/EditJob"));
const Applicants = lazy(() => import("./pages/employer/Applicants"));
const ApplicationDetailView = lazy(() => import("./pages/employer/ApplicationDetailView"));
const Interviews = lazy(() => import("./pages/employer/Interviews"));
const MessagesPage = lazy(() => import("./pages/employer/MessagesPage"));
const AccountSettings = lazy(() => import("./pages/employer/AccountSettings"));

// Lazy-loaded Notifications
const Notifications = lazy(() => import("./pages/notifications/Notifications"));

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollToTop />
            <PageTitleSynchronizer />
            <Suspense fallback={<PageLoading />}>
              <Routes>
                {/* Public Portal Routes with PublicLayout */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<AboutUs />} />
                  <Route path="/jobs" element={<JobList />} />
                  <Route path="/jobs/:id" element={<JobDetails />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/blogs" element={<Blogs />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/tools" element={<Tools />} />
                  <Route path="/tools/:toolId" element={<Tools />} />
                  <Route path="/coming-soon" element={<ComingSoon />} />
                </Route>

                {/* Authentication Pages */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Super Admin V1 Portal Routes */}
                <Route element={<ProtectedRoute requireAdmin={true} />}>
                  <Route element={<SuperAdminLayout />}>
                    <Route path="/admin" element={<SuperAdminDashboard />} />
                    <Route path="/admin/dashboard" element={<SuperAdminDashboard />} />
                    <Route path="/admin/analytics" element={<SuperAdminAnalytics />} />
                    <Route path="/admin/companies" element={<SuperAdminCompanies />} />
                    <Route path="/admin/jobs" element={<SuperAdminJobs />} />
                    <Route path="/admin/categories" element={<SuperAdminCategories />} />
                    <Route path="/admin/users/job-seekers" element={<SuperAdminJobSeekers />} />
                    <Route path="/admin/users/company-admins" element={<SuperAdminCompanyAdmins />} />
                    <Route path="/admin/reports" element={<SuperAdminReports />} />
                    <Route path="/admin/audit-logs" element={<SuperAdminAuditLogs />} />
                    <Route path="/admin/settings" element={<SuperAdminSettings />} />
                  </Route>
                </Route>

                {/* Protected Employee Routes — Placeholder while Portal is rebuilt */}
                <Route element={<ProtectedRoute requireAdmin={false} requireEmployee={true} />}>
                  <Route path="/employee" element={<EmployeePlaceholder />} />
                  <Route path="/employee/*" element={<EmployeePlaceholder />} />
                </Route>

                {/* Protected Job Seeker Routes */}
                <Route element={<ProtectedRoute requireJobSeeker={true} />}>
                  <Route element={<JobSeekerLayout />}>
                    <Route path="/job-seeker/dashboard" element={<JobSeekerDashboard />} />
                    <Route path="/job-seeker/profile" element={<Profile />} />
                    <Route path="/job-seeker/applications" element={<MyApplications />} />
                    <Route path="/job-seeker/saved" element={<SavedJobs />} />
                    <Route path="/job-seeker/recommended" element={<RecommendedJobs />} />
                    <Route path="/job-seeker/interviews" element={<MyInterviews />} />
                  </Route>
                </Route>

                {/* Protected Employer / Company Admin V1 Routes */}
                <Route element={<ProtectedRoute requireEmployer={true} />}>
                  <Route element={<EmployerLayout />}>
                    <Route path="/employer" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/dashboard" element={<EmployerDashboard />} />
                    <Route path="/employer/analytics" element={<EmployerAnalytics />} />
                    <Route path="/employer/company" element={<CompanyProfile />} />
                    <Route path="/employer/jobs" element={<MyJobs />} />
                    <Route path="/employer/jobs/new" element={<CreateJob />} />
                    <Route path="/employer/jobs/:id/edit" element={<EditJob />} />
                    <Route path="/employer/jobs/:id/applicants" element={<Applicants />} />
                    <Route path="/employer/applicants" element={<Applicants />} />
                    <Route path="/employer/applicants/:id" element={<ApplicationDetailView />} />
                    <Route path="/employer/interviews" element={<Interviews />} />
                    <Route path="/employer/messages" element={<MessagesPage />} />
                    <Route path="/employer/settings" element={<AccountSettings />} />

                    {/* Legacy workforce fallback redirects */}
                    <Route path="/employer/team" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/employees" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/schedules" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/attendance" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/attendance/*" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/hr" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/leave-requests" element={<Navigate to="/employer/dashboard" replace />} />
                    <Route path="/employer/audit" element={<Navigate to="/employer/dashboard" replace />} />
                  </Route>
                </Route>

                {/* Authenticated Shared Notification Center */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/notifications" element={<Notifications />} />
                </Route>

                {/* Catch-all 404 Fallback */}
                <Route element={<PublicLayout />}>
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
