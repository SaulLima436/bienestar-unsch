export const REQUEST_STATUSES = [
  "Solicitada",
  "En revisión",
  "En atención",
  "Atendida",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const APPOINTMENT_STATUSES = ["active", "cancelled", "closed"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export type Role = "student" | "professional";

export interface UserSummary {
  id: string;
  displayName: string;
  role: Role;
  areaId: string | null;
}

export interface AreaSummary {
  id: string;
  name: string;
}

export interface ServiceSummary {
  id: string;
  name: string;
  shortDescription: string;
  requirements: string;
  demoLabel: string;
}

export interface RequestDetail {
  id: string;
  serviceId: string;
  serviceName: string;
  areaId: string;
  areaName: string;
  reason: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  attendedAt: string | null;
}

export interface AppointmentSummary {
  id: string;
  requestId: string;
  serviceId: string;
  serviceName: string;
  startsAt: string;
  place: string;
}

export interface ListResponse<T> {
  items: T[];
  nextCursor: string | null;
}

export interface StudentDashboard {
  role: "student";
  requestCounts: {
    requested: number;
    inReview: number;
    inProgress: number;
    attended: number;
  };
  nextAppointment: AppointmentSummary | null;
}

export interface ProfessionalDashboard {
  role: "professional";
  area: AreaSummary;
  pendingCount: number;
  attendedCount: number;
  todayAppointmentCount: number;
  todayAppointments: AppointmentSummary[];
  recentRequests: RequestDetail[];
}

export type DashboardResponse = StudentDashboard | ProfessionalDashboard;

export interface ServiceListResponse {
  items: ServiceSummary[];
}

export interface AreaListResponse {
  items: AreaSummary[];
}

export interface ChatResponse {
  answer: string;
  source: "available-data" | "fallback";
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export interface CursorPayload {
  v: 1;
  resource: "requests" | "appointments" | "history";
  at: string;
  id: string;
}

export interface AiFact {
  ref: string;
  value: unknown;
}

export interface AiModelOutput {
  intent: "services" | "requests" | "appointments" | "summary";
  facts: AiFact[];
}

export interface AiContext {
  intent: AiModelOutput["intent"];
  role: Role;
  facts: AiFact[];
}
