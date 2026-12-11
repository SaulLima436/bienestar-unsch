import type { UserSummary } from "../../shared/types";
import { roleLabel } from "../format";

export function AccountMenu({ user, onLogout }: { user: UserSummary; onLogout: () => void }) {
  return (
    <div className="account-menu">
      <span className="account-avatar" aria-hidden="true">{user.displayName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
      <div className="account-copy">
        <span className="account-name">{user.displayName}</span>
        <span className="account-role">{roleLabel(user.role)}</span>
      </div>
      <button type="button" className="button ghost logout-button" onClick={onLogout}>
        Cerrar sesión
      </button>
    </div>
  );
}
