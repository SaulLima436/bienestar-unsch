import type { ReactNode } from "react";
import type { UserSummary } from "../../shared/types";
import { Link, useRouter } from "../router";
import { AccountMenu } from "./AccountMenu";
import { ChatWidget } from "./ChatWidget";
import { Icon, type IconName } from "./Icon";

interface NavItem {
  label: string;
  to: string;
  icon: IconName;
}

function navItems(user: UserSummary): NavItem[] {
  if (user.role === "student") {
    return [
      { label: "Inicio", to: "/estudiante", icon: "home" },
      { label: "Servicios", to: "/estudiante/servicios", icon: "layers" },
      { label: "Mis trámites", to: "/estudiante/solicitudes", icon: "file" },
      { label: "Mis citas", to: "/estudiante/citas", icon: "calendar" },
    ];
  }
  return [
    { label: "Resumen", to: "/profesional", icon: "home" },
    { label: "Mesa DBU", to: "/profesional/mesa", icon: "file" },
    { label: "Agenda", to: "/profesional/agenda", icon: "calendar" },
    { label: "Historial", to: "/profesional/historial", icon: "history" },
  ];
}

export function Layout({
  user,
  onLogout,
  children,
}: {
  user: UserSummary;
  onLogout: () => void;
  children: ReactNode;
}) {
  const { path } = useRouter();
  const items = navItems(user);
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <div className="brand">
          <span className="brand-name">UNSCH</span>
          <span className="brand-subtitle">Bienestar Universitario</span>
        </div>
        <nav className="nav" aria-label="Navegación principal">
          {items.map((item) => {
            const active = path === item.to || (item.to !== "/estudiante" && item.to !== "/profesional" && path.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link${active ? " active" : ""}`}
              >
                <Icon name={item.icon} className="nav-icon" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-note">Prototipo académico no oficial · datos ficticios</div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-brand">
            <img src="/brand/escudo-unsch-referencia.jpg" alt="Escudo de la UNSCH" className="topbar-crest" />
            <div className="topbar-title">
              <h1>Dirección de Bienestar Universitario</h1>
              <p>{user.role === "student" ? "Portal del estudiante" : "Panel profesional"}</p>
            </div>
          </div>
          <AccountMenu user={user} onLogout={onLogout} />
        </header>
        <main className="content">{children}</main>
      </div>
      <ChatWidget />
    </div>
  );
}
