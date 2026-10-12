import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { RoomCard } from "@/components/admin/RoomCard";
import { TranscriptPanel } from "@/components/admin/TranscriptPanel";
import { adminApi, AdminRoom } from "@/lib/api";

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [activeRooms, setActiveRooms] = useState<AdminRoom[]>([]);
  const [completedRooms, setCompletedRooms] = useState<AdminRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<AdminRoom | null>(null);
  const token = localStorage.getItem("accessToken") || undefined;

  // Redirect to login immediately if there is no token stored
  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return; // guard already redirecting
    setLoading(true);
    if (activeTab === "active") {
      adminApi.getActiveRooms(token).then((res) => {
        // 401 / 403 — not authenticated or not an admin; send to login
        if (!res.success && res.message?.toLowerCase().includes("unauthorized") ||
          !res.success && res.message?.toLowerCase().includes("forbidden") ||
          !res.success && res.message?.toLowerCase().includes("admin")) {
          setLoading(false);
          navigate("/login", { replace: true });
          return;
        }
        if (res.success && res.data) setActiveRooms(res.data.rooms);
        setLoading(false);
      });
    } else {
      adminApi.getCompletedRooms(token).then((res) => {
        if (!res.success && res.message?.toLowerCase().includes("unauthorized") ||
          !res.success && res.message?.toLowerCase().includes("forbidden") ||
          !res.success && res.message?.toLowerCase().includes("admin")) {
          setLoading(false);
          navigate("/login", { replace: true });
          return;
        }
        if (res.success && res.data) setCompletedRooms(res.data.rooms);
        setLoading(false);
      });
    }
  }, [activeTab, token]);

  const rooms = activeTab === "active" ? activeRooms : completedRooms;

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">
          {activeTab === "active" ? "Active GDs" : "Completed GDs"}
        </h1>
        {loading ? (
          <div className="text-muted-foreground">Loading...</div>
        ) : rooms.length === 0 ? (
          <div className="text-muted-foreground">
            No {activeTab === "active" ? "active" : "completed"} GDs found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onClick={() => setSelectedRoom(room)}
              />
            ))}
          </div>
        )}
      </div>
      {selectedRoom && (
        <TranscriptPanel
          room={selectedRoom}
          token={token}
          onClose={() => setSelectedRoom(null)}
        />
      )}
    </AdminLayout>
  );
}
