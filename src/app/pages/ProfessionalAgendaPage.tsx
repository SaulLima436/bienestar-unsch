import { useEffect, useState } from "react";
import type { AppointmentSummary } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime } from "../format";

export function ProfessionalAgendaPage() {
  const [items, setItems] = useState<AppointmentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .appointments()
      .then((response) => {
        if (active) setItems(response.items);
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="eyebrow">Agenda</p>
          <h2>Citas vigentes</h2>
          <p className="muted">Solo citas activas del profesional actual.</p>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <p>Cargando agenda…</p> : null}
      {!loading && items.length === 0 && !error ? <EmptyState title="Agenda sin citas vigentes" /> : null}
      <div className="stack">
        {items.map((appointment) => (
          <article key={appointment.id} className="card list-card">
            <div>
              <span className="badge">{appointment.serviceName}</span>
              <h3>{formatDateTime(appointment.startsAt)}</h3>
              <p className="muted">{appointment.place}</p>
            </div>
            <span className="muted">Solicitud {appointment.requestId}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
