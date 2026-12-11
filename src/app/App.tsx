import { useEffect, useState } from "react";
import type { UserSummary } from "../shared/types";
import { api, SESSION_FORBIDDEN_EVENT } from "./api/client";
import { Layout } from "./components/Layout";
import { EmptyState } from "./components/EmptyState";
import { LoginPage } from "./pages/LoginPage";
import { ServicesPage } from "./pages/ServicesPage";
import { NewRequestPage } from "./pages/NewRequestPage";
import { StudentHomePage } from "./pages/StudentHomePage";
import { StudentRequestsPage } from "./pages/StudentRequestsPage";
import { StudentRequestDetailPage } from "./pages/StudentRequestDetailPage";
import { StudentAppointmentsPage } from "./pages/StudentAppointmentsPage";
import { ProfessionalHomePage } from "./pages/ProfessionalHomePage";
import { ProfessionalDeskPage } from "./pages/ProfessionalDeskPage";
import { ProfessionalRequestDetailPage } from "./pages/ProfessionalRequestDetailPage";
import { ProfessionalAgendaPage } from "./pages/ProfessionalAgendaPage";
import { ProfessionalHistoryPage } from "./pages/ProfessionalHistoryPage";
import { useRouter } from "./router";

function homeFor(user: UserSummary): string {
  return user.role === "student" ? "/estudiante" : "/profesional";
}

export function App() {
  const { path, navigate } = useRouter();
  const [user, setUser] = useState<UserSummary | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((response) => {
        if (active) setUser(response.user);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshSession = () => {
      api
        .me()
        .then((response) => {
          if (active) setUser(response.user);
        })
        .catch(() => {
          if (active) setUser(null);
        });
    };
    window.addEventListener(SESSION_FORBIDDEN_EVENT, refreshSession);
    return () => {
      active = false;
      window.removeEventListener(SESSION_FORBIDDEN_EVENT, refreshSession);
    };
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (!user && path !== "/login") {
      navigate("/login", { replace: true });
      return;
    }
    if (user && (path === "/" || path === "/login")) {
      navigate(homeFor(user), { replace: true });
      return;
    }
    if (user?.role === "student" && path.startsWith("/profesional")) {
      navigate("/estudiante", { replace: true });
    }
    if (user?.role === "professional" && path.startsWith("/estudiante")) {
      navigate("/profesional", { replace: true });
    }
  }, [user, path, navigate]);

  async function logout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      navigate("/login", { replace: true });
    }
  }

  if (user === undefined) {
    return (
      <main className="splash" role="status">
        Cargando la demostración…
      </main>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onSuccess={(nextUser) => {
          setUser(nextUser);
          navigate(homeFor(nextUser), { replace: true });
        }}
      />
    );
  }

  return (
    <Layout user={user} onLogout={() => void logout()}>
      {renderRoute(path, user)}
    </Layout>
  );
}

function renderRoute(path: string, user: UserSummary) {
  if (user.role === "student") {
    if (path === "/estudiante") return <StudentHomePage />;
    if (path === "/estudiante/servicios") return <ServicesPage />;
    if (path === "/estudiante/solicitudes/nueva") return <NewRequestPage />;
    if (path === "/estudiante/solicitudes") return <StudentRequestsPage />;
    const detailMatch = /^\/estudiante\/solicitudes\/([^/]+)$/.exec(path);
    if (detailMatch) return <StudentRequestDetailPage id={detailMatch[1]} />;
    if (path === "/estudiante/citas") return <StudentAppointmentsPage />;
  } else {
    if (path === "/profesional") return <ProfessionalHomePage />;
    if (path === "/profesional/mesa") return <ProfessionalDeskPage />;
    const detailMatch = /^\/profesional\/solicitudes\/([^/]+)$/.exec(path);
    if (detailMatch) return <ProfessionalRequestDetailPage id={detailMatch[1]} />;
    if (path === "/profesional/agenda") return <ProfessionalAgendaPage />;
    if (path === "/profesional/historial") return <ProfessionalHistoryPage />;
  }
  return <EmptyState title="Página no encontrada" description="Usa la navegación para volver a tu portal." />;
}
