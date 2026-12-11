import type { AppointmentSummary } from "../../shared/types";
import { formatDateTime } from "../format";

export function DigitalPass({ appointment }: { appointment: AppointmentSummary }) {
  return (
    <article className="digital-pass" aria-label={`Pase de ${appointment.serviceName}`}>
      <p className="eyebrow">Pase digital · Demostración</p>
      <h2>{appointment.serviceName}</h2>
      <dl className="info-list">
        <div>
          <dt>Fecha y hora</dt>
          <dd>{formatDateTime(appointment.startsAt)}</dd>
        </div>
        <div>
          <dt>Lugar</dt>
          <dd>{appointment.place}</dd>
        </div>
        <div>
          <dt>Cita</dt>
          <dd>{appointment.id}</dd>
        </div>
      </dl>
      <p className="muted small">Presenta este pase en la demostración local.</p>
    </article>
  );
}
