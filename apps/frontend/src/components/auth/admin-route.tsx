import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

interface AdminRouteProps {
  children: React.ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0a0e] text-white">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirectParam = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectParam}`} replace />;
  }

  // Non-admins cannot view admin dashboard and are redirected to their profile
  if (user?.role !== "ADMIN") {
    return <Navigate to="/profile" replace />;
  }

  return <>{children}</>;
}
