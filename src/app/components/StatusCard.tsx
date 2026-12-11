import type { ReactNode } from "react";

export function StatusCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="status-card">
      <span className="status-label">{label}</span>
      <strong className="status-value">{value}</strong>
      {hint ? <span className="status-hint">{hint}</span> : null}
    </div>
  );
}
