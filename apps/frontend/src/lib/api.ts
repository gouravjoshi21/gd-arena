const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }
  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json();
      if (data.success && data.data?.accessToken) {
        const newAccessToken = data.data.accessToken as string;
        localStorage.setItem("accessToken", newAccessToken);
        if (data.data.user) {
          localStorage.setItem("gd_arena_user", JSON.stringify(data.data.user));
        }
        window.dispatchEvent(
          new CustomEvent("gd_arena_token_refreshed", {
            detail: { token: newAccessToken, user: data.data.user },
          })
        );
        return newAccessToken;
      }

      // Refresh failed (invalid/expired refresh token)
      localStorage.removeItem("accessToken");
      localStorage.removeItem("gd_arena_user");
      window.dispatchEvent(new CustomEvent("gd_arena_logout"));
      return null;
    } catch {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("gd_arena_user");
      window.dispatchEvent(new CustomEvent("gd_arena_logout"));
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();
  return refreshPromise;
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

  // Automatically attach access token from localStorage if not provided
  const storedToken =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (!headers.has("Authorization") && storedToken && !endpoint.startsWith("/auth/")) {
    headers.set("Authorization", `Bearer ${storedToken}`);
  }

  try {
    let response = await fetch(url, {
      ...options,
      headers,
      credentials: "include", // send/receive cookies across origins
    });

    const isAuthEndpoint =
      endpoint.includes("/auth/login") ||
      endpoint.includes("/auth/register") ||
      endpoint.includes("/auth/refresh") ||
      endpoint.includes("/auth/forgot-password");

    // If 401 Unauthorized, automatically attempt silent refresh and retry once
    if (response.status === 401 && !isAuthEndpoint) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        headers.set("Authorization", `Bearer ${newToken}`);
        response = await fetch(url, {
          ...options,
          headers,
          credentials: "include",
        });
      } else {
        return {
          success: false,
          message: "Session expired. Please sign in again.",
        };
      }
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      const text = await response.text().catch(() => "");
      return {
        success: false,
        message:
          response.status >= 500
            ? "Server error or service temporarily unavailable. Please try again."
            : text || `Unexpected server response (HTTP ${response.status}).`,
      };
    }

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

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role?: "ADMIN" | "USER" | null;
  avatarUrl?: string | null;
}

export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    return apiRequest<{ user: AuthUser; accessToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(credentials),
      }
    );
  },

  refresh: async () => {
    return apiRequest<{ user: AuthUser; accessToken: string }>(
      "/auth/refresh",
      {
        method: "POST",
      }
    );
  },

  register: async (data: { email: string; password: string; name?: string }) => {
    return apiRequest<{ user: AuthUser; accessToken: string }>(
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

  getMe: async (token?: string) => {
    const bearer =
      token ||
      (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    return apiRequest<{ user: AuthUser }>("/auth/me", {
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
    });
  },

  getGoogleAuthUrl: (redirectPath?: string) => {
    const base = API_BASE_URL.startsWith("http")
      ? API_BASE_URL
      : `${window.location.origin}${API_BASE_URL}`;
    const params = new URLSearchParams();
    if (redirectPath) params.set("redirect", redirectPath);
    params.set("origin", window.location.origin);
    return `${base}/auth/google?${params.toString()}`;
  },

  googleTokenLogin: async (idToken: string) => {
    return apiRequest<{ user: AuthUser; accessToken: string }>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken }),
    });
  },

  getProfile: async (userId?: number, token?: string) => {
    const bearer =
      token ||
      (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    const endpoint = userId ? `/auth/profile/${userId}` : "/auth/profile";
    return apiRequest<{ user: AdminUser }>(endpoint, {
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
    });
  },
};

