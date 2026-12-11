import { getSession, isSecureRequest, sessionCookie, clearedSessionCookie, verifyPassword, type Env } from "../auth";
import { storeSession, removeSession } from "../data/sessions";
import { json, readJsonObject, validationError, HttpError } from "../http";
import type { Role } from "../../shared/types";
import { hasExactKeys, isValidEmail, isValidPassword, normalizeEmail } from "../../shared/validation";

interface LoginRow {
  id: string;
  display_name: string;
  role: Role;
  area_id: string | null;
  password_hash: string;
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function login(request: Request, env: Env): Promise<Response> {
  const body = await readJsonObject(request);
  if (!hasExactKeys(body, ["email", "password"])) {
    throw validationError("El cuerpo debe incluir solo correo y contraseña.");
  }
  if (!isValidEmail(body.email) || !isValidPassword(body.password)) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
  }
  const email = normalizeEmail(body.email);
  const row = await env.DB.prepare(
    "SELECT id, display_name, role, area_id, password_hash FROM users WHERE email = ?",
  )
    .bind(email)
    .first<LoginRow>();

  const valid = row ? await verifyPassword(body.password, row.password_hash) : false;
  if (!row || !valid) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
  }

  const token = randomToken();
  await storeSession(env.DB, row.id, token);
  return json(
    {
      user: {
        id: row.id,
        displayName: row.display_name,
        role: row.role,
        areaId: row.area_id,
      },
    },
    200,
    { "Set-Cookie": sessionCookie(token, isSecureRequest(request)) },
  );
}

export async function logout(request: Request, env: Env): Promise<Response> {
  const session = await getSession(request, env);
  if (session) await removeSession(env.DB, session);
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": clearedSessionCookie(isSecureRequest(request)) },
  });
}

export async function me(request: Request, env: Env): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) throw new HttpError(401, "AUTH_REQUIRED", "Debes iniciar sesión.");
  return json({ user: session.user });
}
