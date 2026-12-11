import { useEffect, useState } from "react";
import type { ProfessionalDashboard } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { StatusCard } from "../components/StatusCard";
import { errorMessage, formatDateTime } from "../format";
import { Link } from "../router";

export function ProfessionalHomePage() {
  const [dashboard, setDashboard] = useState<ProfessionalDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .dashboard()
      .then((response) => {
        if (active && response.role === "professional") setDashboard(response);
      })
      .catch((caught) => {
        if (active) setError(errorMessage(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="eyebrow">Panel profesional</p>
          <h2>{dashboard ? `Área de ${dashboard.area.name}` : "Mi área"}</h2>
          <p className="muted">Solicitudes y citas de tu área.</p>
        </div>
        <Link to="/profesional/mesa" className="button primary">
          Abrir Mesa DBU
        </Link>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      <div className="card-grid three">
        <StatusCard label="Pendientes" value={dashboard?.pendingCount ?? 0} hint="Solicitadas, en revisión y en atención" />
        <StatusCard label="Citas de hoy" value={dashboard?.todayAppointmentCount ?? 0} hint="Agenda vigente en Lima" />
        <StatusCard label="Atendidas" value={dashboard?.attendedCount ?? 0} hint="Historial del área" />
      </div>
      <div className="split dashboard-split">
        <article className="card">
          <h3>Citas de hoy</h3>
          {dashboard && dashboard.todayAppointments.length > 0 ? (
            <ul className="dashboard-list">
              {dashboard.todayAppointments.map((appointment) => (
                <li key={appointment.id}>
                  <strong>{appointment.serviceName}</strong>
                  <span>{formatDateTime(appointment.startsAt)}</span>
                  <span className="muted">{appointment.place}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Sin citas para hoy" />
          )}
        </article>
        <article className="card">
          <h3>Solicitudes recientes</h3>
          {dashboard && dashboard.recentRequests.length > 0 ? (
            <ul className="dashboard-list">
              {dashboard.recentRequests.map((request) => (
                <li key={request.id}>
                  <Link to={`/profesional/solicitudes/${request.id}`}>
                    <strong>{request.serviceName}</strong>
                  </Link>
                  <span className={`badge status-${request.status.replaceAll(" ", "-")}`}>{request.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Sin solicitudes recientes" />
          )}
        </article>
      </div>
    </section>
  );
}
