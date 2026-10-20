import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

export function GlobalShortcuts() {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      // Never intercept regular typing shortcuts inside input fields
      if (isInput) return;

      const hasModifier = e.metaKey || e.ctrlKey || e.altKey;
      if (!hasModifier) return;

      const key = e.key.toLowerCase();

      // 1. Dashboard shortcut (⌘D / Ctrl+D / Alt+D)
      if (key === "d" && !e.shiftKey) {
        e.preventDefault();
        if (isAuthenticated) {
          if (user?.role === "ADMIN") {
            navigate("/dashboard");
          } else {
            navigate("/profile");
          }
        } else {
          navigate("/login?redirect=%2Fdashboard");
        }
        return;
      }

      // 2. Profile shortcut (⌘P / Ctrl+P / Alt+P)
      if (key === "p" && !e.shiftKey) {
        e.preventDefault();
        if (isAuthenticated) {
          navigate("/profile");
        } else {
          navigate("/login?redirect=%2Fprofile");
        }
        return;
      }

      // 3. Join Room shortcut (⌘J / Ctrl+J / Alt+J)
      if (key === "j" && !e.shiftKey) {
        e.preventDefault();
        if (isAuthenticated) {
          navigate("/join-room");
        } else {
          navigate("/login?redirect=%2Fjoin-room");
        }
        return;
      }

      // 4. Create Room shortcut (⌘C / Ctrl+C / Alt+C)
      // Only trigger if no text is currently highlighted in the browser to avoid hijacking copy
      if (key === "c" && !e.shiftKey) {
        const selectedText = window.getSelection()?.toString().trim();
        if (selectedText) {
          // Allow native copy
          return;
        }
        e.preventDefault();
        if (isAuthenticated) {
          navigate("/create-room");
        } else {
          navigate("/login?redirect=%2Fcreate-room");
        }
        return;
      }

      // 5. Logout shortcut (⇧⌘Q / Shift+Ctrl+Q)
      if (key === "q" && e.shiftKey) {
        e.preventDefault();
        if (isAuthenticated) {
          logout().then(() => {
            navigate("/login");
          });
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthenticated, user, navigate, logout]);

  return null;
}
