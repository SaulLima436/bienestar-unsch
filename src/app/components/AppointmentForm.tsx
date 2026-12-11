import { useState } from "react";
import { api } from "../api/client";
import { errorMessage } from "../format";
import { ErrorNotice } from "./ErrorNotice";
import { FormField } from "./FormField";
import { codePointLength } from "../../shared/validation";

export function AppointmentForm({
  requestId,
  onCreated,
}: {
  requestId: string;
  onCreated: () => void;
}) {
  const [startsAt, setStartsAt] = useState("");
  const [place, setPlace] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!startsAt) {
      setError("Selecciona la fecha y hora de la cita.");
      return;
    }
    if (!place.trim()) {
      setError("El lugar de atención es obligatorio.");
      return;
    }
    if (codePointLength(place.trim()) > 200) {
      setError("El lugar no puede superar los 200 caracteres.");
      return;
    }
    setBusy(true);
    try {
      const iso = new Date(startsAt).toISOString();
      await api.createAppointment(requestId, iso, place);
      setStartsAt("");
      setPlace("");
      onCreated();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form action-card" onSubmit={submit} aria-label="Programar cita">
      <h2>Programar cita</h2>
      <p className="muted small">Duración: 30 minutos · Fecha futura</p>
      {error ? <ErrorNotice message={error} /> : null}
      <FormField label="Fecha y hora" htmlFor="appointment-start">
        <input
          id="appointment-start"
          type="datetime-local"
          required
          value={startsAt}
          onChange={(event) => setStartsAt(event.target.value)}
        />
      </FormField>
      <FormField label="Lugar" htmlFor="appointment-place" hint="Entre 1 y 200 caracteres.">
        <input
          id="appointment-place"
          type="text"
          maxLength={400}
          required
          value={place}
          onChange={(event) => setPlace(event.target.value)}
        />
      </FormField>
      <button className="button primary" type="submit" disabled={busy}>
        {busy ? "Guardando…" : "Confirmar cita"}
      </button>
    </form>
  );
}
