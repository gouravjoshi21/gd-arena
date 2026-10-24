export type ParticipantStatus = "Online" | "Speaking";

export type RoomStatus = "Waiting" | "In Progress" | "Completed";

export interface RealParticipant {
  id: string;
  userId?: number;
  name: string;
  status: ParticipantStatus;
  isHost: boolean;
  isMuted: boolean;
  handRaised: boolean;
  isLocal: boolean;
}

export interface RoomTokenData {
  token: string;
  url: string;
  room: string;
  username: string;
}
