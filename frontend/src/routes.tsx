import { createBrowserRouter } from "react-router";

import { BlogListPage, BlogPostPage } from "./pages/BlogPages";
import { HomePage } from "./pages/HomePage";
import { ErrorPage, NotFoundPage } from "./pages/NotFoundPage";
import { ProjectPage } from "./pages/ProjectPage";
import { PublicLayout } from "./pages/PublicLayout";

// The dashboard lives only on its own subdomain (logindash.<domain>). On the public
// site nginx already answers /dashboard with a 404, but it serves the app shell as the
// 404 body, so the router must not know the dashboard routes there either: otherwise
// /dashboard/login would still render the sign-in form. Local dev keeps them.
const DASHBOARD_ENABLED =
  import.meta.env.DEV || window.location.hostname.startsWith("logindash.");

const dashboardRoutes = DASHBOARD_ENABLED
  ? [
      {
        path: "/dashboard/*",
        ErrorBoundary: ErrorPage,
        // Code-split: the whole dashboard is a separate chunk public visitors never load.
        lazy: () => import("./pages/dashboard"),
        HydrateFallback: () => null,
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    path: "/",
    Component: PublicLayout,
    ErrorBoundary: ErrorPage,
    children: [
      { index: true, Component: HomePage },
      { path: "projects/:slug", Component: ProjectPage },
      { path: "blog", Component: BlogListPage },
      { path: "blog/:slug", Component: BlogPostPage },
      { path: "*", Component: NotFoundPage },
    ],
  },
  ...dashboardRoutes,
]);
