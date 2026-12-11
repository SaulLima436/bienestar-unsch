import type { RequestStatus } from "../shared/types";

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatRequestStatus(status: RequestStatus): string {
  return status;
}

export function roleLabel(role: "student" | "professional"): string {
  return role === "student" ? "Estudiante" : "Profesional";
}

export function nextStatus(status: RequestStatus): RequestStatus | null {
  switch (status) {
    case "Solicitada":
      return "En revisión";
    case "En revisión":
      return "En atención";
    case "En atención":
      return "Atendida";
    default:
      return null;
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado.";
}
