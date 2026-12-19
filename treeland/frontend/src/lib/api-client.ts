import { useAppStore } from "./store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function getApiErrorMessage(
  err: unknown,
  fallback: string,
  field?: string
): string {
  if (err instanceof ApiError && err.data && typeof err.data === "object") {
    const record = err.data as Record<string, unknown>;
    if (field && field in record) {
      return String(record[field]);
    }
    if (!field) {
      const first = Object.values(record)[0];
      if (first !== undefined) {
        return String(first);
      }
    }
  }
  return fallback;
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, logout } = useAppStore.getState();
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  if (!res.ok) {
    logout();
    return null;
  }

  const data = (await res.json()) as { access: string; refresh?: string };
  setTokens(data.access, data.refresh ?? refreshToken);
  return data.access;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null; _retried?: boolean } = {}
): Promise<T> {
  const { token, _retried, headers, ...rest } = options;
  const state = typeof window !== "undefined" ? useAppStore.getState() : null;
  const authToken = token ?? state?.accessToken ?? null;
  const cartToken = state?.cartToken ?? null;

  const mergedHeaders = new Headers(headers);
  if (
    !mergedHeaders.has("Content-Type") &&
    rest.body &&
    !(rest.body instanceof FormData)
  ) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (authToken) {
    mergedHeaders.set("Authorization", `Bearer ${authToken}`);
  }
  if (cartToken) {
    mergedHeaders.set("X-Cart-Token", cartToken);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  if (response.status === 401 && !_retried && typeof window !== "undefined") {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiFetch<T>(path, { ...options, token: newAccess, _retried: true });
    }
  }

  if (!response.ok) {
    let errorData: unknown = null;
    try {
      errorData = await response.json();
    } catch {
      // Ignore non-JSON error responses
    }
    throw new ApiError(
      response.status,
      `API request failed with status ${response.status}`,
      errorData
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}