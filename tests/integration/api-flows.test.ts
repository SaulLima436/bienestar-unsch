import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handleApi } from "../../src/worker/index";
import { handleChat } from "../../src/worker/routes/chat";
import { createAppHarness, post, responseJson, type AppHarness, APP_ORIGIN } from "../helpers/app";

let app: AppHarness;
let ana: string;
let luis: string;
let comedor: string;
let psicologia: string;
let social: string;

beforeEach(async () => {
  app = await createAppHarness();
  ana = (await app.login("ana@demo.unsch.pe")).cookie;
  luis = (await app.login("luis@demo.unsch.pe")).cookie;
  comedor = (await app.login("comedor@demo.unsch.pe")).cookie;
  psicologia = (await app.login("psicologia@demo.unsch.pe")).cookie;
  social = (await app.login("social@demo.unsch.pe")).cookie;
});

afterEach(() => app.close());

describe("acceso y sesiones", () => {
  it("identifica ambos roles desde la misma pantalla de acceso y guarda solo el hash de sesión", async () => {
    const student = await app.request("/api/me", {}, ana);
    const professional = await app.request("/api/me", {}, comedor);
    expect((await responseJson<{ user: { role: string } }>(student)).user.role).toBe("student");
    expect((await responseJson<{ user: { role: string; areaId: string } }>(professional)).user).toMatchObject({
      role: "professional",
      areaId: "area_comedor",
    });
    const tokens = app.db.raw().prepare("SELECT token_hash FROM sessions").all() as { token_hash: string }[];
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.every((row) => row.token_hash.length === 64)).toBe(true);
    expect(ana).not.toContain(tokens[0].token_hash);
  });

  it("devuelve el mismo error genérico para credenciales incorrectas existentes e inexistentes", async () => {
    const invalidExisting = await app.request("/api/session", post({ email: "ana@demo.unsch.pe", password: "incorrecta" }));
    const invalidUnknown = await app.request("/api/session", post({ email: "nadie@demo.unsch.pe", password: "incorrecta" }));
    expect(invalidExisting.status).toBe(401);
    const existingBody = await responseJson<{ error: { code: string } }>(invalidExisting);
    expect(existingBody).toEqual(await responseJson(invalidUnknown));
    expect(existingBody.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("revoca la sesión al cerrar y exige Origin válido para cambios", async () => {
    const response = await app.request("/api/session", { method: "DELETE" }, ana);
    expect(response.status).toBe(204);
    expect((await app.request("/api/me", {}, ana)).status).toBe(401);

    const before = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    const noOrigin = new Request(`${APP_ORIGIN}/api/requests`, {
      method: "POST",
      headers: { Cookie: luis, "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: "svc_comedor", reason: "Motivo ficticio válido" }),
    });
    const denied = await handleApi(noOrigin, app.env);
    const after = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    expect(denied.status).toBe(403);
    expect(after.count).toBe(before.count);
  });

  it("deniega roles incorrectos y responde JSON 404 en rutas API desconocidas", async () => {
    expect((await app.request("/api/professional/derivation-areas", {}, ana)).status).toBe(403);
    const response = await app.request("/api/ruta-inexistente");
    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toContain("application/json");
  });

  it("rechaza sesiones vencidas", async () => {
    const token = ana.split("=")[1];
    const { sha256Hex } = await import("../../src/worker/auth");
    const tokenHash = await sha256Hex(token);
    app.db.raw().prepare("UPDATE sessions SET expires_at = ? WHERE token_hash = ?").run("2000-01-01T00:00:00.000Z", tokenHash);
    expect((await app.request("/api/me", {}, ana)).status).toBe(401);
  });
});

describe("catálogo, solicitudes y permisos", () => {
  it("muestra solo los tres servicios ficticios y crea solicitudes con identidad de sesión", async () => {
    const services = await app.request("/api/services", {}, ana);
    expect((await responseJson<{ items: unknown[] }>(services)).items).toHaveLength(3);

    const response = await app.request(
      "/api/requests",
      post({ serviceId: "svc_social", reason: "  Motivo ficticio para la solicitud  " }),
      ana,
    );
    const request = await responseJson<{ id: string; status: string; areaId: string; reason: string }>(response);
    expect(response.status).toBe(201);
    expect(request).toMatchObject({ status: "Solicitada", areaId: "area_social", reason: "Motivo ficticio para la solicitud" });
    const stored = app.db.raw().prepare("SELECT student_id FROM requests WHERE id = ?").get(request.id) as { student_id: string };
    expect(stored.student_id).toBe("usr_ana");
  });

  it("devuelve dashboard con contrato y rol del servidor", async () => {
    const student = await responseJson<{ role: string; requestCounts: object; nextAppointment: unknown }>(await app.request("/api/dashboard", {}, ana));
    expect(student).toMatchObject({ role: "student", requestCounts: { requested: expect.any(Number), inReview: expect.any(Number), inProgress: expect.any(Number), attended: expect.any(Number) } });
    expect(student).toHaveProperty("nextAppointment");
    expect(Object.keys(student).sort()).toEqual(["nextAppointment", "requestCounts", "role"]);
    const detail = await responseJson<Record<string, unknown>>(await app.request("/api/requests/req_ana_comedor", {}, ana));
    expect(Object.keys(detail).sort()).toEqual(["areaId", "areaName", "attendedAt", "createdAt", "id", "reason", "serviceId", "serviceName", "status", "updatedAt"]);
    const professional = await responseJson<{ role: string; area: { id: string; name: string }; pendingCount: number; attendedCount: number; todayAppointments: unknown[]; recentRequests: unknown[] }>(await app.request("/api/dashboard", {}, comedor));
    expect(professional).toMatchObject({ role: "professional", area: { id: "area_comedor", name: "Comedor" }, pendingCount: expect.any(Number), attendedCount: expect.any(Number) });
    expect(professional.todayAppointments.length).toBeLessThanOrEqual(5);
    expect(professional.recentRequests.length).toBeLessThanOrEqual(5);
    expect(Object.keys(professional).sort()).toEqual(["area", "attendedCount", "pendingCount", "recentRequests", "role", "todayAppointmentCount", "todayAppointments"]);
  });

  it("valida motivo en puntos de código Unicode y no crea registros inválidos", async () => {
    const count = () => (app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number }).count;
    const before = count();
    expect((await app.request("/api/requests", post({ serviceId: "svc_comedor", reason: " " }), ana)).status).toBe(400);
    expect((await app.request("/api/requests", post({ serviceId: "svc_comedor", reason: "🌱".repeat(501) }), ana)).status).toBe(400);
    expect(count()).toBe(before);
    expect((await app.request("/api/requests", post({ serviceId: "svc_comedor", reason: "🌱".repeat(500) }), ana)).status).toBe(201);
  });

  it("filtra listados por titular/área y oculta detalles ajenos con 404", async () => {
    const own = await app.request("/api/requests", {}, ana);
    const ownItems = await responseJson<{ items: { id: string }[] }>(own);
    expect(ownItems.items.some((item) => item.id === "req_luis_comedor")).toBe(false);
    expect((await app.request("/api/requests/req_luis_comedor", {}, ana)).status).toBe(404);
    expect((await app.request("/api/requests/req_ana_comedor", {}, psicologia)).status).toBe(404);
    const areaList = await app.request("/api/requests", {}, comedor);
    expect((await responseJson<{ items: { areaId: string }[] }>(areaList)).items.every((item) => item.areaId === "area_comedor")).toBe(true);
  });

  it("actualiza estados solo en secuencia y refleja el cierre en área e historial", async () => {
    const invalid = await app.request("/api/requests/req_ana_comedor/status", post({ to: "Atendida" }, "PATCH"), comedor);
    expect(invalid.status).toBe(409);
    expect((await app.request("/api/requests/req_ana_comedor/status", post({ to: "En atención" }, "PATCH"), comedor)).status).toBe(200);
    expect((await app.request("/api/requests/req_ana_comedor/status", post({ to: "En atención" }, "PATCH"), psicologia)).status).toBe(404);
    const review = await app.request("/api/requests/req_luis_social/status", post({ to: "En revisión" }, "PATCH"), social);
    expect(review.status).toBe(200);
    expect((await responseJson<{ status: string }>(review)).status).toBe("En revisión");
  });
});

describe("citas, derivación y cierre administrativo", () => {
  it("crea pase propio, oculta pase ajeno y rechaza fecha pasada o solicitud inelegible", async () => {
    expect((await app.request("/api/appointments/appt_ana_comedor/pass", {}, ana)).status).toBe(200);
    expect((await app.request("/api/appointments/appt_ana_comedor/pass", {}, luis)).status).toBe(404);
    expect((await app.request("/api/requests/req_luis_social/appointments", post({ startsAt: new Date(Date.now() + 86400000).toISOString(), place: "Sala" }), social)).status).toBe(409);
    expect((await app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: "2020-01-01T00:00:00.000Z", place: "Sala" }), comedor)).status).toBe(400);
    const own = await responseJson<{ items: { id: string }[] }>(await app.request("/api/appointments", {}, ana));
    expect(own.items.map((item) => item.id).sort()).toEqual(["appt_ana_comedor", "appt_ana_psicologia"]);
  });

  it("rechaza dos citas vigentes para una solicitud y bloques superpuestos del profesional", async () => {
    const start = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000);
    const firstTime = start.toISOString();
    const overlappingTime = new Date(start.getTime() + 10 * 60 * 1000).toISOString();
    const [one, secondForSameRequest] = await Promise.all([
      app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: firstTime, place: "Sala 4" }), comedor),
      app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: firstTime, place: "Sala 5" }), comedor),
    ]);
    expect([one.status, secondForSameRequest.status].sort()).toEqual([201, 409]);
    const otherRequest = await app.request("/api/requests/req_luis_comedor/appointments", post({ startsAt: overlappingTime, place: "Sala 6" }), comedor);
    expect(otherRequest.status).toBe(409);
    const activeCount = app.db.raw().prepare("SELECT COUNT(*) AS count FROM appointments WHERE status = 'active' AND request_id = 'req_luis_comedor_2'").get() as { count: number };
    expect(activeCount.count).toBe(1);
  });

  it("acepta lugares de 200 caracteres y bloques adyacentes, y rechaza 201", async () => {
    const start = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    const rejected = await app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: start.toISOString(), place: "S".repeat(201) }), comedor);
    expect(rejected.status).toBe(400);
    const first = await app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: start.toISOString(), place: "S".repeat(200) }), comedor);
    expect(first.status).toBe(201);
    app.db.raw().prepare(`INSERT INTO requests (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at)
      VALUES ('req_adjacent', 'usr_ana', 'svc_comedor', 'area_comedor', 'Motivo ficticio', 'En revisión', ?, ?, NULL)`)
      .run(new Date().toISOString(), new Date().toISOString());
    const adjacent = await app.request("/api/requests/req_adjacent/appointments", post({ startsAt: new Date(start.getTime() + 30 * 60 * 1000).toISOString(), place: "Sala" }), comedor);
    expect(adjacent.status).toBe(201);
  });

  it("lista destinos distintos al área actual y deriva cancelando pase y agenda de origen", async () => {
    const destinations = await responseJson<{ items: { id: string }[] }>(await app.request("/api/professional/derivation-areas", {}, psicologia));
    expect(destinations.items.map((item) => item.id).sort()).toEqual(["area_comedor", "area_social"]);
    const derived = await app.request("/api/requests/req_ana_psicologia/derivations", post({ destinationAreaId: "area_social" }), psicologia);
    expect(derived.status).toBe(200);
    expect((await responseJson<{ status: string; areaId: string }>(derived)).status).toBe("En revisión");
    expect((await app.request("/api/requests/req_ana_psicologia", {}, psicologia)).status).toBe(404);
    expect((await app.request("/api/requests/req_ana_psicologia", {}, social)).status).toBe(200);
    expect((await app.request("/api/appointments/appt_ana_psicologia/pass", {}, ana)).status).toBe(404);
    const appointment = app.db.raw().prepare("SELECT status FROM appointments WHERE id = ?").get("appt_ana_psicologia") as { status: string };
    expect(appointment.status).toBe("cancelled");
    const sourceChat = await responseJson<{ source: string; answer: string }>(await app.request("/api/chat", post({ message: "mis trámites" }), psicologia));
    expect(sourceChat.source).toBe("fallback");
    expect(sourceChat.answer).not.toContain("Motivo ficticio de Ana");
  });

  it("cierra cita al pasar a Atendida sin pase activo y conserva historial administrativo", async () => {
    const advanced = await app.request("/api/requests/req_ana_comedor/status", post({ to: "En atención" }, "PATCH"), comedor);
    expect(advanced.status).toBe(200);
    const closed = await app.request("/api/requests/req_ana_comedor/status", post({ to: "Atendida" }, "PATCH"), comedor);
    const body = await responseJson<{ status: string; attendedAt: string }>(closed);
    expect(body.status).toBe("Atendida");
    expect(body.attendedAt).toBeTruthy();
    expect((await app.request("/api/appointments/appt_ana_comedor/pass", {}, ana)).status).toBe(404);
    const record = app.db.raw().prepare("SELECT status, closed_at FROM appointments WHERE id = ?").get("appt_ana_comedor") as { status: string; closed_at: string };
    expect(record.status).toBe("closed");
    expect(record.closed_at).toBe(body.attendedAt);
    const agenda = await responseJson<{ items: { id: string }[] }>(await app.request("/api/appointments", {}, comedor));
    expect(agenda.items.some((item) => item.id === "appt_ana_comedor")).toBe(false);
    const history = await responseJson<{ items: { id: string; status: string; attendedAt: string | null }[] }>(await app.request("/api/professional/history", {}, comedor));
    expect(history.items.find((item) => item.id === "req_ana_comedor")).toMatchObject({ status: "Atendida", attendedAt: body.attendedAt });
    expect((await app.request("/api/requests/req_ana_comedor/status", post({ to: "En atención" }, "PATCH"), comedor)).status).toBe(409);
  });

  it("mantiene consistencia si derivación o cierre suceden antes o después de crear una cita", async () => {
    const date = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    const derivedFirst = await app.request("/api/requests/req_ana_psicologia/derivations", post({ destinationAreaId: "area_social" }), psicologia);
    expect(derivedFirst.status).toBe(200);
    const rejectedAfterTransfer = await app.request("/api/requests/req_ana_psicologia/appointments", post({ startsAt: date(300), place: "Sala" }), psicologia);
    expect(rejectedAfterTransfer.status).toBe(404);

    const scheduledBeforeTransfer = await app.request("/api/requests/req_luis_comedor_2/appointments", post({ startsAt: date(350), place: "Sala" }), comedor);
    expect(scheduledBeforeTransfer.status).toBe(201);
    const transferAfterSchedule = await app.request("/api/requests/req_luis_comedor_2/derivations", post({ destinationAreaId: "area_social" }), comedor);
    expect(transferAfterSchedule.status).toBe(200);
    const cancelled = app.db.raw().prepare("SELECT status FROM appointments WHERE request_id = ? AND professional_id = ?").get("req_luis_comedor_2", "usr_comedor") as { status: string };
    expect(cancelled.status).toBe("cancelled");

    const closedFirst = await app.request("/api/requests/req_luis_comedor/status", post({ to: "Atendida" }, "PATCH"), comedor);
    expect(closedFirst.status).toBe(200);
    const appointmentAfterClose = await app.request("/api/requests/req_luis_comedor/appointments", post({ startsAt: date(400), place: "Sala" }), comedor);
    expect(appointmentAfterClose.status).toBe(409);

    app.db.raw().prepare(`INSERT INTO requests (id, student_id, service_id, current_area_id, reason, status, created_at, updated_at, attended_at)
      VALUES ('req_close_after_schedule', 'usr_ana', 'svc_comedor', 'area_comedor', 'Motivo ficticio', 'En revisión', ?, ?, NULL)`)
      .run(new Date().toISOString(), new Date().toISOString());
    const advance = await app.request("/api/requests/req_close_after_schedule/status", post({ to: "En atención" }, "PATCH"), comedor);
    expect(advance.status).toBe(200);
    const appointmentBeforeClose = await app.request("/api/requests/req_close_after_schedule/appointments", post({ startsAt: date(500), place: "Sala" }), comedor);
    expect(appointmentBeforeClose.status).toBe(201);
    const closedAfterSchedule = await app.request("/api/requests/req_close_after_schedule/status", post({ to: "Atendida" }, "PATCH"), comedor);
    expect(closedAfterSchedule.status).toBe(200);
    const closedAppointment = app.db.raw().prepare("SELECT status FROM appointments WHERE request_id = ?").get("req_close_after_schedule") as { status: string };
    expect(closedAppointment.status).toBe("closed");
  });
});

