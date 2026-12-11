import { useCallback, useEffect, useState } from "react";
import type { RequestDetail, RequestStatus } from "../../shared/types";
import { REQUEST_STATUSES } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime } from "../format";
import { Link } from "../router";

export function StudentRequestsPage() {
  const [items, setItems] = useState<RequestDetail[]>([]);
  const [status, setStatus] = useState<RequestStatus | "">("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (nextCursor?: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.requests({
          status: status || undefined,
          cursor: nextCursor,
        });
        setItems((current) => (nextCursor ? [...current, ...response.items] : response.items));
        setCursor(response.nextCursor);
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setLoading(false);
      }
    },
    [status],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="eyebrow">Seguimiento</p>
          <h2>Mis trámites</h2>
          <p className="muted">Solo se muestran solicitudes de la cuenta actual.</p>
        </div>
        <Link to="/estudiante/solicitudes/nueva" className="button primary">
          Nueva solicitud
        </Link>
      </header>
      <div className="toolbar">
        <label htmlFor="student-status-filter">Estado</label>
        <select
          id="student-status-filter"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as RequestStatus | "");
            setCursor(null);
          }}
        >
          <option value="">Todos</option>
          {REQUEST_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      {error ? <ErrorNotice message={error} /> : null}
      {!loading && items.length === 0 && !error ? (
        <EmptyState title="Aún no tienes solicitudes" description="Puedes crear una desde el catálogo de servicios." />
      ) : null}
      <div className="stack">
        {items.map((item) => (
          <article key={item.id} className="card list-card">
            <div>
              <span className={`badge status-${item.status.replaceAll(" ", "-")}`}>{item.status}</span>
              <h3>{item.serviceName}</h3>
              <p className="muted">
                {item.id} · {item.areaName} · {formatDateTime(item.createdAt)}
              </p>
            </div>
            <Link to={`/estudiante/solicitudes/${item.id}`} className="button secondary">
              Ver detalle
            </Link>
          </article>
        ))}
      </div>
      {cursor ? (
        <button className="button secondary" type="button" onClick={() => void load(cursor)} disabled={loading}>
          Cargar más
        </button>
      ) : null}
    </section>
  );
}
