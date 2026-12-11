import { useState } from "react";
import type { UserSummary } from "../../shared/types";
import { api } from "../api/client";
import { ErrorNotice } from "../components/ErrorNotice";
import { FormField } from "../components/FormField";
import { Icon } from "../components/Icon";

export function LoginPage({ onSuccess }: { onSuccess: (user: UserSummary) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Completa el correo y la contraseña.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.login(email, password);
      onSuccess(response.user);
    } catch {
      setError("Correo o contraseña incorrectos");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-shell">
        <section className="login-identity" aria-label="Bienestar Universitario UNSCH">
          <p className="identity-kicker">UNSCH <span>· 1677</span></p>
          <div className="identity-main">
            <span className="identity-rule" />
            <h2>Bienestar<br />Universitario</h2>
            <p>Tus servicios, en un solo lugar.</p>
          </div>
          <p className="identity-footer">Universidad Nacional de San Cristóbal de Huamanga</p>
        </section>
        <section className="login-card">
          <img src="/brand/escudo-unsch-referencia.jpg" alt="Escudo de la UNSCH" className="login-escudo" />
          <h1>Iniciar sesión</h1>
          <p className="muted login-intro">Accede con tu cuenta institucional</p>
          {error ? <ErrorNotice message={error} /> : null}
          <form className="form" onSubmit={submit}>
          <FormField label="Correo institucional" htmlFor="login-email">
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              placeholder="usuario@unsch.edu.pe"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField>
          <FormField label="Contraseña" htmlFor="login-password">
            <span className="password-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button type="button" className="password-toggle" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>
                <Icon name={showPassword ? "eyeOff" : "eye"} />
              </button>
            </span>
          </FormField>
          <button className="button login-submit" type="submit" disabled={busy}>
            {busy ? "Ingresando…" : "Ingresar"}
          </button>
          </form>
          <p className="login-demo">Prototipo académico no oficial · Datos ficticios</p>
        </section>
      </div>
    </main>
  );
}
