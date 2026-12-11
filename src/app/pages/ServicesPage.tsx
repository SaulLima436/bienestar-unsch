import { useEffect, useState } from "react";
import type { ServiceSummary } from "../../shared/types";
import { api } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { ErrorNotice } from "../components/ErrorNotice";
import { Link } from "../router";
import { errorMessage } from "../format";
import { Icon, type IconName } from "../components/Icon";

const serviceIcons: Record<string, IconName> = {
  svc_comedor: "layers",
  svc_psicologia: "heart",
  svc_social: "users",
};

export function ServicesPage() {
  const [services, setServices] = useState<ServiceSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .services()
      .then((response) => {
        if (active) setServices(response.items);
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
          <p className="eyebrow">Catálogo estudiantil</p>
          <h2>Servicios de bienestar</h2>
          <p className="muted">Tres servicios de demostración con requisitos ficticios.</p>
        </div>
        <Link to="/estudiante/solicitudes/nueva" className="button primary">
          Nueva solicitud
        </Link>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <p>Cargando servicios…</p> : null}
      {!loading && services.length === 0 && !error ? (
        <EmptyState title="No hay servicios disponibles" />
      ) : null}
      <div className="card-grid services-grid">
        {services.map((service) => (
          <article key={service.id} className="card service-card">
            <span className="service-icon"><Icon name={serviceIcons[service.id] ?? "layers"} /></span>
            <span className="badge">{service.demoLabel}</span>
            <h3>{service.name}</h3>
            <p>{service.shortDescription}</p>
            <div className="service-requirements"><span>Requisitos</span><p>{service.requirements}</p></div>
            <Link to={`/estudiante/solicitudes/nueva?serviceId=${service.id}`} className="button secondary">
              Solicitar este servicio
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
