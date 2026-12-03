import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import DashboardSkeleton from "./DashboardSkeleton";
import "./styles.css";
import "./glass.css";
const App = lazy(() => import("./App"));
const dashboard = ["#ekotrack", "#webhooklab", "#metrics"].includes(
  location.hash,
);
if (dashboard) document.body.dataset.dashboard = location.hash.slice(1);
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense
      fallback={
        dashboard ? (
          <main className="initial-loading">
            <DashboardSkeleton />
          </main>
        ) : (
          <p role="status" className="initial-loading">
            Cargando portafolio…
          </p>
        )
      }
    >
      <App />
    </Suspense>
  </React.StrictMode>,
);
