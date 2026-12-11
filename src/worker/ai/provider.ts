import type { AiContext, AiModelOutput } from "../../shared/types";
import type { Env } from "../auth";
import { validateModelOutput } from "./answer";

export function simulatedModel(context: AiContext): AiModelOutput {
  return {
    intent: context.intent,
    facts: context.facts.map((fact) => ({ ref: fact.ref, value: fact.value })),
  };
}

/**
 * Invoca el modelo solo si el modo y la autorización local son explícitos.
 * Cualquier valor ausente o desconocido se trata como no disponible, nunca
 * como inferencia remota. La suite automatizada usa simulación.
 */
export async function invokeModel(env: Env, context: AiContext): Promise<unknown> {
  const mode = (env.AI_MODE ?? "simulated").toLowerCase();
  if (mode === "simulated") return simulatedModel(context);
  if (mode !== "real" || env.AI_REAL_AUTHORIZED !== "true" || !env.AI) {
    throw new Error("AI_MODE no autorizado");
  }
  const response = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
    max_tokens: 256,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Devuelve únicamente JSON con la forma {\"intent\":\"...\",\"facts\":[{\"ref\":\"...\",\"value\":...}]}. Usa solo referencias y valores del contexto; no escribas texto libre ni ejecutes acciones.",
      },
      { role: "user", content: JSON.stringify(context) },
    ],
  });
  if (typeof response === "string") return JSON.parse(response);
  if (response && typeof response === "object" && "response" in response) {
    const raw = (response as { response: unknown }).response;
    if (typeof raw === "string") return JSON.parse(raw);
    return raw;
  }
  return response;
}

export { validateModelOutput };
