import type { AiContext, ChatResponse } from "../../shared/types";
import { hasExactKeys, normalizeRequiredText } from "../../shared/validation";
import { requireSession, type Env } from "../auth";
import { buildContext } from "../ai/student-context";
import {
  buildAnswer,
  classifyMessage,
  contextsEqual,
  FALLBACK_ANSWER,
  validateModelOutput,
  type ModelInvoker,
} from "../ai/answer";
import { invokeModel } from "../ai/provider";
import { consumeChatRateLimit } from "../data/chat-rate-limit";
import { json, readJsonObject, validationError } from "../http";

export async function handleChat(
  request: Request,
  env: Env,
  modelInvoker?: ModelInvoker,
): Promise<Response> {
  const session = await requireSession(request, env);
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["message"])) {
    throw validationError("El cuerpo debe incluir solo el mensaje.");
  }
  const message = normalizeRequiredText(body.message, 1000);
  if (message === null) throw validationError("El mensaje debe tener entre 1 y 1000 caracteres.");

  if (!(await consumeChatRateLimit(env.DB, session.user.id))) {
    return json(
      { error: { code: "RATE_LIMITED", message: "Alcanzaste el límite temporal de consultas. Inténtalo en un minuto." } },
      429,
      { "Retry-After": "60" },
    );
  }

  const classification = classifyMessage(session.user.role, message);
  if (classification.kind === "refuse") {
    return json({ answer: classification.answer, source: "fallback" } satisfies ChatResponse);
  }
  if (classification.kind === "unavailable") {
    return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
  }

  const intent = classification.intent;
  const context = await buildContext(env.DB, session.user, intent);
  if (context.facts.length === 0) {
    return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
  }

  try {
    const raw = modelInvoker ? await modelInvoker(context) : await invokeModel(env, context);
    const validated = validateModelOutput(raw, context);
    if (!validated) {
      return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
    }
    // Revalidación: una derivación o cierre durante la inferencia invalida hechos.
    const fresh: AiContext = await buildContext(env.DB, session.user, intent);
    if (!contextsEqual(context, fresh)) {
      return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
    }
    const answer = buildAnswer(fresh);
    if (!answer) {
      return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
    }
    return json({ answer, source: "available-data" } satisfies ChatResponse);
  } catch {
    return json({ answer: FALLBACK_ANSWER, source: "fallback" } satisfies ChatResponse);
  }
}
