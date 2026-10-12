import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { RoomCard } from "@/components/admin/RoomCard";
import { TranscriptPanel } from "@/components/admin/TranscriptPanel";
import { adminApi, AdminRoom } from "@/lib/api";

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [activeRooms, setActiveRooms] = useState<AdminRoom[]>([]);
  const [completedRooms, setCompletedRooms] = useState<AdminRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<AdminRoom | null>(null);
  const token = localStorage.getItem("accessToken") || undefined;

  useEffect(() => {
    setLoading(true);
    if (activeTab === "active") {
      adminApi.getActiveRooms(token).then((res) => {
        if (res.success && res.data) setActiveRooms(res.data.rooms);
        setLoading(false);
      });
    } else {
      adminApi.getCompletedRooms(token).then((res) => {
        if (res.success && res.data) setCompletedRooms(res.data.rooms);
        setLoading(false);
      });
    }
  }, [activeTab]);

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
