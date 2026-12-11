import type {
  AppointmentSummary,
  AreaListResponse,
  ChatResponse,
  DashboardResponse,
  ListResponse,
  RequestDetail,
  RequestStatus,
  ServiceListResponse,
  UserSummary,
} from "../../shared/types";

export const SESSION_FORBIDDEN_EVENT = "bienestar:session-forbidden";

export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  const response = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers,
  });
  if (response.status === 204) return undefined as T;
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string } })?.error;
    if (response.status === 403 && error?.code === "FORBIDDEN" && typeof window !== "undefined") {
      window.dispatchEvent(new Event(SESSION_FORBIDDEN_EVENT));
    }
    throw new ApiClientError(
      response.status,
      error?.code ?? "ERROR",
      error?.message ?? "Ocurrió un error inesperado.",
    );
  }
  return body as T;
}

export const api = {
  me: () => request<{ user: UserSummary }>("/api/me"),
  login: (email: string, password: string) =>
    request<{ user: UserSummary }>("/api/session", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>("/api/session", { method: "DELETE" }),
  services: () => request<ServiceListResponse>("/api/services"),
  dashboard: () => request<DashboardResponse>("/api/dashboard"),
  requests: (params: { status?: RequestStatus; limit?: number; cursor?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.limit) query.set("limit", String(params.limit));
    if (params.cursor) query.set("cursor", params.cursor);
    const suffix = query.toString();
    return request<ListResponse<RequestDetail>>(`/api/requests${suffix ? `?${suffix}` : ""}`);
  },
  createRequest: (serviceId: string, reason: string) =>
    request<RequestDetail>("/api/requests", {
      method: "POST",
      body: JSON.stringify({ serviceId, reason }),
    }),
  request: (id: string) => request<RequestDetail>(`/api/requests/${encodeURIComponent(id)}`),
  updateStatus: (id: string, to: RequestStatus) =>
    request<RequestDetail>(`/api/requests/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ to }),
    }),
  createAppointment: (requestId: string, startsAt: string, place: string) =>
    request<AppointmentSummary>(`/api/requests/${encodeURIComponent(requestId)}/appointments`, {
      method: "POST",
      body: JSON.stringify({ startsAt, place }),
    }),
  appointments: (params: { from?: string; limit?: number; cursor?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.from) query.set("from", params.from);
    if (params.limit) query.set("limit", String(params.limit));
    if (params.cursor) query.set("cursor", params.cursor);
    const suffix = query.toString();
    return request<ListResponse<AppointmentSummary>>(`/api/appointments${suffix ? `?${suffix}` : ""}`);
  },
  pass: (id: string) =>
    request<AppointmentSummary>(`/api/appointments/${encodeURIComponent(id)}/pass`),
  derivationAreas: () => request<AreaListResponse>("/api/professional/derivation-areas"),
  derive: (id: string, destinationAreaId: string) =>
    request<RequestDetail>(`/api/requests/${encodeURIComponent(id)}/derivations`, {
      method: "POST",
      body: JSON.stringify({ destinationAreaId }),
    }),
  history: (params: { limit?: number; cursor?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.limit) query.set("limit", String(params.limit));
    if (params.cursor) query.set("cursor", params.cursor);
    const suffix = query.toString();
    return request<ListResponse<RequestDetail>>(`/api/professional/history${suffix ? `?${suffix}` : ""}`);
  },
  chat: (message: string) =>
    request<ChatResponse>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};
