import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/lib/auth-context";
import { ProtectedRoute, GuestRoute, AdminRoute } from "@/components/auth";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { SignupPage } from "@/pages/SignupPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { JoinRoomPage } from "@/pages/JoinRoomPage";
import { CreateRoomPage } from "@/pages/CreateRoomPage";
import { DiscussionRoomPage } from "@/pages/DiscussionRoomPage";
import { RoomResultPage } from "@/pages/RoomResultPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { UserDetailPage } from "@/pages/admin/UserDetailPage";
import { RoomDetailPage } from "@/pages/admin/RoomDetailPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { PreJoinPage } from "@/pages/PreJoinPage";
import { WaitingRoomPage } from "@/pages/WaitingRoomPage";
import { AuthCallbackPage } from "@/pages/AuthCallbackPage";
import { PrivacyPolicyPage } from "@/pages/PrivacyPolicyPage";
import { TermsPage } from "@/pages/TermsPage";

import { TooltipProvider } from "@/components/ui/tooltip";
import { GlobalShortcuts } from "@/components/layout/global-shortcuts";


export default function App() {
  return (
    <AuthProvider>
      <TooltipProvider>
        <BrowserRouter>
        <GlobalShortcuts />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/arena" element={<Navigate to="/join-room" replace />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />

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

          {/* Admin-only Routes (redirect non-admins to /profile) */}
          <Route
            path="/dashboard"
            element={
              <AdminRoute>
                <AdminDashboardPage />
              </AdminRoute>
            }
          />
          <Route
            path="/dashboard/users/:userId"
            element={
              <AdminRoute>
                <UserDetailPage />
              </AdminRoute>
            }
          />
          <Route
            path="/dashboard/rooms/:roomCode"
            element={
              <AdminRoute>
                <RoomDetailPage />
              </AdminRoute>
            }
          />
          <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
          <Route path="/admin/users/:userId" element={<Navigate to="/dashboard/users/:userId" replace />} />
          <Route path="/admin/rooms/:roomCode" element={<Navigate to="/dashboard/rooms/:roomCode" replace />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/:userId"
            element={
              <ProtectedRoute>
                <ProfilePage />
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
            path="/room/:roomId/results"
            element={
              <ProtectedRoute>
                <RoomResultPage />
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
