import { RoomServiceClient, DataPacket_Kind } from "livekit-server-sdk";
import { env } from "../config/env.js";

let roomServiceClient = null;

export function getRoomServiceClient() {
  if (!roomServiceClient) {
    if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
      return null;
    }
    // RoomServiceClient expects an HTTP/HTTPS URL for Twirp RPC
    let httpUrl = env.LIVEKIT_URL;
    if (httpUrl.startsWith("wss://")) {
      httpUrl = "https://" + httpUrl.slice(6);
    } else if (httpUrl.startsWith("ws://")) {
      httpUrl = "http://" + httpUrl.slice(5);
    }
    roomServiceClient = new RoomServiceClient(
      httpUrl,
      env.LIVEKIT_API_KEY,
      env.LIVEKIT_API_SECRET
    );
  }
  return roomServiceClient;
}

/**
 * Broadcasts an arbitrary data payload to all connected participants in a LiveKit room.
 */
export async function broadcastToRoom(roomCode, payload) {
  try {
    const client = getRoomServiceClient();
    if (!client) return;

    const data = new TextEncoder().encode(JSON.stringify(payload));
    await client.sendData(roomCode, data, DataPacket_Kind.RELIABLE);
  } catch (err) {
    console.warn(`[LiveKit] Broadcast to room ${roomCode} notice:`, err.message);
  }
}
