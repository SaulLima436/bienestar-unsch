import { useEffect, useState } from "react";
import type { RequestDetail } from "../../shared/types";
import { api } from "../api/client";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime } from "../format";
import { useRouter } from "../router";

export function StudentRequestDetailPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .request(id)
      .then((response) => {
        if (active) setRequest(response);
      })
      .catch((caught) => {
        if (!active) return;
        setError(errorMessage(caught));
        if ((caught as { status?: number }).status === 404) setTimeout(() => navigate("/estudiante/solicitudes"), 0);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="eyebrow">Detalle de solicitud</p>
          <h2>{request?.serviceName ?? "Solicitud"}</h2>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {request ? (
        <article className="card detail-card narrow-form">
          <span className={`badge status-${request.status.replaceAll(" ", "-")}`}>{request.status}</span>
          <dl className="info-list">
            <div>
              <dt>Identificador</dt>
              <dd>{request.id}</dd>
            </div>
            <div>
              <dt>Área actual</dt>
              <dd>{request.areaName}</dd>
            </div>
            <div>
              <dt>Motivo</dt>
              <dd>{request.reason}</dd>
            </div>
            <div>
              <dt>Creada</dt>
              <dd>{formatDateTime(request.createdAt)}</dd>
            </div>
            <div>
              <dt>Actualizada</dt>
              <dd>{formatDateTime(request.updatedAt)}</dd>
            </div>
            {request.attendedAt ? <div>
              <dt>Cierre administrativo</dt>
              <dd>{formatDateTime(request.attendedAt)}</dd>
            </div> : null}
          </dl>
          {request.attendedAt ? <p className="muted small">El cierre administrativo no acredita asistencia física.</p> : null}
        </article>
      ) : null}
    </section>
  );
}
