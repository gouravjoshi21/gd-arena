import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/lib/auth-context";
import { ProtectedRoute, GuestRoute } from "@/components/auth";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { SignupPage } from "@/pages/SignupPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ArenaPage } from "@/pages/ArenaPage";
import { JoinRoomPage } from "@/pages/JoinRoomPage";
import { CreateRoomPage } from "@/pages/CreateRoomPage";
import { DiscussionRoomPage } from "@/pages/DiscussionRoomPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { PreJoinPage } from "@/pages/PreJoinPage";
import { WaitingRoomPage } from "@/pages/WaitingRoomPage";

import { TooltipProvider } from "@/components/ui/tooltip";

export default function App() {
  return (
    <AuthProvider>
      <TooltipProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/arena" element={<ArenaPage />} />

          {/* Guest-only Routes (redirect if already logged in) */}
          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <GuestRoute>
                <SignupPage />
              </GuestRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <GuestRoute>
                <ForgotPasswordPage />
              </GuestRoute>
            }
          />

          {/* Protected Routes (redirect to login with return URL if not logged in) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/join-room"
            element={
              <ProtectedRoute>
                <JoinRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-room"
            element={
              <ProtectedRoute>
                <CreateRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/room/:roomId"
            element={
              <ProtectedRoute>
                <DiscussionRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pre-join/:roomId"
            element={
              <ProtectedRoute>
                <PreJoinPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/waiting-room/:roomId"
            element={
              <ProtectedRoute>
                <WaitingRoomPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Convenience redirects */}
          <Route path="/room" element={<Navigate to="/join-room" replace />} />
          <Route path="/discussion-room" element={<Navigate to="/join-room" replace />} />

          {/* Fallback to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </AuthProvider>
);
}
