import { useEffect, useState } from "react";
import type { RequestDetail } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { errorMessage, formatDateTime } from "../format";
import { Link } from "../router";

export function ProfessionalHistoryPage() {
  const [items, setItems] = useState<RequestDetail[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .history()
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
          <p className="eyebrow">Historial del área</p>
          <h2>Atenciones finalizadas</h2>
          <p className="muted">Resultado administrativo: solo estado y fecha, sin asistencia física verificada.</p>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <p>Cargando historial…</p> : null}
      {!loading && items.length === 0 && !error ? (
        <EmptyState title="Sin atenciones finalizadas" />
      ) : null}
      <div className="stack">
        {items.map((item) => (
          <article key={item.id} className="card list-card">
            <div>
              <span className={`badge status-${item.status.replaceAll(" ", "-")}`}>{item.status}</span>
              <h3>{item.serviceName}</h3>
              <p className="muted">
                {item.id} · cierre {formatDateTime(item.attendedAt)}
              </p>
            </div>
            <Link to={`/profesional/solicitudes/${item.id}`} className="button secondary">
              Ver detalle
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
