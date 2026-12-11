import { useEffect, useState } from "react";
import type { AppointmentSummary } from "../../shared/types";
import { api } from "../api/client";
import { DigitalPass } from "../components/DigitalPass";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage } from "../format";

export function StudentAppointmentsPage() {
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
          <p className="eyebrow">Atenciones programadas</p>
          <h2>Mis citas</h2>
          <p className="muted">Solo aparecen citas vigentes propias y su pase digital.</p>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <p>Cargando citas…</p> : null}
      {!loading && items.length === 0 && !error ? (
        <EmptyState title="No tienes citas vigentes" description="Cuando el área programe una cita aparecerá aquí." />
      ) : null}
      <div className="card-grid appointment-grid">
        {items.map((appointment) => (
          <DigitalPass key={appointment.id} appointment={appointment} />
        ))}
      </div>
    </section>
  );
}
