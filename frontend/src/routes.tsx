import { createBrowserRouter } from "react-router";

import { BlogListPage, BlogPostPage } from "./pages/BlogPages";
import { HomePage } from "./pages/HomePage";
import { ErrorPage, NotFoundPage } from "./pages/NotFoundPage";
import { ProjectPage } from "./pages/ProjectPage";
import { PublicLayout } from "./pages/PublicLayout";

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
  {
    path: "/dashboard/*",
    ErrorBoundary: ErrorPage,
    // Code-split: the whole dashboard is a separate chunk public visitors never load.
    lazy: () => import("./pages/dashboard"),
    HydrateFallback: () => null,
  },
]);
