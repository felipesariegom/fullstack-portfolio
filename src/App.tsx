import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  FolderKanban,
  Github,
  Leaf,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  Workflow,
  X,
} from "lucide-react";
import type { Commitment, Endpoint, Event, Project, User } from "./types";
import {
  advanceEvent,
  demoCommitments,
  demoEndpoints,
  demoEvents,
  demoProjects,
  isOverdue,
  relativeDate,
} from "./demo";
import { api, list } from "./api";
import Portfolio from "./Portfolio";
import { createPortal } from "react-dom";
import DashboardSkeleton from "./DashboardSkeleton";
import { DashboardOverview } from "./DashboardOverview";
import {
  nextScenarioCommitment,
  nextScenarioEvent,
  SCENARIO_COMMITMENT_ID,
  SCENARIO_EVENT_ID,
  type ScenarioKind,
} from "./scenarios";
const MetricsDashboard = lazy(() => import("./MetricsDashboard"));

const github = "https://github.com/felipesariegom";
const statusLabels: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En curso",
  completed: "Completado",
  retrying: "Reintentando",
  delivered: "Procesado",
  failed: "Fallido",
};
const formatDate = (s: string) =>
  new Date(s.length === 10 ? s + "T12:00:00" : s).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
  });
type Page = "portfolio" | "ekotrack" | "webhooklab" | "metrics";
function currentPage(): Page {
  const page = location.hash.slice(1);
  return page === "ekotrack" || page === "webhooklab" || page === "metrics"
    ? page
    : "portfolio";
}
function Badge({ status }: { status: string }) {
  return (
    <span className={"badge " + status}>{statusLabels[status] || status}</span>
  );
}
function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ) || [],
      );
      const first = items[0],
        last = items[items.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", keyboard);
      previous?.focus();
    };
  }, []);
  return createPortal(
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="modal-panel"
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Cerrar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <Search size={28} />
      <p>{text}</p>
    </div>
  );
}
function Metric({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className={"metric " + (accent ? "metric-accent" : "")}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
export default function App() {
  const [page, setPage] = useState<Page>(currentPage);
  const [live, setLive] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState(demoProjects);
  const [commitments, setCommitments] = useState(demoCommitments);
  const [endpoints, setEndpoints] = useState(demoEndpoints);
  const [events, setEvents] = useState(demoEvents);
  const [members, setMembers] = useState([
    { id: 1, name: "Felipe" },
    { id: 2, name: "María Torres" },
  ]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [modal, setModal] = useState<
    "login" | "project" | "commitment" | "endpoint" | "simulate" | null
  >(null);
  const [selectedCommitment, setSelectedCommitment] = useState<number | null>(
    null,
  );
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null);
  const [secret, setSecret] = useState<{ id: string; secret: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (page === "portfolio") delete document.body.dataset.dashboard;
    else document.body.dataset.dashboard = page;
  }, [page]);
  useEffect(() => {
    const change = () => {
      setPage(currentPage());
      setSearch("");
      setFilter("all");
      setProjectFilter("all");
      setMenu(false);
      setSelectedCommitment(null);
      setSelectedEvent(null);
      if (
        ["ekotrack", "webhooklab", "portfolio", "metrics"].includes(
          location.hash.slice(1),
        )
      )
        window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  async function refresh() {
    setLoading(true);
    try {
      const [p, c, en, ev, m] = await Promise.all([
        list<Project>("ekotrack/projects/"),
        list<Commitment>("ekotrack/commitments/"),
        list<Endpoint>("webhooklab/endpoints/"),
        list<Event>("webhooklab/events/"),
        api<{ id: number; name: string }[]>("ekotrack/members/"),
      ]);
      setProjects(p);
      setCommitments(c);
      setEndpoints(en);
      setEvents(ev);
      setMembers(m);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (!live || (page !== "webhooklab" && page !== "metrics")) return;
    const timer = setInterval(() => {
      list<Event>("webhooklab/events/")
        .then(setEvents)
        .catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [live, page]);
  async function run(fn: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (name: string) => String(form.get(name) || "").trim();
    await run(async () => {
      if (modal === "login") {
        const u = await api<User>("auth/login/", {
          method: "POST",
          body: JSON.stringify({
            username: value("username"),
            password: String(form.get("password") || ""),
          }),
        });
        await refresh();
        setUser(u);
        setLive(true);
      }
      if (modal === "project") {
        const p = {
          name: value("name"),
          location: value("location"),
          description: value("description"),
        };
        if (live) {
          await api("ekotrack/projects/", {
            method: "POST",
            body: JSON.stringify(p),
          });
          await refresh();
        } else
          setProjects((prev) => [...prev, { ...p, id: Date.now(), owner: 1 }]);
        setNotice("Proyecto creado.");
      }
      if (modal === "commitment") {
        const c = {
          title: value("title"),
          description: value("description"),
          project: Number(value("project")),
          assignee: Number(value("assignee")),
          due_date: value("due_date"),
          priority: value("priority") as Commitment["priority"],
        };
        if (live) {
          await api("ekotrack/commitments/", {
            method: "POST",
            body: JSON.stringify(c),
          });
          await refresh();
        } else
          setCommitments((prev) => [
            ...prev,
            {
              ...c,
              id: Date.now(),
              project_name: projects.find((p) => p.id === c.project)!.name,
              assignee_name: members.find((m) => m.id === c.assignee)!.name,
              status: "pending",
              evidence: [],
              history: [
                {
                  id: Date.now(),
                  actor_name: "Felipe",
                  message: "Compromiso creado.",
                  created_at: new Date().toISOString(),
                },
              ],
            },
          ]);
        setNotice("Compromiso creado.");
      }
      if (modal === "endpoint") {
        if (live) {
          const endpoint = await api<Endpoint>("webhooklab/endpoints/", {
            method: "POST",
            body: JSON.stringify({ name: value("name") }),
          });
          setSecret({ id: endpoint.id, secret: endpoint.secret! });
          await refresh();
        } else
          setEndpoints((prev) => [
            ...prev,
            { id: crypto.randomUUID(), name: value("name") },
          ]);
        setNotice("Endpoint creado.");
      }
      if (modal === "simulate") {
        const id = value("endpoint");
        const failures = Number(value("failures"));
        if (live) {
          await api("webhooklab/endpoints/" + id + "/simulate/", {
            method: "POST",
            body: JSON.stringify({ simulate_failures: failures }),
          });
          await refresh();
          setNotice(
            "Evento recibido. El worker lo procesará en el siguiente ciclo.",
          );
        } else {
          const now = new Date().toISOString();
          const idNumber = Date.now();
          const ev: Event = {
            id: idNumber,
            endpoint: id,
            endpoint_name: endpoints.find((en) => en.id === id)!.name,
            external_id: "evt_" + crypto.randomUUID().slice(0, 8),
            event_type: "shipment.updated",
            payload: {
              type: "shipment.updated",
              simulate_failures: failures,
              data: { reference: "DEMO-2048" },
            },
            status: "pending",
            attempt_count: 0,
            next_attempt_at: now,
            received_at: now,
            attempts: [],
          };
          setEvents((prev) => [advanceEvent(ev), ...prev]);
          setSelectedEvent(idNumber);
          setNotice("Evento simulado. Revisa el resultado y sus intentos.");
        }
      }
      setModal(null);
    });
  }
  async function updateStatus(c: Commitment, status: Commitment["status"]) {
    await run(async () => {
      if (live) {
        await api("ekotrack/commitments/" + c.id + "/", {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
        await refresh();
      } else
        setCommitments((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? {
                  ...item,
                  status,
                  history: [
                    {
                      id: Date.now(),
                      actor_name: "Felipe",
                      message:
                        "Estado actualizado a " + statusLabels[status] + ".",
                      created_at: new Date().toISOString(),
                    },
                    ...item.history,
                  ],
                }
              : item,
          ),
        );
      setNotice("Estado actualizado.");
    });
  }
  async function upload(c: Commitment, file: File) {
    await run(async () => {
      if (file.size > 5 * 1024 * 1024)
        throw new Error("El archivo debe pesar menos de 5 MB.");
      if (!/\.(pdf|png|jpe?g|txt|csv)$/i.test(file.name))
        throw new Error("Formato no permitido.");
      if (live) {
        const data = new FormData();
        data.append("file", file);
        await api("ekotrack/commitments/" + c.id + "/upload/", {
          method: "POST",
          body: data,
        });
        await refresh();
      } else {
        const url = URL.createObjectURL(file);
        setCommitments((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? {
                  ...item,
                  evidence: [
                    ...item.evidence,
                    {
                      id: Date.now(),
                      filename: file.name,
                      download_url: url,
                      created_at: new Date().toISOString(),
                    },
                  ],
                  history: [
                    {
                      id: Date.now(),
                      actor_name: "Felipe",
                      message: "Evidencia adjunta: " + file.name,
                      created_at: new Date().toISOString(),
                    },
                    ...item.history,
                  ],
                }
              : item,
          ),
        );
      }
      setNotice(
        live
          ? "Evidencia guardada."
          : "Evidencia disponible durante esta sesión de demo.",
      );
    });
  }
  async function retry(ev: Event) {
    await run(async () => {
      if (live) {
        await api("webhooklab/events/" + ev.id + "/retry/", { method: "POST" });
        await refresh();
        setNotice("Reintento programado.");
      } else
        setEvents((prev) =>
          prev.map((e) => (e.id === ev.id ? advanceEvent(e) : e)),
        );
    });
  }
  function scenarioAction(kind: ScenarioKind, action: "next" | "reset") {
    if (live) return;
    if (kind === "commitment") {
      if (action === "reset")
        setCommitments((items) =>
          items.filter((item) => item.id !== SCENARIO_COMMITMENT_ID),
        );
      else if (projects[0])
        setCommitments((items) => {
          const next = nextScenarioCommitment(
            items.find((item) => item.id === SCENARIO_COMMITMENT_ID),
            projects[0],
          );
          return [
            next,
            ...items.filter((item) => item.id !== SCENARIO_COMMITMENT_ID),
          ];
        });
    } else {
      if (action === "reset")
        setEvents((items) =>
          items.filter((item) => item.id !== SCENARIO_EVENT_ID),
        );
      else if (endpoints[0])
        setEvents((items) => {
          const next = nextScenarioEvent(
            items.find((item) => item.id === SCENARIO_EVENT_ID),
            endpoints[0],
          );
          return [
            next,
            ...items.filter((item) => item.id !== SCENARIO_EVENT_ID),
          ];
        });
    }
  }
  async function logout() {
    await run(async () => {
      await api("auth/logout/", { method: "POST" });
      setLive(false);
      setUser(null);
      setProjects(demoProjects);
      setCommitments(demoCommitments);
      setEndpoints(demoEndpoints);
      setEvents(demoEvents);
      setMembers([
        { id: 1, name: "Felipe" },
        { id: 2, name: "María Torres" },
      ]);
      setNotice("Sesión cerrada.");
    });
  }
  if (page === "portfolio") return <Portfolio />;
  const c = commitments.find((item) => item.id === selectedCommitment);
  const ev = events.find((item) => item.id === selectedEvent);
  const filtered = commitments.filter(
    (item) =>
      (filter === "all" ||
        (filter === "overdue" ? isOverdue(item) : item.status === filter)) &&
      (projectFilter === "all" || String(item.project) === projectFilter) &&
      (item.title + " " + item.project_name)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const filteredEvents = events.filter(
    (item) =>
      (filter === "all" || item.status === filter) &&
      (item.event_type + " " + item.external_id + " " + item.endpoint_name)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const completed = commitments.filter(
    (item) => item.status === "completed",
  ).length;
  const overdue = commitments.filter(isOverdue).length;
  const pageName =
    page === "metrics"
      ? "Métricas"
      : page === "ekotrack"
        ? "EkoTrack"
        : "WebhookLab";
  const showFilter = (value: string) => {
    setFilter(value);
    setProjectFilter("all");
    setSearch("");
    document.getElementById("records")?.focus({ preventScroll: true });
    document.getElementById("records")?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <div
      className={"app-shell " + (page === "webhooklab" ? "webhook-theme" : "")}
    >
      <a
        className="skip-link"
        href="#records"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("records")?.focus();
        }}
      >
        {page === "metrics" ? "Saltar a las métricas" : "Saltar al registro"}
      </a>
      {menu && (
        <button
          className="menu-scrim"
          aria-label="Cerrar menú"
          onClick={() => setMenu(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        aria-label="Navegación de proyectos"
        className={"sidebar " + (menu ? "open" : "")}
      >
        <a href="#portfolio" className="side-brand">
          <span className="brand-square">
            {page === "metrics" ? (
              <BarChart3 size={23} />
            ) : page === "ekotrack" ? (
              <Leaf size={23} />
            ) : (
              <Workflow size={23} />
            )}
          </span>
          {pageName}
        </a>
        <p className="nav-label">Tu espacio de trabajo</p>
        <a
          aria-current={page === "metrics" ? "page" : undefined}
          className={page === "metrics" ? "active" : ""}
          href="#metrics"
        >
          <BarChart3 size={19} />
          Métricas
        </a>
        <a
          aria-current={page === "ekotrack" ? "page" : undefined}
          className={page === "ekotrack" ? "active" : ""}
          href="#ekotrack"
        >
          <FolderKanban size={19} />
          Compromisos
        </a>
        <a
          aria-current={page === "webhooklab" ? "page" : undefined}
          className={page === "webhooklab" ? "active" : ""}
          href="#webhooklab"
        >
          <Activity size={19} />
          Eventos e integraciones
        </a>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Code2 size={20} />
            <strong>Software que puedes explorar</strong>
            <p>Dos proyectos. Un recorrido completo del frontend a la API.</p>
            <a href="#portfolio">
              Ver portafolio <ExternalLink size={14} />
            </a>
          </div>
          <a href={github} target="_blank" rel="noreferrer">
            <Github size={18} />
            felipesariegom
          </a>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-header">
          <div>
            <button
              className="mobile-menu icon-button"
              onClick={() => setMenu(!menu)}
              aria-label={menu ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menu}
              aria-controls="workspace-navigation"
            >
              <Menu />
            </button>
            <span>Portafolio</span>
            <ChevronRight size={15} />
            <strong>{pageName}</strong>
          </div>
          <div className="header-account">
            <span className={"mode " + (live ? "live" : "")}>
              {live ? "API conectada" : "Demo interactiva"}
            </span>
            <span className="avatar">
              {live ? user?.name.slice(0, 1) : "FS"}
            </span>
            {live ? (
              <button
                className="icon-button"
                aria-label="Cerrar sesión"
                onClick={logout}
              >
                <LogOut size={18} />
              </button>
            ) : (
              <button className="text-button" onClick={() => setModal("login")}>
                Conectar API
              </button>
            )}
          </div>
        </header>
        <main className="workspace">
          <div className="demo-banner">
            <span>
              <span className="banner-dot" />
              {live
                ? "Sesión autenticada. Los cambios se guardan en el backend."
                : "Datos ficticios · Los cambios de la demo duran hasta recargar la página."}
            </span>
            {live && (
              <button
                disabled={busy || loading}
                onClick={() => run(refresh)}
                className="text-button"
              >
                <RefreshCw size={16} className={loading ? "is-spinning" : ""} />
                {loading ? "Actualizando…" : "Actualizar"}
              </button>
            )}
          </div>
          <div className="page-title">
            <div>
              <p className="eyebrow">
                {page === "metrics"
                  ? "Visión general"
                  : page === "ekotrack"
                    ? "Gestión ambiental"
                    : "Observabilidad de integraciones"}
              </p>
              <h1>
                {page === "metrics"
                  ? "El pulso de tus proyectos."
                  : page === "ekotrack"
                    ? "Cada compromiso cuenta."
                    : "Cada evento tiene una historia."}
              </h1>
              <p>
                {page === "metrics"
                  ? "Conecta los números con el trabajo que hay detrás."
                  : page === "ekotrack"
                    ? "Organiza tus proyectos y mantén el cumplimiento a la vista."
                    : "Inspecciona eventos, identifica fallos y sigue cada intento."}
              </p>
            </div>
            {page !== "metrics" && (
              <button
                className="button primary"
                onClick={() =>
                  setModal(page === "ekotrack" ? "commitment" : "simulate")
                }
                disabled={
                  page === "ekotrack"
                    ? !projects.some((p) => !live || p.owner === user?.id)
                    : !endpoints.length
                }
              >
                <Plus size={18} />
                {page === "ekotrack" ? "Nuevo compromiso" : "Simular evento"}
              </button>
            )}
          </div>
          {error && (
            <div role="alert" className="error">
              {error}
              <button
                className="icon-button"
                onClick={() => setError("")}
                aria-label="Cerrar error"
              >
                <X size={16} />
              </button>
            </div>
          )}
          <div className="dashboard-content" aria-busy={loading} key={page}>
            {loading ? (
              <DashboardSkeleton />
            ) : page === "metrics" ? (
              <Suspense fallback={<DashboardSkeleton />}>
                <MetricsDashboard
                  projects={projects}
                  commitments={commitments}
                  endpoints={endpoints}
                  events={events}
                  live={live}
                  onScenarioAction={scenarioAction}
                />
              </Suspense>
            ) : (
              <>
                <DashboardOverview
                  kind={page}
                  attention={
                    page === "ekotrack"
                      ? overdue
                      : events.filter((e) => e.status === "failed").length
                  }
                  onFilter={showFilter}
                  segments={
                    page === "ekotrack"
                      ? [
                          {
                            label: "Completados",
                            value: completed,
                            color: "#6bdfba",
                            filter: "completed",
                          },
                          {
                            label: "En curso",
                            value: commitments.filter(
                              (c) => c.status === "in_progress",
                            ).length,
                            color: "#88bfff",
                            filter: "in_progress",
                          },
                          {
                            label: "Pendientes",
                            value: commitments.filter(
                              (c) => c.status === "pending",
                            ).length,
                            color: "#ebc582",
                            filter: "pending",
                          },
                        ]
                      : [
                          {
                            label: "Procesados",
                            value: events.filter(
                              (e) => e.status === "delivered",
                            ).length,
                            color: "#6bdfba",
                            filter: "delivered",
                          },
                          {
                            label: "Reintentos",
                            value: events.filter((e) => e.status === "retrying")
                              .length,
                            color: "#88bfff",
                            filter: "retrying",
                          },
                          {
                            label: "Pendientes",
                            value: events.filter((e) => e.status === "pending")
                              .length,
                            color: "#ebc582",
                            filter: "pending",
                          },
                          {
                            label: "Fallidos",
                            value: events.filter((e) => e.status === "failed")
                              .length,
                            color: "#ffaaa3",
                            filter: "failed",
                          },
                        ]
                  }
                />
                {page === "ekotrack" ? (
                  <>
                    <div className="metrics">
                      <Metric
                        label="Compromisos"
                        value={commitments.length}
                        hint={"En " + projects.length + " proyectos"}
                      />
                      <Metric
                        label="Cumplimiento"
                        value={
                          commitments.length
                            ? Math.round(
                                (completed / commitments.length) * 100,
                              ) + "%"
                            : "—"
                        }
                        hint={completed + " compromisos completados"}
                        accent
                      />
                      <Metric
                        label="En curso"
                        value={
                          commitments.filter(
                            (item) => item.status === "in_progress",
                          ).length
                        }
                        hint="Trabajo en progreso"
                      />
                      <Metric
                        label="Vencidos"
                        value={overdue}
                        hint={overdue ? "Requieren tu atención" : "Todo al día"}
                      />
                    </div>
                    <div className="section-heading">
                      <h2>
                        Tus proyectos <span>{projects.length}</span>
                      </h2>
                      <button
                        className="text-button"
                        onClick={() => setModal("project")}
                      >
                        <Plus size={16} />
                        Crear proyecto
                      </button>
                    </div>
                    <div className="project-grid">
                      {projects.map((p, i) => {
                        const items = commitments.filter(
                          (item) => item.project === p.id,
                        );
                        const done = items.filter(
                          (item) => item.status === "completed",
                        ).length;
                        return (
                          <button
                            key={p.id}
                            aria-pressed={projectFilter === String(p.id)}
                            className={
                              "project-card " +
                              (projectFilter === String(p.id) ? "selected" : "")
                            }
                            onClick={() =>
                              setProjectFilter(
                                projectFilter === String(p.id)
                                  ? "all"
                                  : String(p.id),
                              )
                            }
                          >
                            <div>
                              <span
                                className={"project-symbol symbol-" + (i % 3)}
                              >
                                <Leaf size={20} />
                              </span>
                              <ChevronRight size={17} />
                            </div>
                            <h3>{p.name}</h3>
                            <p>{p.location}</p>
                            <div className="progress">
                              <i
                                style={{
                                  width:
                                    (items.length
                                      ? (done / items.length) * 100
                                      : 0) + "%",
                                }}
                              />
                            </div>
                            <footer>
                              <span>
                                {done} de {items.length} completados
                              </span>
                              <strong>
                                {items.length
                                  ? Math.round((done / items.length) * 100)
                                  : 0}
                                %
                              </strong>
                            </footer>
                          </button>
                        );
                      })}
                    </div>
                    <section
                      id="records"
                      tabIndex={-1}
                      className="table-panel"
                      aria-label="Registro de compromisos"
                    >
                      <div className="table-title">
                        <h2>Compromisos</h2>
                        <span>{filtered.length} resultados</span>
                      </div>
                      <div className="toolbar">
                        <div className="tabs">
                          {[
                            ["all", "Todos"],
                            ["pending", "Pendientes"],
                            ["in_progress", "En curso"],
                            ["completed", "Completados"],
                            ["overdue", "Vencidos"],
                          ].map(([v, l]) => (
                            <button
                              key={v}
                              aria-pressed={filter === v}
                              className={filter === v ? "selected" : ""}
                              onClick={() => setFilter(v)}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                        <label className="search">
                          <Search size={17} />
                          <input
                            aria-label="Buscar compromisos"
                            placeholder="Buscar compromiso…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </label>
                      </div>
                      {projectFilter !== "all" && (
                        <button
                          className="filter-chip"
                          onClick={() => setProjectFilter("all")}
                        >
                          {
                            projects.find((p) => String(p.id) === projectFilter)
                              ?.name
                          }
                          <X size={13} />
                        </button>
                      )}
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Compromiso / proyecto</th>
                              <th>Responsable</th>
                              <th>Vencimiento</th>
                              <th>Estado</th>
                              <th>Prioridad</th>
                              <th>
                                <span className="sr-only">Detalle</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <button
                                    className="row-title"
                                    onClick={() =>
                                      setSelectedCommitment(item.id)
                                    }
                                  >
                                    {item.title}
                                  </button>
                                  <small>{item.project_name}</small>
                                </td>
                                <td>
                                  <span className="person">
                                    <span>
                                      {item.assignee_name?.slice(0, 1) || "U"}
                                    </span>
                                    {item.assignee_name}
                                  </span>
                                </td>
                                <td
                                  className={isOverdue(item) ? "overdue" : ""}
                                >
                                  {formatDate(item.due_date)}
                                  {isOverdue(item) && <small>Vencido</small>}
                                </td>
                                <td>
                                  <Badge status={item.status} />
                                </td>
                                <td>
                                  <span className={"priority " + item.priority}>
                                    {
                                      {
                                        high: "Alta",
                                        medium: "Media",
                                        low: "Baja",
                                      }[item.priority]
                                    }
                                  </span>
                                </td>
                                <td>
                                  <button
                                    className="icon-button"
                                    aria-label={"Ver " + item.title}
                                    onClick={() =>
                                      setSelectedCommitment(item.id)
                                    }
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!filtered.length && (
                        <Empty text="No hay compromisos que coincidan con tu búsqueda." />
                      )}
                    </section>
                  </>
                ) : (
                  <>
                    <div className="metrics">
                      <Metric
                        label="Eventos recibidos"
                        value={events.length}
                        hint={"En " + endpoints.length + " endpoints"}
                      />
                      <Metric
                        label="Procesados"
                        value={
                          events.filter((e) => e.status === "delivered").length
                        }
                        hint="Confirmados por el simulador"
                        accent
                      />
                      <Metric
                        label="En espera o reintento"
                        value={
                          events.filter((e) =>
                            ["pending", "retrying"].includes(e.status),
                          ).length
                        }
                        hint="Hasta 5 intentos por evento"
                      />
                      <Metric
                        label="Fallidos"
                        value={
                          events.filter((e) => e.status === "failed").length
                        }
                        hint="Intentos agotados"
                      />
                    </div>
                    <div className="section-heading">
                      <h2>
                        Endpoints <span>{endpoints.length}</span>
                      </h2>
                      <button
                        className="text-button"
                        onClick={() => setModal("endpoint")}
                      >
                        <Plus size={16} />
                        Crear endpoint
                      </button>
                    </div>
                    <div className="endpoint-list">
                      {endpoints.map((en) => (
                        <div className="endpoint" key={en.id}>
                          <span className="endpoint-icon">
                            <Workflow size={20} />
                          </span>
                          <div>
                            <strong>{en.name}</strong>
                            <code>
                              {live
                                ? "/api/v1/webhooklab/ingress/" + en.id + "/"
                                : "Simulador local · " + en.id}
                            </code>
                          </div>
                          <span className="badge delivered">Activo</span>
                        </div>
                      ))}
                    </div>
                    <section
                      id="records"
                      tabIndex={-1}
                      className="table-panel"
                      aria-label="Registro de eventos"
                    >
                      <div className="table-title">
                        <h2>Registro de eventos</h2>
                        <span>
                          {live
                            ? "Actualización cada 5 s"
                            : "Proveedor simulado"}
                        </span>
                      </div>
                      <div className="toolbar">
                        <div className="tabs">
                          {[
                            ["all", "Todos"],
                            ["delivered", "Procesados"],
                            ["retrying", "Reintentos"],
                            ["pending", "Pendientes"],
                            ["failed", "Fallidos"],
                          ].map(([v, l]) => (
                            <button
                              key={v}
                              aria-pressed={filter === v}
                              className={filter === v ? "selected" : ""}
                              onClick={() => setFilter(v)}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                        <label className="search">
                          <Search size={17} />
                          <input
                            aria-label="Buscar eventos"
                            placeholder="Buscar evento…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </label>
                      </div>
                      <div className="table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Evento / identificador</th>
                              <th>Endpoint</th>
                              <th>Recibido</th>
                              <th>Estado</th>
                              <th>Intentos</th>
                              <th>
                                <span className="sr-only">Detalle</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredEvents.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <button
                                    className="row-title mono"
                                    onClick={() => setSelectedEvent(item.id)}
                                  >
                                    {item.event_type}
                                  </button>
                                  <small className="mono">
                                    {item.external_id}
                                  </small>
                                </td>
                                <td>{item.endpoint_name}</td>
                                <td>{formatDate(item.received_at)}</td>
                                <td>
                                  <Badge status={item.status} />
                                </td>
                                <td>{item.attempt_count} / 5</td>
                                <td>
                                  <button
                                    className="icon-button"
                                    aria-label={
                                      "Inspeccionar " + item.external_id
                                    }
                                    onClick={() => setSelectedEvent(item.id)}
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {!filteredEvents.length && (
                        <Empty text="No hay eventos que coincidan con tu búsqueda." />
                      )}
                    </section>
                    <div className="technical-note">
                      <ShieldCheck size={20} />
                      <p>
                        El backend valida firmas HMAC y deduplica por endpoint e
                        identificador. El proveedor es simulado: no se envían
                        peticiones a servicios externos.
                      </p>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
          <footer className="workspace-footer">
            <span>Construido por Felipe Sariego</span>
            <a href="#portfolio">
              Explorar el portafolio <ExternalLink size={13} />
            </a>
          </footer>
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {notice}
        </div>
      )}
      {modal && (
        <Modal
          title={
            {
              login: "Conectar con la API",
              project: "Nuevo proyecto",
              commitment: "Nuevo compromiso",
              endpoint: "Nuevo endpoint",
              simulate: "Simular un evento",
            }[modal]
          }
          onClose={() => {
            setModal(null);
            setError("");
          }}
        >
          <form onSubmit={submit} className="form">
            {modal === "login" && (
              <>
                <p>
                  Accede con una cuenta del backend local. La demo pública
                  funciona sin una cuenta.
                </p>
                <label>
                  Usuario
                  <input name="username" autoComplete="username" required />
                </label>
                <label>
                  Contraseña
                  <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
              </>
            )}
            {modal === "project" && (
              <>
                <label>
                  Nombre
                  <input
                    name="name"
                    maxLength={160}
                    placeholder="Ej. Planta solar Los Aromos"
                    required
                  />
                </label>
                <label>
                  Ubicación
                  <input
                    name="location"
                    maxLength={160}
                    placeholder="Región / comuna"
                    required
                  />
                </label>
                <label>
                  Descripción
                  <textarea name="description" rows={3} />
                </label>
              </>
            )}
            {modal === "commitment" && (
              <>
                <label>
                  Título
                  <input name="title" maxLength={200} required />
                </label>
                <label>
                  Proyecto
                  <select name="project" required>
                    {projects
                      .filter((p) => !live || p.owner === user?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Responsable
                  <select name="assignee" required>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="form-grid">
                  <label>
                    Vencimiento
                    <input
                      type="date"
                      name="due_date"
                      defaultValue={relativeDate(7)}
                      required
                    />
                  </label>
                  <label>
                    Prioridad
                    <select name="priority" defaultValue="medium">
                      <option value="high">Alta</option>
                      <option value="medium">Media</option>
                      <option value="low">Baja</option>
                    </select>
                  </label>
                </div>
                <label>
                  Descripción
                  <textarea name="description" rows={3} />
                </label>
              </>
            )}
            {modal === "endpoint" && (
              <>
                <p>
                  El backend genera una clave de firma y la muestra una sola vez
                  al crear el endpoint.
                </p>
                <label>
                  Nombre
                  <input
                    name="name"
                    maxLength={120}
                    placeholder="Ej. Proveedor de envíos"
                    required
                  />
                </label>
              </>
            )}
            {modal === "simulate" && (
              <>
                <p>
                  Elige cómo responderá el proveedor simulado. Los fallos
                  permiten explorar el flujo de reintentos.
                </p>
                <label>
                  Endpoint
                  <select name="endpoint" required>
                    {endpoints.map((en) => (
                      <option key={en.id} value={en.id}>
                        {en.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Comportamiento
                  <select name="failures">
                    <option value="0">Éxito inmediato</option>
                    <option value="1">Falla una vez y se recupera</option>
                    <option value="3">Falla tres veces y se recupera</option>
                    <option value="5">Falla hasta agotar los intentos</option>
                  </select>
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button outline"
                onClick={() => {
                  setModal(null);
                  setError("");
                }}
              >
                Cancelar
              </button>
              <button disabled={busy} className="button primary">
                {busy
                  ? "Guardando…"
                  : modal === "login"
                    ? "Conectar"
                    : modal === "simulate"
                      ? "Enviar evento"
                      : "Crear"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {c && (
        <Modal
          title={c.title}
          onClose={() => {
            setSelectedCommitment(null);
            setError("");
          }}
        >
          <div className="detail">
            <p className="detail-subtitle">{c.project_name}</p>
            <div className="detail-meta">
              <Badge status={c.status} />
              <span>Vence {formatDate(c.due_date)}</span>
              <span>{c.assignee_name}</span>
            </div>
            <p>{c.description}</p>
            <label className="field-label">
              Estado
              <select
                value={c.status}
                disabled={busy}
                onChange={(e) =>
                  updateStatus(c, e.target.value as Commitment["status"])
                }
              >
                <option value="pending">Pendiente</option>
                <option value="in_progress">En curso</option>
                <option value="completed">Completado</option>
              </select>
            </label>
            <div className="section-heading">
              <h3>Evidencias</h3>
              <label className="upload-button">
                <Upload size={16} />
                Adjuntar
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(c, f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <p className="muted">PDF, imágenes, TXT o CSV · Hasta 5 MB</p>
            {c.evidence.length ? (
              c.evidence.map((f) => (
                <a
                  className="file"
                  key={f.id}
                  href={f.download_url}
                  download={f.filename}
                >
                  <FileText size={18} />
                  {f.filename}
                  <ExternalLink size={14} />
                </a>
              ))
            ) : (
              <p className="empty-inline">
                Aún no se han adjuntado evidencias.
              </p>
            )}
            <h3>Historial</h3>
            <div className="timeline">
              {c.history.map((h) => (
                <div key={h.id}>
                  <i />
                  <strong>{h.message}</strong>
                  <small>
                    {h.actor_name} · {formatDate(h.created_at)}
                  </small>
                </div>
              ))}
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Modal>
      )}
      {ev && (
        <Modal
          title="Detalle del evento"
          onClose={() => {
            setSelectedEvent(null);
            setError("");
          }}
        >
          <div className="detail">
            <div className="detail-meta">
              <Badge status={ev.status} />
              <code>{ev.event_type}</code>
            </div>
            <p className="muted mono">{ev.external_id}</p>
            <h3>Payload</h3>
            <pre>{JSON.stringify(ev.payload, null, 2)}</pre>
            <div className="section-heading">
              <h3>Intentos de procesamiento</h3>
              {["pending", "retrying"].includes(ev.status) && (
                <button
                  className="button outline"
                  disabled={busy}
                  onClick={() => retry(ev)}
                >
                  <RefreshCw size={15} />
                  {live ? "Adelantar reintento" : "Procesar siguiente intento"}
                </button>
              )}
            </div>
            {!ev.attempts.length && (
              <p className="empty-inline">Esperando al worker.</p>
            )}
            <div className="timeline">
              {ev.attempts.map((at) => (
                <div key={at.number}>
                  <i
                    className={at.status_code === 200 ? "success" : "failure"}
                  />
                  <strong>
                    Intento {at.number} · HTTP {at.status_code}
                  </strong>
                  <p>{at.message}</p>
                  <small>
                    {new Date(at.created_at).toLocaleTimeString("es-CL")}
                  </small>
                </div>
              ))}
            </div>
            {ev.status === "failed" && (
              <p className="form-error">
                Se agotaron los cinco intentos. Envía un nuevo evento para
                iniciar otra simulación.
              </p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Modal>
      )}
      {secret && (
        <Modal title="Clave del endpoint" onClose={() => setSecret(null)}>
          <div className="detail">
            <p>
              Guárdala ahora: no volverá a mostrarse. Se usa para firmar eventos
              enviados a este endpoint.
            </p>
            <code className="secret">{secret.secret}</code>
            <p className="muted mono">{secret.id}</p>
            <button className="button primary" onClick={() => setSecret(null)}>
              Guardada
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
