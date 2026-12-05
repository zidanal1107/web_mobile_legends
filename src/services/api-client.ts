import { ApiErrorResponse, ApiResponse } from "@/types/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1";

let accessTokenMemory: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
  if (typeof window !== "undefined") {
    if (token) localStorage.setItem("access_token", token);
    else localStorage.removeItem("access_token");
  }
}

export function getAccessToken(): string | null {
  if (accessTokenMemory) return accessTokenMemory;
  if (typeof window !== "undefined") {
    accessTokenMemory = localStorage.getItem("access_token");
  }
  return accessTokenMemory;
}

export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(status: number, err: ApiErrorResponse["error"]) {
    super(err.message || "Terjadi kesalahan pada server");
    this.code = err.code || "UNKNOWN_ERROR";
    this.status = status;
    this.details = err.details;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (!res.ok) {
          setAccessToken(null);
          return null;
        }
        const json = (await res.json()) as ApiResponse<{ accessToken: string }>;
        if (json.success && json.data?.accessToken) {
          setAccessToken(json.data.accessToken);
          return json.data.accessToken;
        }
        setAccessToken(null);
        return null;
      } catch {
        setAccessToken(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { skipAuthRefresh, headers, body, ...rest } = options;
  const token = getAccessToken();

  const isFormData = body instanceof FormData;
  const mergedHeaders: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...rest,
    body,
    headers: mergedHeaders,
    credentials: "include",
  });

  // Auto-refresh jika 401 dan bukan endpoint auth
  if (res.status === 401 && !skipAuthRefresh && !endpoint.startsWith("/auth/")) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetch<T>(endpoint, { ...options, skipAuthRefresh: true });
    }
  }

  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (!res.ok || !json || !json.success) {
    const errorPayload =
      json && !json.success
        ? json.error
        : { code: "HTTP_ERROR", message: `Request gagal (${res.status})` };
    throw new ApiClientError(res.status, errorPayload);
  }

  return json.data;
}