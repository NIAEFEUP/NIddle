import { Loader2 } from "lucide-react";
import * as React from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { AdminRoute } from "@/routes/admin-route";
import { ProtectedRoute } from "@/routes/protected-route";
import { PublicOnlyRoute } from "@/routes/public-only-route";
import { SidebarLayoutRoute } from "@/routes/sidebar-layout-route";

const AdminAssociationsPage = React.lazy(
  () => import("@/pages/admin/associations"),
);
const AdminCoursesPage = React.lazy(() => import("@/pages/admin/courses"));
const AdminDashboardPage = React.lazy(() => import("@/pages/admin/dashboard"));
const AdminFacultiesPage = React.lazy(() => import("@/pages/admin/faculties"));
const AdminRequestsPage = React.lazy(() => import("@/pages/admin/requests"));
const AdminUsersPage = React.lazy(() => import("@/pages/admin/users"));
const AssociationEventsPage = React.lazy(
  () => import("@/pages/association/events"),
);
const AssociationHomePage = React.lazy(
  () => import("@/pages/association/home"),
);
const AssociationServicesPage = React.lazy(
  () => import("@/pages/association/services"),
);
const HomePage = React.lazy(() => import("@/pages/home"));
const LoginPage = React.lazy(() => import("@/pages/login"));
const NotFoundPage = React.lazy(() => import("@/pages/not-found"));

function PageFallback() {
  return (
    <div className="flex h-screen w-screen items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route element={<SidebarLayoutRoute />}>
              <Route path="/" element={<HomePage />} />

              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route
                  path="/admin/associations"
                  element={<AdminAssociationsPage />}
                />
                <Route
                  path="/admin/faculties"
                  element={<AdminFacultiesPage />}
                />
                <Route path="/admin/courses" element={<AdminCoursesPage />} />
                <Route path="/admin/requests" element={<AdminRequestsPage />} />
              </Route>

              <Route
                path="/:associationUUID"
                element={<AssociationHomePage />}
              />
              <Route
                path="/:associationUUID/services"
                element={<AssociationServicesPage />}
              />
              <Route
                path="/:associationUUID/events"
                element={<AssociationEventsPage />}
              />
            </Route>
          </Route>

          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}

export default App;
