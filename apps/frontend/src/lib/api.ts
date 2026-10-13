const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: "include", // send/receive cookies across origins
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`[API Error] ${options.method || "GET"} ${endpoint}:`, error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Network error. Please try again.",
    };
  }
}

export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    return apiRequest<{ user: { id: number; email: string; name: string }; accessToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(credentials),
      }
    );
  },

  register: async (data: { email: string; password: string; name?: string }) => {
    return apiRequest<{ user: { id: number; email: string; name: string }; accessToken: string }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(data),
      }
    );
  },

  logout: async () => {
    return apiRequest("/auth/logout", {
      method: "POST",
    });
  },

  forgotPassword: async (email: string) => {
    return apiRequest<{ message?: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
};

export const livekitApi = {
  getToken: async (room: string, username: string) => {
    return apiRequest<{
      token: string;
      url: string;
      room: string;
      username: string;
    }>(`/livekit/token?room=${encodeURIComponent(room)}&username=${encodeURIComponent(username)}`);
  },

  getStatus: async () => {
    return apiRequest<{
      isConfigured: boolean;
      serverUrl: string | null;
    }>("/livekit/status");
  },
};

export const roomApi = {
  create: (input: { name: string; topic: string; duration: number }, token: string) =>
    apiRequest<{
      room: {
        code: string;
        name: string;
        topic: string;
        duration: number;
      };
    }>("/rooms", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
    }),
  join: (code: string, token: string) =>
    apiRequest<{
      room: {
        code: string;
        name: string;
        topic: string;
        duration: number;
        status: string;
      };
      participant: {
        id: number;
        status: string;
      };
    }>("/rooms/join", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code }),
    }),
};

// --- Admin API types ---

export interface AdminRoom {
  id: number;
  code: string;
  name: string;
  topic: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELED" | "WAITING";
  startedAt: string | null;
  endedAt?: string | null;
  createdAt: string;
  host: { id: number; name: string; email: string };
  _count: { participants: number };
}

export interface AdminTranscript {
  id: string;
  sequence: number;
  startMs: number;
  endMs: number;
  text: string;
  language: string | null;
  confidence: number | null;
  createdAt: string;
  participant: {
    id: number;
    role: string;
    user: { id: number; name: string; email: string };
  };
}

// --- Admin API client ---

export const adminApi = {
  getActiveRooms: (token?: string) =>
    apiRequest<{ rooms: AdminRoom[] }>("/admin/rooms/active", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getCompletedRooms: (token?: string) =>
    apiRequest<{ rooms: AdminRoom[] }>("/admin/rooms/completed", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getTranscripts: (code: string, token?: string) =>
    apiRequest<{ transcripts: AdminTranscript[] }>(
      `/admin/rooms/${code}/transcripts`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    ),
};
