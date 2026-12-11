import { useRef, useState } from "react";
import { api } from "../api/client";
import { codePointLength } from "../../shared/validation";
import { Icon } from "./Icon";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const SAFE_FALLBACK =
  "El asistente no está disponible en este momento. Puedes seguir usando el resto del portal.";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    if (codePointLength(message) > 1000) {
      setMessages((current) => [...current, { role: "assistant", text: "El mensaje no puede superar los 1.000 caracteres." }]);
      return;
    }
    setMessages((current) => [...current, { role: "user", text: message }]);
    setText("");
    setBusy(true);
    try {
      const response = await api.chat(message);
      setMessages((current) => [...current, { role: "assistant", text: response.answer }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", text: SAFE_FALLBACK }]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="chat-widget">
      {open ? (
        <section className="chat-panel" aria-label="Asistente de consulta">
          <header className="chat-header">
            <div className="chat-header-title"><span className="chat-header-icon"><Icon name="chat" /></span><div><strong>Asistente de Bienestar</strong><small>Consultas de solo lectura</small></div></div>
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Cerrar asistente">
              <Icon name="close" />
            </button>
          </header>
          <div className="chat-log" aria-live="polite">
            {messages.length === 0 ? (
              <p className="muted">Consulta información disponible para tu cuenta. Solo lectura.</p>
            ) : (
              messages.map((message, index) => (
                <p key={`${message.role}-${index}`} className={`chat-message ${message.role}`}>
                  {message.text}
                </p>
              ))
            )}
          </div>
          <form className="chat-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="chat-input">
              Mensaje para el asistente
            </label>
            <input
              id="chat-input"
              ref={inputRef}
              value={text}
              maxLength={2000}
              onChange={(event) => setText(event.target.value)}
              placeholder="Escribe tu consulta"
            />
            <button className="chat-send" type="submit" disabled={busy} aria-label="Enviar">
              <Icon name="send" />
            </button>
          </form>
        </section>
      ) : null}
      {!open ? <button
        type="button"
        className="chat-fab"
        aria-label="Abrir asistente"
        onClick={() => setOpen(true)}
      >
        <Icon name="chat" />
      </button> : null}
    </div>
  );
}
