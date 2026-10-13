import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

interface GuestRouteProps {
  children: React.ReactNode;
}

export function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0a0e] text-white">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    const redirectParam = searchParams.get("redirect") || searchParams.get("redirectUrl");
    const target = redirectParam && redirectParam.startsWith("/") ? redirectParam : "/dashboard";
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}
