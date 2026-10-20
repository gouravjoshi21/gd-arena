import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { authApi } from "@/lib/api";
import { Logo } from "@/components/shared/logo";

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      setError(errorParam);
      const timer = setTimeout(() => {
        navigate(`/login?error=${encodeURIComponent(errorParam)}`, { replace: true });
      }, 2500);
      return () => clearTimeout(timer);
    }

    const token = searchParams.get("token");
    const rawRedirect = searchParams.get("redirect");

    if (!token) {
      setError("No authentication token provided.");
      const timer = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2500);
      return () => clearTimeout(timer);
    }

    let isMounted = true;

    async function completeAuth() {
      try {
        // Fetch current user with the new token
        const meRes = await authApi.getMe(token!);
        const user = meRes.success && meRes.data?.user ? meRes.data.user : undefined;

        login(token!, user);

        // Notify popup opener if user opened OAuth in a popup window
        if (window.opener && !window.opener.closed) {
          try {
            window.opener.postMessage(
              { type: "GD_ARENA_OAUTH_SUCCESS", token, user },
              window.location.origin
            );
            window.close();
            return;
          } catch (_) {
            // If cross-origin popup, fall through to standard redirect
          }
        }

        // Determine destination
        const defaultTarget = user?.role === "ADMIN" ? "/dashboard" : "/profile";
        const target =
          rawRedirect && rawRedirect.startsWith("/")
            ? rawRedirect.startsWith("/dashboard") && user?.role !== "ADMIN"
              ? "/profile"
              : rawRedirect
            : defaultTarget;

        if (isMounted) {
          navigate(target, { replace: true });
        }
      } catch (err) {
        console.error("Auth callback error:", err);
        if (isMounted) {
          setError("Failed to load user profile. Redirecting to login...");
          setTimeout(() => {
            navigate("/login", { replace: true });
          }, 2000);
        }
      }
    }

    completeAuth();

    return () => {
      isMounted = false;
    };
  }, [searchParams, navigate, login]);

  return (
    <div className="dark min-h-screen w-full bg-background text-foreground flex items-center justify-center p-4 select-none font-sans">
      <div className="w-full max-w-md bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-8 flex flex-col items-center text-center shadow-2xl backdrop-blur-md">
        <div className="mb-6">
          <Logo size={48} />
        </div>

        {error ? (
          <>
            <div className="size-12 rounded-full bg-destructive/15 text-destructive flex items-center justify-center mb-4">
              <AlertCircle className="size-6" />
            </div>
            <h2 className="text-xl font-bold text-zinc-100 mb-2">Authentication Failed</h2>
            <p className="text-sm text-zinc-400 mb-6">{error}</p>
            <p className="text-xs text-zinc-500">Redirecting to login...</p>
          </>
        ) : (
          <>
            <div className="relative size-12 flex items-center justify-center mb-4">
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping opacity-75" />
              <div className="relative size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Loader2 className="size-6 animate-spin text-primary" />
              </div>
            </div>
            <h2 className="text-xl font-bold text-zinc-100 mb-2">Signing you in</h2>
            <p className="text-sm text-zinc-400">
              Finalizing Google authentication, please wait a moment...
            </p>
          </>
        )}
      </div>
    </div>
  );
}
export default AuthCallbackPage;
