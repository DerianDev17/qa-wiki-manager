import { createBrowserRouter, RouterProvider, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { Layout } from "@/components/layout/Layout";
import { ToastProvider } from "@/components/ui/Toast";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { RealtimeProvider } from "@/context/RealtimeContext";

const HomePage = lazy(() => import("@/pages/Home").then(m => ({ default: m.HomePage })));
const Dashboard = lazy(() => import("@/pages/Dashboard").then(m => ({ default: m.Dashboard })));

const ForYouPage = lazy(() => import("@/pages/ForYou").then(m => ({ default: m.ForYouPage })));
const ChatPage = lazy(() => import("@/pages/Chat").then(m => ({ default: m.ChatPage })));
const RecentPage = lazy(() => import("@/pages/Recent").then(m => ({ default: m.RecentPage })));
const FavoritesPage = lazy(() => import("@/pages/Favorites").then(m => ({ default: m.FavoritesPage })));
const NotificationsPage = lazy(() => import("@/pages/Notifications").then(m => ({ default: m.NotificationsPage })));
const StatusUpdatesPage = lazy(() => import("@/pages/StatusUpdates").then(m => ({ default: m.StatusUpdatesPage })));
const LabelsPage = lazy(() => import("@/pages/Labels").then(m => ({ default: m.LabelsPage })));
const CreateSpacePage = lazy(() => import("@/pages/spaces/CreateSpacePage").then(m => ({ default: m.CreateSpacePage })));
const SpaceViewPage = lazy(() => import("@/pages/spaces/SpaceViewPage").then(m => ({ default: m.SpaceViewPage })));
const ManageSpacesPage = lazy(() => import("@/pages/spaces/ManageSpacesPage").then(m => ({ default: m.ManageSpacesPage })));
const PageEditorPage = lazy(() => import("@/pages/PageEditor").then(m => ({ default: m.PageEditorPage })));
const PageViewPage = lazy(() => import("@/pages/PageView").then(m => ({ default: m.PageViewPage })));
const TimeTrackerPage = lazy(() => import("@/pages/TimeTracker").then(m => ({ default: m.TimeTrackerPage })));
const TimeReportsPage = lazy(() => import("@/pages/TimeReports").then(m => ({ default: m.TimeReportsPage })));
const TimeCalendarPage = lazy(() => import("@/pages/TimeCalendar").then(m => ({ default: m.TimeCalendarPage })));
const TimeDashboardPage = lazy(() => import("@/pages/TimeDashboard").then(m => ({ default: m.TimeDashboardPage })));
const TimeProjectsPage = lazy(() => import("@/pages/TimeProjects").then(m => ({ default: m.TimeProjectsPage })));
const TimeTeamPage = lazy(() => import("@/pages/TimeTeam").then(m => ({ default: m.TimeTeamPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFound").then(m => ({ default: m.NotFoundPage })));
const HelpCenterPage = lazy(() => import("@/pages/help/HelpCenter").then(m => ({ default: m.HelpCenterPage })));
const KeyboardShortcutsPage = lazy(() => import("@/pages/help/KeyboardShortcuts").then(m => ({ default: m.KeyboardShortcutsPage })));
const AboutPage = lazy(() => import("@/pages/help/About").then(m => ({ default: m.AboutPage })));

const GtiCreateCertificationPage = lazy(() => import("@/pages/certifications/GtiCreateCertificationPage").then(m => ({ default: m.GtiCreateCertificationPage })));
const GtiCertificationsListPage = lazy(() => import("@/pages/certifications/GtiCertificationsListPage").then(m => ({ default: m.GtiCertificationsListPage })));
const GtiCertificationDetailPage = lazy(() => import("@/pages/certifications/GtiCertificationDetailPage").then(m => ({ default: m.GtiCertificationDetailPage })));
const GtiEvidenceDocumentationPage = lazy(() => import("@/pages/certifications/GtiEvidenceDocumentationPage").then(m => ({ default: m.GtiEvidenceDocumentationPage })));
const GtiCreateTestCasePage = lazy(() => import("@/pages/test-cases/GtiCreateTestCasePage").then(m => ({ default: m.GtiCreateTestCasePage })));
const GtiImportExcelPage = lazy(() => import("@/pages/test-cases/GtiImportExcelPage").then(m => ({ default: m.GtiImportExcelPage })));
const GtiTestCaseDetailPage = lazy(() => import("@/pages/test-cases/GtiTestCaseDetailPage").then(m => ({ default: m.GtiTestCaseDetailPage })));
const GtiDefectsPage = lazy(() => import("@/pages/GtiDefects").then(m => ({ default: m.GtiDefectsPage })));
const GtiCreateDefectPage = lazy(() => import("@/pages/GtiDefects").then(m => ({ default: m.GtiCreateDefectPage })));
const GtiNewDefectPage = lazy(() => import("@/pages/GtiCreateDefectPage").then(m => ({ default: m.GtiNewDefectPage })));
const GtiFormatsPage = lazy(() => import("@/pages/GtiFormats").then(m => ({ default: m.GtiFormatsPage })));
const GtiLoginPage = lazy(() => import("@/pages/GtiLogin").then(m => ({ default: m.GtiLoginPage })));

const LoginPage = lazy(() => import("@/pages/auth/Login").then(m => ({ default: m.LoginPage })));
const AccountSettingsPage = lazy(() => import("@/pages/auth/AccountSettings").then(m => ({ default: m.AccountSettingsPage })));
const UserProfilePage = lazy(() => import("@/pages/auth/UserProfilePage").then(m => ({ default: m.UserProfilePage })));
const NotificationsSettingsPage = lazy(() => import("@/pages/settings/NotificationsSettingsPage").then(m => ({ default: m.NotificationsSettingsPage })));

const UserListPage = lazy(() => import("@/pages/admin/users/UserListPage").then(m => ({ default: m.UserListPage })));
const UserCreatePage = lazy(() => import("@/pages/admin/users/UserCreatePage").then(m => ({ default: m.UserCreatePage })));
const UserEditPage = lazy(() => import("@/pages/admin/users/UserEditPage").then(m => ({ default: m.UserEditPage })));
const QaAdminDashboard = lazy(() => import("@/pages/admin/QaAdminDashboard").then(m => ({ default: m.QaAdminDashboard })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

const LazyPage = ({ children }: { children: React.ReactNode }) => (
  <Suspense
    fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    }
  >
    {children}
  </Suspense>
);

function PublicRoute() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/certifications" replace />;
  }

  return <Outlet />;
}

function ProtectedRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Outlet />,
    children: [
      { path: "login", element: <LazyPage><PublicRoute /><LoginPage /></LazyPage> },
      { path: "gti/login", element: <LazyPage><GtiLoginPage /></LazyPage> },
    ],
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      { index: true, element: <LazyPage><HomePage /></LazyPage> },
      { path: "home", element: <LazyPage><HomePage /></LazyPage> },
      { path: "recent", element: <LazyPage><RecentPage /></LazyPage> },
      { path: "dashboard", element: <LazyPage><Dashboard /></LazyPage> },
      { path: "for-you", element: <LazyPage><ForYouPage /></LazyPage> },
      { path: "chat", element: <LazyPage><ChatPage /></LazyPage> },
      { path: "favorites", element: <LazyPage><FavoritesPage /></LazyPage> },
      { path: "notifications", element: <LazyPage><NotificationsPage /></LazyPage> },
      { path: "status-updates", element: <LazyPage><StatusUpdatesPage /></LazyPage> },
      { path: "labels", element: <LazyPage><LabelsPage /></LazyPage> },
      { path: "spaces/manage", element: <LazyPage><ManageSpacesPage /></LazyPage> },
      { path: "spaces/new", element: <LazyPage><CreateSpacePage /></LazyPage> },
      { path: "spaces/:spaceId", element: <LazyPage><SpaceViewPage /></LazyPage> },
      { path: "pages/:pageId/edit", element: <LazyPage><PageEditorPage /></LazyPage> },
      { path: "pages/:pageId", element: <LazyPage><PageViewPage /></LazyPage> },
      { path: "certifications", element: <LazyPage><GtiCertificationsListPage /></LazyPage> },
      { path: "certifications/new", element: <LazyPage><GtiCreateCertificationPage /></LazyPage> },
      { path: "certifications/documentation", element: <LazyPage><GtiEvidenceDocumentationPage /></LazyPage> },
      { path: "certifications/:certId", element: <LazyPage><GtiCertificationDetailPage /></LazyPage> },
      { path: "certifications/:certId/casos/nuevo", element: <LazyPage><GtiCreateTestCasePage /></LazyPage> },
      { path: "certifications/:certId/casos/importar", element: <LazyPage><GtiImportExcelPage /></LazyPage> },
      { path: "certifications/:certId/defectos/nuevo", element: <LazyPage><GtiCreateDefectPage /></LazyPage> },
      { path: "test-cases/:caseId", element: <LazyPage><GtiTestCaseDetailPage /></LazyPage> },
      { path: "defects", element: <LazyPage><GtiDefectsPage /></LazyPage> },
      { path: "defects/new", element: <LazyPage><GtiNewDefectPage /></LazyPage> },
      { path: "formats", element: <LazyPage><GtiFormatsPage /></LazyPage> },
      { path: "time-tracker", element: <LazyPage><TimeTrackerPage /></LazyPage> },
      { path: "time-calendar", element: <LazyPage><TimeCalendarPage /></LazyPage> },
      { path: "time-dashboard", element: <LazyPage><TimeDashboardPage /></LazyPage> },
      { path: "time-reports", element: <LazyPage><TimeReportsPage /></LazyPage> },
      { path: "time-projects", element: <LazyPage><TimeProjectsPage /></LazyPage> },
      { path: "time-team", element: <LazyPage><TimeTeamPage /></LazyPage> },
      { path: "account-settings", element: <LazyPage><AccountSettingsPage /></LazyPage> },
          { path: "profile", element: <LazyPage><UserProfilePage /></LazyPage> },
          { path: "notifications/settings", element: <LazyPage><NotificationsSettingsPage /></LazyPage> },
      { path: "admin/users", element: <LazyPage><UserListPage /></LazyPage> },
      { path: "admin/users/new", element: <LazyPage><UserCreatePage /></LazyPage> },
      { path: "admin/users/:id", element: <LazyPage><UserEditPage /></LazyPage> },
      { path: "admin/qa-dashboard", element: <LazyPage><QaAdminDashboard /></LazyPage> },
      { path: "help", element: <LazyPage><HelpCenterPage /></LazyPage> },
      { path: "help/shortcuts", element: <LazyPage><KeyboardShortcutsPage /></LazyPage> },
      { path: "help/about", element: <LazyPage><AboutPage /></LazyPage> },
      { path: "*", element: <LazyPage><NotFoundPage /></LazyPage> },
    ],
  },
]);

function AppContent() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RealtimeProvider>
              <RouterProvider router={router} />
            </RealtimeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export { AppContent as App };
