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
