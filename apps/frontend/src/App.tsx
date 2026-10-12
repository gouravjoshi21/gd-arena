import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { SignupPage } from "@/pages/SignupPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DiscussionRoomPage } from "@/pages/DiscussionRoomPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/room/:roomId" element={<DiscussionRoomPage />} />
        <Route path="/room" element={<Navigate to="/room/gd-101" replace />} />
        <Route path="/arena" element={<Navigate to="/room/gd-101" replace />} />
        <Route path="/discussion-room" element={<Navigate to="/room/gd-101" replace />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        {/* Fallback to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
