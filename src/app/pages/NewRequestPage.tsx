import { useEffect, useState } from "react";
import type { RequestDetail, ServiceSummary } from "../../shared/types";
import { api } from "../api/client";
import { ErrorNotice } from "../components/ErrorNotice";
import { FormField } from "../components/FormField";
import { errorMessage } from "../format";
import { useRouter } from "../router";
import { codePointLength } from "../../shared/validation";

export function NewRequestPage() {
  const { search, navigate } = useRouter();
  const initialService = new URLSearchParams(search).get("serviceId") ?? "";
  const [services, setServices] = useState<ServiceSummary[]>([]);
  const [serviceId, setServiceId] = useState(initialService);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<RequestDetail | null>(null);

  useEffect(() => {
    api
      .services()
      .then((response) => setServices(response.items))
      .catch((caught) => setError(errorMessage(caught)));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!serviceId) {
      setError("Selecciona un servicio.");
      return;
    }
    if (!reason.trim()) {
      setError("El motivo es obligatorio.");
      return;
    }
    if (codePointLength(reason.trim()) > 500) {
      setError("El motivo no puede superar los 500 caracteres.");
      return;
    }
    setBusy(true);
    try {
      const request = await api.createRequest(serviceId, reason);
      setCreated(request);
      navigate(`/estudiante/solicitudes/${request.id}`);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <section className="card">
        <h2>Solicitud registrada</h2>
        <p>
          Identificador <strong>{created.id}</strong>, estado <strong>{created.status}</strong> y área{" "}
          <strong>{created.areaName}</strong>.
        </p>
      </section>
    );
  }

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="eyebrow">Formulario común</p>
          <h2>Nueva solicitud</h2>
          <p className="muted">Solo servicio y motivo breve ficticio son obligatorios.</p>
        </div>
      </header>
      {error ? <ErrorNotice message={error} /> : null}
      <form className="card form narrow-form" onSubmit={submit}>
        <FormField label="Servicio" htmlFor="request-service">
          <select
            id="request-service"
            required
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
          >
            <option value="">Selecciona un servicio</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Motivo breve"
          htmlFor="request-reason"
          hint="Entre 1 y 500 caracteres. No incluyas datos personales reales."
          error={error?.includes("motivo") ? error : undefined}
        >
          <textarea
            id="request-reason"
            rows={5}
            maxLength={2000}
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
        <div className="form-actions">
          <button className="button primary" type="submit" disabled={busy}>
            {busy ? "Enviando…" : "Enviar solicitud"}
          </button>
        </div>
      </form>
    </section>
  );
}
