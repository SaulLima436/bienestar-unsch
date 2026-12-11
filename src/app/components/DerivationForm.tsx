import { useEffect, useState } from "react";
import type { AreaSummary } from "../../shared/types";
import { api } from "../api/client";
import { errorMessage } from "../format";
import { ErrorNotice } from "./ErrorNotice";
import { FormField } from "./FormField";

export function DerivationForm({
  requestId,
  onDerived,
}: {
  requestId: string;
  onDerived: () => void;
}) {
  const [areas, setAreas] = useState<AreaSummary[]>([]);
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .derivationAreas()
      .then((response) => {
        if (active) setAreas(response.items);
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!destination) {
      setError("Selecciona un área de destino.");
      return;
    }
    setBusy(true);
    try {
      await api.derive(requestId, destination);
      onDerived();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (areas.length === 0) return null;

  return (
    <form className="card form action-card" onSubmit={submit} aria-label="Derivar solicitud">
      <h2>Derivar solicitud</h2>
      <p className="muted small">La cita vigente se cancela al derivar.</p>
      {error ? <ErrorNotice message={error} /> : null}
      <FormField label="Área destino" htmlFor="derivation-destination">
        <select
          id="derivation-destination"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
        >
          <option value="">Selecciona un área</option>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
        </select>
      </FormField>
      <button className="button secondary" type="submit" disabled={busy}>
        {busy ? "Derivando…" : "Confirmar derivación"}
      </button>
    </form>
  );
}
