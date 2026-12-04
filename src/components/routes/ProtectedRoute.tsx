import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";

interface ProtectedRouteProps {
  requireOrganization?: boolean;
}

export default function ProtectedRoute({
  requireOrganization = true,
}: ProtectedRouteProps) {
  const { user, loading: authLoading } = useAuth();
  const { organizations, loading: organizationLoading } = useOrganization();

  if (authLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (organizationLoading) {
    return <div>Loading workspace...</div>;
  }

  // Routes that don't require an organization (e.g. onboarding)
  if (!requireOrganization) {
    if (organizations.length > 0) {
      return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
  }

  // Authenticated users without an organization must create one.
  if (organizations.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
