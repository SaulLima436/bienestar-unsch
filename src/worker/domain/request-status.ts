import type { RequestStatus } from "../../shared/types";

const NEXT_STATUS: Record<RequestStatus, RequestStatus | null> = {
  Solicitada: "En revisión",
  "En revisión": "En atención",
  "En atención": "Atendida",
  Atendida: null,
};

export function nextRequestStatus(current: RequestStatus): RequestStatus | null {
  return NEXT_STATUS[current];
}

export function isAllowedTransition(from: RequestStatus, to: RequestStatus): boolean {
  return nextRequestStatus(from) === to;
}

export function isTerminalStatus(status: RequestStatus): boolean {
  return status === "Atendida";
}

export function canScheduleAppointment(status: RequestStatus): boolean {
  return status === "En revisión" || status === "En atención";
}

export function canDerive(status: RequestStatus): boolean {
  return !isTerminalStatus(status);
}
