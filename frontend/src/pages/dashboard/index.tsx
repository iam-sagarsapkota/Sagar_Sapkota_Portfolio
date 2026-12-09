/** Dashboard bundle entry: lazy-loaded so public visitors never download it. */
import { Navigate, Route, Routes, useParams } from "react-router";

import { ResourcePage } from "../../components/dashboard/ResourcePage";
import { PROFILE_FIELDS, RESOURCES, SITE_FIELDS } from "../../components/dashboard/resources";
import { DashboardLayout } from "./DashboardLayout";
import { LoginPage } from "./LoginPage";
import { MessagesPage } from "./MessagesPage";
import { OverviewPage } from "./OverviewPage";
import { SecurityPage } from "./SecurityPage";
import { SingletonPage } from "./SingletonPage";

function ContentRoute() {
  const { resource } = useParams();
  const def = RESOURCES.find((r) => r.key === resource);
  return def ? <ResourcePage key={def.key} def={def} /> : <Navigate to="/dashboard" replace />;
}

export function Component() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="content/:resource" element={<ContentRoute />} />
        <Route
          path="profile"
          element={<SingletonPage resource="profile" title="Profile" fields={PROFILE_FIELDS} />}
        />
        <Route
          path="settings"
          element={
            <SingletonPage resource="site-settings" title="Site settings" fields={SITE_FIELDS} />
          }
        />
        <Route path="security" element={<SecurityPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