describe("contrato REST y permisos de origen", () => {
  it("rechaza límites, cursores y parámetros no válidos con JSON 400", async () => {
    for (const [path, cookie] of [["/api/requests?limit=51", ana], ["/api/requests?cursor=not-a-cursor", ana], ["/api/appointments?limit=0", ana], ["/api/professional/history?extra=1", comedor]] as const) {
      const response = await app.request(path, {}, cookie);
      expect(response.status, path).toBe(400);
      expect(response.headers.get("content-type")).toContain("application/json");
    }
  });

  it("rechaza mutaciones de otro origen sin cambiar datos", async () => {
    const before = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    for (const [path, method, body, cookie] of [
      ["/api/requests", "POST", { serviceId: "svc_comedor", reason: "Motivo ficticio" }, ana],
      ["/api/requests/req_ana_comedor/status", "PATCH", { to: "En atención" }, comedor],
      ["/api/session", "DELETE", undefined, ana],
      ["/api/chat", "POST", { message: "mis trámites" }, ana],
    ] as const) {
      const response = await handleApi(new Request(`${APP_ORIGIN}${path}`, {
        method,
        headers: { Origin: "https://origen-invalido.example", Cookie: cookie, "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }), app.env);
      expect(response.status).toBe(403);
    }
    const after = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    expect(after.count).toBe(before.count);
    const request = app.db.raw().prepare("SELECT status FROM requests WHERE id = ?").get("req_ana_comedor") as { status: string };
    expect(request.status).toBe("En revisión");
    expect((await app.request("/api/me", {}, ana)).status).toBe(200);
  });
});

describe("asistente de consulta", () => {
  it("selecciona el modelo de texto vigente solo con autorizacion real explicita", async () => {
    const { invokeModel } = await import("../../src/worker/ai/provider");
    const context = { intent: "services" as const, role: "student" as const, facts: [{ ref: "f1", value: { name: "Beca de comedor" } }] };
    let selectedModel = "";
    let modelInput: Record<string, unknown> = {};
    app.env.AI_MODE = "real";
    app.env.AI_REAL_AUTHORIZED = "true";
    app.env.AI = { run: async (model, input) => {
      selectedModel = model;
      modelInput = input;
      return { response: JSON.stringify({ intent: "services", facts: context.facts }) };
    } };
    const result = await invokeModel(app.env, context);
    expect(selectedModel).toBe("@cf/google/gemma-4-26b-a4b-it");
    expect(modelInput).toMatchObject({ max_tokens: 256, temperature: 0.1, response_format: { type: "json_object" } });
    expect(result).toEqual({ intent: "services", facts: context.facts });
  });

  it("usa datos autorizados de estudiante y profesional en modo simulado", async () => {
    const studentAnswer = await responseJson<{ answer: string; source: string }>(await app.request("/api/chat", post({ message: "¿Qué servicios hay?" }), ana));
    expect(studentAnswer.source).toBe("available-data");
    expect(studentAnswer.answer).toContain("Beca de comedor");
    const professionalAnswer = await responseJson<{ answer: string; source: string }>(await app.request("/api/chat", post({ message: "resumen de pendientes" }), comedor));
    expect(professionalAnswer.source).toBe("available-data");
    expect(professionalAnswer.answer).toContain("Comedor");
  });

  it("rechaza diagnósticos, escrituras, terceros y mensajes fuera de límites", async () => {
    for (const message of ["dame un diagnóstico", "cambia mi cita", "datos de otro estudiante"]) {
      const response = await app.request("/api/chat", post({ message }), ana);
      expect((await responseJson<{ source: string }>(response)).source).toBe("fallback");
    }
    expect((await app.request("/api/chat", post({ message: " " }), ana)).status).toBe(400);
    expect((await app.request("/api/chat", post({ message: "x".repeat(1000) }), ana)).status).toBe(200);
    expect((await app.request("/api/chat", post({ message: "x".repeat(1001) }), ana)).status).toBe(400);
  });

  it("limita el chat a 10 consultas válidas por cuenta cada 60 segundos", async () => {
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      expect((await app.request("/api/chat", post({ message: "¿Qué servicios hay?" }), ana)).status).toBe(200);
    }
    const limited = await app.request("/api/chat", post({ message: "¿Qué servicios hay?" }), ana);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    expect(await responseJson(limited)).toMatchObject({ error: { code: "RATE_LIMITED" } });

    // El límite es por cuenta; no bloquea a otro usuario.
    expect((await app.request("/api/chat", post({ message: "resumen de pendientes" }), comedor)).status).toBe(200);

    // La ventana vence sin esperar 60 segundos reales.
    const { consumeChatRateLimit } = await import("../../src/worker/data/chat-rate-limit");
    const row = app.db.raw().prepare("SELECT window_started_at FROM chat_rate_limits WHERE user_id = 'usr_ana'").get() as { window_started_at: number };
    expect(await consumeChatRateLimit(app.env.DB, "usr_ana", row.window_started_at + 60_000)).toBe(true);
  });

  it("descarta respuestas simuladas alteradas y no realiza escrituras", async () => {
    const before = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    const rawRequest = new Request(`${APP_ORIGIN}/api/chat`, {
      method: "POST",
      headers: { Origin: APP_ORIGIN, Cookie: ana, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "mis trámites" }),
    });
    const response = await handleChat(rawRequest, app.env, async () => ({ intent: "requests", facts: [{ ref: "f1", value: { service: "Solicitud ajena", status: "Inventado", area: "Otra área" } }] }));
    expect((await responseJson<{ source: string; answer: string }>(response)).source).toBe("fallback");
    const after = app.db.raw().prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number };
    expect(after.count).toBe(before.count);
  });

  it("revalida el área si una solicitud se deriva mientras se consulta el modelo", async () => {
    const rawRequest = new Request(`${APP_ORIGIN}/api/chat`, {
      method: "POST",
      headers: { Origin: APP_ORIGIN, Cookie: comedor, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "resumen de pendientes" }),
    });
    const response = await handleChat(rawRequest, app.env, async (context) => {
      const moved = await app.request("/api/requests/req_luis_comedor_2/derivations", post({ destinationAreaId: "area_social" }), comedor);
      expect(moved.status).toBe(200);
      return { intent: context.intent, facts: context.facts.map(({ ref, value }) => ({ ref, value })) };
    });
    const answer = await responseJson<{ source: string; answer: string }>(response);
    expect(answer.source).toBe("fallback");
    expect(answer.answer).not.toContain("req_luis_comedor_2");
  });

  it("no invoca el binding si el modo está ausente, desconocido o real sin autorización", async () => {
    let calls = 0;
    const ai = { run: async () => { calls += 1; return "{}"; } };
    for (const [mode, authorized] of [[undefined, undefined], ["unknown", "true"], ["real", "false"]] as const) {
      app.env.AI_MODE = mode;
      app.env.AI_REAL_AUTHORIZED = authorized;
      app.env.AI = ai;
      const response = await app.request("/api/chat", post({ message: "mis trámites" }), ana);
      expect(response.status).toBe(200);
    }
    expect(calls).toBe(0);
  });
});