export const livekitApi = {
  getToken: async (room: string, username: string, authToken?: string) => {
    const bearer =
      authToken ||
      (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    return apiRequest<{
      token: string;
      url: string;
      room: string;
      username: string;
    }>(
      `/livekit/token?room=${encodeURIComponent(room)}&username=${encodeURIComponent(username)}`,
      {
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
      }
    );
  },

  getStatus: async () => {
    return apiRequest<{
      isConfigured: boolean;
      serverUrl: string | null;
    }>("/livekit/status");
  },
};

export interface RoomParticipant {
  id: number;
  roomId: number;
  userId: number;
  role: "HOST" | "PARTICIPANT";
  status: "PENDING" | "ACTIVE" | "LEFT" | "REJECTED" | "REMOVED";
  joinedAt?: string | null;
  createdAt?: string;
  user: {
    id: number;
    name: string;
    email: string;
    avatarFileId?: string | null;
    role?: string | null;
  };
}

export interface RoomDetails {
  id: number;
  hostId: number;
  code: string;
  name: string;
  topic: string;
  description?: string | null;
  duration: number;
  status: "WAITING" | "ACTIVE" | "COMPLETED" | "CANCELED";
  approvalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  approvedAt?: string | null;
  approvedById?: number | null;
  approvedBy?: { id: number; name: string; email: string } | null;
  rejectionReason?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  createdAt?: string;
  host?: {
    id: number;
    name: string;
    email: string;
    avatarFileId?: string | null;
    role?: string | null;
  };
  myParticipant?: RoomParticipant | null;
}

export interface EvaluationParticipant {
  participant_id: string;
  speaker_name: string;
  content_score: number;
  argument_quality: number;
  sub_scores?: {
    rhetorical_quality?: number;
    logical_quality?: number;
    dialectical_quality?: number;
    combined_quality?: number;
  };
  topic_relevance_score: number;
  delivery_score: number;
  grammar_score: number;
  grammar_analysis?: {
    errors_detected: number;
    error_rate: number;
    summary: string;
    errors: Array<{
      error: string;
      correction: string;
      sentence?: string;
      message?: string;
    }>;
  };
  interruption_count: number;
  interruption_penalty: number;
  repetition_penalty: number;
  overall_score: number;
  llm_feedback?: {
    demonstrated_strengths?: string;
    what_could_be_improved?: string;
    what_to_improve_next?: string;
  };
  llm_feedback_error?: string | null;
}

export interface RoomEvaluationResults {
  room: RoomDetails;
  participantResults?: Array<{
    id: string;
    participantId: number;
    finalScore: number | string;
    behavior: "LEADER" | "BALANCED" | "DOMINANT" | "PASSIVE";
    strengths: Record<string, unknown>;
    improvements: Record<string, unknown>;
    feedback: string;
    participant?: RoomParticipant;
  }>;
  participantFeatures?: Array<{
    id: string;
    participantId: number;
    interruptionCount: number;
    grammarErrors: number;
    relevanceScore: number | string;
    clarityScore: number | string;
    participationScore: number | string;
    speakingTime: number | string;
    fillerCount: number;
  }>;
  meetingReport?: {
    id: string;
    summary: string;
    keyPoints: Array<{ speaker: string; overall_score: number; feedback: string }>;
    transcript: string;
    generatedAt: string;
  } | null;
  evaluation?: {
    session_id: string;
    room_id: string;
    topic: string;
    interaction_summary: {
      total_speaking_time: number;
      overlap_seconds: number;
      interruption_events: Array<{
        interrupter: string;
        interrupted_participant: string;
        timestamp: number;
        overlap_seconds: number;
      }>;
    };
    participants: EvaluationParticipant[];
  } | null;
}

export const roomApi = {
  create: (
    input: { name: string; topic: string; duration: number; description?: string },
    token: string
  ) =>
    apiRequest<{
      room: RoomDetails;
    }>("/rooms", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
    }),

  get: (code: string, token: string) =>
    apiRequest<{
      room: RoomDetails;
    }>(`/rooms/${encodeURIComponent(code)}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),

  startRoom: (code: string, token: string) =>
    apiRequest<{
      room: RoomDetails;
    }>(`/rooms/${encodeURIComponent(code)}/start`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  endRoom: (code: string, token: string) =>
    apiRequest<{
      room: RoomDetails;
      evaluation?: Record<string, unknown>;
    }>(`/rooms/${encodeURIComponent(code)}/end`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getResults: (code: string, token?: string) =>
    apiRequest<RoomEvaluationResults>(`/rooms/${encodeURIComponent(code)}/results`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),

  join: (code: string, token: string) =>
    apiRequest<{
      room: RoomDetails;
      participant: {
        id: number;
        status: string;
        role?: string;
      };
    }>("/rooms/join", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code }),
    }),

  getWaitingParticipants: (code: string, token: string) =>
    apiRequest<{ participants: RoomParticipant[] }>(
      `/rooms/${encodeURIComponent(code)}/participants/waiting`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  getActiveParticipants: (code: string, token: string) =>
    apiRequest<{ participants: RoomParticipant[] }>(
      `/rooms/${encodeURIComponent(code)}/participants/active`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  reviewParticipant: (
    code: string,
    participantId: number,
    action: "approve" | "reject",
    token: string
  ) =>
    apiRequest<{ participant: RoomParticipant; message: string }>(
      `/rooms/${encodeURIComponent(code)}/participants/${participantId}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      }
    ),

  disqualifyParticipant: (code: string, userId: number, token: string) =>
    apiRequest<{ participant: RoomParticipant }>(
      `/rooms/${encodeURIComponent(code)}/participants/${userId}/disqualify`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  addTranscript: (
    code: string,
    payload: {
      text: string;
      startMs?: number;
      endMs?: number;
      sequence?: number;
      language?: string;
      confidence?: number;
    },
    token?: string
  ) =>
    apiRequest<{ transcript: AdminTranscript }>(
      `/rooms/${encodeURIComponent(code)}/transcripts`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      }
    ),

  getTranscripts: (code: string, token?: string) =>
    apiRequest<{ transcripts: AdminTranscript[] }>(
      `/rooms/${encodeURIComponent(code)}/transcripts`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    ),
};

