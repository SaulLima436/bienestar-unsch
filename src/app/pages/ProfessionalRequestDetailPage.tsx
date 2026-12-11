import { useCallback, useEffect, useState } from "react";
import type { RequestDetail } from "../../shared/types";
import { REQUEST_STATUSES } from "../../shared/types";
import { api } from "../api/client";
import { AppointmentForm } from "../components/AppointmentForm";
import { DerivationForm } from "../components/DerivationForm";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime, nextStatus } from "../format";
import { Link, useRouter } from "../router";

export function ProfessionalRequestDetailPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRequest(await api.request(id));
    } catch (caught) {
      setError(errorMessage(caught));
      if ((caught as { status?: number }).status === 404) setTimeout(() => navigate("/profesional/mesa"), 0);
    }
  }, [id, navigate]);

  useEffect(() => {
    void load();
  }, [load]);

  async function advance() {
    if (!request) return;
    const to = nextStatus(request.status);
    if (!to) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.updateStatus(request.id, to);
      setRequest(updated);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const to = request ? nextStatus(request.status) : null;
  const canSchedule = request?.status === "En revisión" || request?.status === "En atención";

  return (
    <section>
      <Link to="/profesional/mesa" className="back-link">‹ Volver a Mesa DBU</Link>
      <header className="page-header">
        <div>
          <p className="eyebrow">Gestión de solicitud</p>
          <h2>Detalle de solicitud</h2>
        </div>
        {request ? <span className={`badge status-${request.status.replaceAll(" ", "-")}`}>{request.status}</span> : null}
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {request ? (
        <div className="request-detail-grid">
          <article className="card request-info-card">
            <h3>Información de la solicitud</h3>
            <dl className="info-list info-two-col">
              <div><dt>Servicio</dt><dd>{request.serviceName}</dd></div>
              <div><dt>Área responsable</dt><dd>{request.areaName}</dd></div>
              <div><dt>Fecha de registro</dt><dd>{formatDateTime(request.createdAt)}</dd></div>
              <div className="info-full"><dt>Motivo de solicitud</dt><dd className="reason-box">{request.reason}</dd></div>
              {request.attendedAt ? <div className="info-full"><dt>Cierre administrativo</dt><dd>{formatDateTime(request.attendedAt)}</dd></div> : null}
            </dl>
            <details className="technical-details"><summary>Identificador del trámite</summary><code>{request.id}</code></details>
          </article>
          <article className="card progress-card">
            <h3>Estado del trámite</h3>
            <ol className="progress-list">
              {REQUEST_STATUSES.map((status, index) => {
                const currentIndex = REQUEST_STATUSES.indexOf(request.status);
                return <li key={status} className={index === currentIndex ? "current" : index < currentIndex ? "complete" : "upcoming"} aria-current={index === currentIndex ? "step" : undefined}>{status}</li>;
              })}
            </ol>
            {to ? (
              <button className="button primary" type="button" onClick={() => void advance()} disabled={busy}>
                {busy ? "Actualizando…" : `Pasar a ${to}`}
              </button>
            ) : <p className="muted small">Atención finalizada. El cierre administrativo no acredita asistencia física.</p>}
          </article>
          {canSchedule ? <AppointmentForm requestId={request.id} onCreated={() => void load()} /> : null}
          {request.status !== "Atendida" ? <DerivationForm requestId={request.id} onDerived={() => navigate("/profesional/mesa")} /> : null}
        </div>
      ) : null}
    </section>
  );
}
