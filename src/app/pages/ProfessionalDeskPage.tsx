import { useCallback, useEffect, useState } from "react";
import type { RequestDetail, RequestStatus } from "../../shared/types";
import { REQUEST_STATUSES } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime } from "../format";
import { Link } from "../router";

export function ProfessionalDeskPage() {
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
          <p className="eyebrow">Mesa DBU</p>
          <h2>Solicitudes de mi área</h2>
        </div>
      </header>
      <div className="toolbar desk-toolbar">
        <label htmlFor="professional-status-filter">Estado</label>
        <select
          id="professional-status-filter"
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
        <EmptyState title="Mesa DBU sin solicitudes" description="No hay registros autorizados para esta área." />
      ) : null}
      {items.length > 0 ? <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Servicio</th><th>Motivo</th><th>Registro</th><th>Estado</th><th><span className="sr-only">Acción</span></th></tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id}>
              <td data-label="Servicio"><strong>{item.serviceName}</strong><small>{item.id}</small></td>
              <td data-label="Motivo" className="table-reason">{item.reason}</td>
              <td data-label="Registro">{formatDateTime(item.createdAt)}</td>
              <td data-label="Estado"><span className={`badge status-${item.status.replaceAll(" ", "-")}`}>{item.status}</span></td>
              <td><Link to={`/profesional/solicitudes/${item.id}`} className="button secondary compact-button">Gestionar</Link></td>
            </tr>
          ))}</tbody>
        </table>
      </div> : null}
      {cursor ? (
        <button className="button secondary" type="button" onClick={() => void load(cursor)} disabled={loading}>
          Cargar más
        </button>
      ) : null}
    </section>
  );
}
