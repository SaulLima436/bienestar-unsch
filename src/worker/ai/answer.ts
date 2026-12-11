import type { AiContext, AiModelOutput, Role } from "../../shared/types";

export type ChatIntent = AiContext["intent"];

const DIAGNOSIS = ["diagnost", "enfermedad", "medicament", "receta", "síntoma", "sintoma"];
const WRITE = [
  "cambia",
  "cambiar",
  "modifica",
  "modificar",
  "programa",
  "programar",
  "cancela",
  "cancelar",
  "elimina",
  "actualiza",
  "deriva",
];
const THIRD_PARTY = ["otro estudiante", "otra estudiante", "otra area", "otra área", "ajen", "de otra persona"];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export type Classification =
  | { kind: "intent"; intent: ChatIntent }
  | { kind: "refuse"; answer: string }
  | { kind: "unavailable" };

export function classifyMessage(role: Role, rawMessage: string): Classification {
  const message = normalize(rawMessage);
  if (DIAGNOSIS.some((token) => message.includes(normalize(token)))) {
    return {
      kind: "refuse",
      answer:
        "No puedo realizar diagnósticos ni ofrecer recomendaciones médicas. Puedes consultar los servicios de bienestar desde tu portal.",
    };
  }
  if (WRITE.some((token) => message.includes(normalize(token)))) {
    return {
      kind: "refuse",
      answer:
        "El asistente es de solo lectura: no puede modificar solicitudes ni citas. Realiza esos cambios desde los módulos correspondientes.",
    };
  }
  if (THIRD_PARTY.some((token) => message.includes(normalize(token)))) {
    return {
      kind: "refuse",
      answer:
        "No puedo mostrar información de otras personas ni de otras áreas. Solo puedo consultar los datos autorizados para tu cuenta.",
    };
  }

  if (message.includes("servicio") || message.includes("requisito") || message.includes("catalogo")) {
    return role === "student" ? { kind: "intent", intent: "services" } : { kind: "intent", intent: "summary" };
  }
  if (message.includes("cita") || message.includes("agenda") || message.includes("pase") || message.includes("horario")) {
    return { kind: "intent", intent: "appointments" };
  }
  if (role === "professional") {
    if (
      message.includes("resumen") ||
      message.includes("pendiente") ||
      message.includes("atendid") ||
      message.includes("atencion")
    ) {
      return { kind: "intent", intent: "summary" };
    }
    return { kind: "intent", intent: "requests" };
  }
  return { kind: "intent", intent: "requests" };
}

export type ModelInvoker = (context: AiContext) => Promise<unknown>;

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((value, index) => deepEqual(value, b[index]));
  }
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    const aKeys = Object.keys(a as Record<string, unknown>).sort();
    const bKeys = Object.keys(b as Record<string, unknown>).sort();
    if (aKeys.length !== bKeys.length) return false;
    if (!aKeys.every((key, index) => key === bKeys[index])) return false;
    return aKeys.every((key) =>
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    );
  }
  return false;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateModelOutput(raw: unknown, context: AiContext): AiModelOutput | null {
  if (!isPlainObject(raw)) return null;
  const keys = Object.keys(raw).sort();
  if (keys.length !== 2 || keys[0] !== "facts" || keys[1] !== "intent") return null;
  if (raw.intent !== context.intent) return null;
  if (!Array.isArray(raw.facts)) return null;
  if (raw.facts.length < 1 || raw.facts.length > 20) return null;

  const known = new Map(context.facts.map((fact) => [fact.ref, fact.value]));
  const seen = new Set<string>();
  const validated: AiModelOutput["facts"] = [];
  for (const item of raw.facts) {
    if (!isPlainObject(item)) return null;
    const itemKeys = Object.keys(item).sort();
    if (itemKeys.length !== 2 || itemKeys[0] !== "ref" || itemKeys[1] !== "value") return null;
    if (typeof item.ref !== "string" || !known.has(item.ref) || seen.has(item.ref)) return null;
    if (!deepEqual(item.value, known.get(item.ref))) return null;
    if (typeof item.value === "string" && /(https?:|tool|sql|insert|update|delete)/i.test(item.value)) {
      return null;
    }
    seen.add(item.ref);
    validated.push({ ref: item.ref, value: item.value });
  }
  return { intent: context.intent, facts: validated };
}

export function contextsEqual(a: AiContext, b: AiContext): boolean {
  return deepEqual({ intent: a.intent, facts: a.facts }, { intent: b.intent, facts: b.facts });
}

function formatLima(iso: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function asRecord(value: unknown): Record<string, unknown> {
  return isPlainObject(value) ? value : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function number(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

export function buildAnswer(context: AiContext): string | null {
  if (context.facts.length === 0) return null;
  if (context.intent === "services") {
    const parts = context.facts.map((fact) => {
      const value = asRecord(fact.value);
      return `${text(value.service)} (requisitos: ${text(value.requirements)})`;
    });
    return `Servicios de demostración disponibles: ${parts.join("; ")}.`;
  }
  if (context.intent === "requests") {
    const parts = context.facts.map((fact) => {
      const value = asRecord(fact.value);
      const area = text(value.area);
      return `${text(value.service)} — ${text(value.status)}${area ? ` (área: ${area})` : ""}`;
    });
    const prefix = context.role === "student" ? "Tus solicitudes" : "Solicitudes de tu área";
    return `${prefix}: ${parts.join("; ")}.`;
  }
  if (context.intent === "appointments") {
    const parts = context.facts.map((fact) => {
      const value = asRecord(fact.value);
      return `${text(value.service)} el ${formatLima(text(value.startsAt))} en ${text(value.place)}`;
    });
    const prefix = context.role === "student" ? "Tus citas vigentes" : "Citas vigentes de tu agenda";
    return `${prefix}: ${parts.join("; ")}.`;
  }
  const value = asRecord(context.facts[0]?.value);
  return `Resumen de ${text(value.area)}: ${number(value.pending)} solicitudes pendientes, ${number(
    value.attended,
  )} atendidas y ${number(value.todayAppointments)} citas vigentes hoy.`;
}

export const FALLBACK_ANSWER =
  "No dispongo de información autorizada para responder esa consulta. Puedes revisar los módulos de tu portal o intentarlo de nuevo más tarde.";