// --- Admin API types ---

export interface ActivityTrendItem {
  date: string;
  discussions: number;
  participants: number;
}

export interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    totalRooms: number;
    pendingRooms: number;
    activeRooms: number;
    completedRooms: number;
  };
  recentPending: AdminRoom[];
  recentUsers: AdminUser[];
  activityTrends?: ActivityTrendItem[];
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "USER" | null;
  avatarFileId?: string | null;
  avatarUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    rooms: number;
    participants: number;
  };
  rooms?: Array<{
    id: number;
    code: string;
    name: string;
    topic: string;
    duration: number;
    status: string;
    approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
    createdAt: string;
    _count?: { participants: number };
  }>;
  participants?: Array<{
    id: number;
    role: string;
    status: string;
    joinedAt: string;
    room: {
      id: number;
      code: string;
      name: string;
      topic: string;
      status: string;
      approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
      createdAt: string;
    };
  }>;
}

export interface AdminRoom {
  id: number;
  code: string;
  name: string;
  topic: string;
  description?: string | null;
  duration?: number;
  status: "WAITING" | "ACTIVE" | "COMPLETED" | "CANCELED";
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  approvedAt?: string | null;
  rejectionReason?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  createdAt: string;
  host: { id: number; name: string; email: string; avatarUrl?: string | null; avatarFileId?: string | null };
  approvedBy?: { id: number; name: string; email: string } | null;
  _count?: { participants?: number; transcripts?: number };
  participants?: Array<{
    id: number;
    role: string;
    status: string;
    joinedAt?: string | null;
    user: { id: number; name: string; email: string; avatarUrl?: string | null; avatarFileId?: string | null };
  }>;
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
  getOverview: (token?: string) =>
    apiRequest<AdminOverviewData>("/admin/overview", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getUsers: (
    params?: { search?: string; role?: string; page?: number; limit?: number },
    token?: string
  ) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.role) qs.set("role", params.role);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<{
      users: AdminUser[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/users${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
  getUserDetails: (userId: number, token?: string) =>
    apiRequest<{ user: AdminUser }>(`/admin/users/${userId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  updateUserRole: (
    userId: number,
    role: "ADMIN" | "USER" | null,
    token?: string
  ) =>
    apiRequest<{ user: AdminUser }>(`/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ role }),
    }),
  getAllRooms: (
    params?: {
      search?: string;
      status?: string;
      approvalStatus?: string;
      page?: number;
      limit?: number;
    },
    token?: string
  ) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    if (params?.approvalStatus) qs.set("approvalStatus", params.approvalStatus);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<{
      rooms: AdminRoom[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/rooms${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
  getRoomDetails: (codeOrId: string | number, token?: string) =>
    apiRequest<{ room: AdminRoom }>(`/admin/rooms/${codeOrId}/details`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  reviewApproval: (
    code: string,
    input: { action: "APPROVE" | "REJECT"; reason?: string },
    token?: string
  ) =>
    apiRequest<{ room: AdminRoom }>(`/admin/rooms/${code}/approval`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    }),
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
  deleteUser: (userId: number, token?: string) =>
    apiRequest<{ message?: string }>(`/admin/users/${userId}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  deleteRoom: (codeOrId: string | number, token?: string) =>
    apiRequest<{ message?: string }>(`/admin/rooms/${codeOrId}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
};
