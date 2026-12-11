import { useEffect, useState } from "react";
import type { StudentDashboard } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { StatusCard } from "../components/StatusCard";
import { errorMessage, formatDateTime } from "../format";
import { Link } from "../router";

export function StudentHomePage() {
  const [dashboard, setDashboard] = useState<StudentDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .dashboard()
      .then((response) => {
        if (active && response.role === "student") setDashboard(response);
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = dashboard?.requestCounts;
  return (
    <section>
      <div className="hero">
        <p className="eyebrow">Portal del estudiante</p>
        <h2>Tu bienestar, en un solo lugar</h2>
        <p>Consulta tus trámites y citas, o inicia una nueva solicitud.</p>
        <div className="hero-actions">
          <Link to="/estudiante/solicitudes/nueva" className="button primary">Iniciar nueva solicitud <span aria-hidden="true">→</span></Link>
          <Link to="/estudiante/citas" className="button secondary">Ver mis citas y pases</Link>
        </div>
      </div>
      <header className="page-header">
        <div>
          <h2>Mi resumen</h2>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      <div className="card-grid four">
        <StatusCard label="Solicitadas" value={counts?.requested ?? 0} />
        <StatusCard label="En revisión" value={counts?.inReview ?? 0} />
        <StatusCard label="En atención" value={counts?.inProgress ?? 0} />
        <StatusCard label="Atendidas" value={counts?.attended ?? 0} />
      </div>
      <div className="split dashboard-split">
        <article className="card">
          <h3>Próxima cita</h3>
          {dashboard?.nextAppointment ? (
            <>
              <p className="big-text">{dashboard.nextAppointment.serviceName}</p>
              <p>{formatDateTime(dashboard.nextAppointment.startsAt)}</p>
              <p className="muted">{dashboard.nextAppointment.place}</p>
              <Link to="/estudiante/citas" className="button secondary">
                Ver mis citas
              </Link>
            </>
          ) : (
            <EmptyState title="Sin próximas citas" description="Cuando se programe una cita aparecerá aquí." />
          )}
        </article>
        <article className="card">
          <h3>Accesos rápidos</h3>
          <ul className="link-list">
            <li>
              <Link to="/estudiante/servicios">Consultar los tres servicios</Link>
            </li>
            <li>
              <Link to="/estudiante/solicitudes">Revisar mis trámites</Link>
            </li>
            <li>
              <Link to="/estudiante/citas">Consultar mis citas y pases</Link>
            </li>
          </ul>
          <p className="muted small">Todos los datos son ficticios de demostración.</p>
        </article>
      </div>
    </section>
  );
}
