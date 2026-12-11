import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AsyncStateView } from "./components/AsyncStateView";
import { Topbar } from "./components/Topbar";
import { useStudioStore } from "./hooks/useStudioStore";

const HistoirePage = lazy(() =>
  import("./pages/HistoirePage").then((m) => ({ default: m.HistoirePage })),
);
const MontagePage = lazy(() =>
  import("./pages/MontagePage").then((m) => ({ default: m.MontagePage })),
);
const FilmPage = lazy(() =>
  import("./pages/FilmPage").then((m) => ({ default: m.FilmPage })),
);
const SettingsDrawer = lazy(() =>
  import("./components/SettingsDrawer").then((m) => ({ default: m.SettingsDrawer })),
);

function WorkshopLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[320px] flex-1 items-center justify-center p-6 text-sm text-[#A3A3AD]"
    >
      Chargement de l&apos;atelier…
    </div>
  );
}

export function App() {
  const { asyncState, errorMessage, retryLoad, isSettingsOpen, setSettingsOpen } =
    useStudioStore();

  return (
    <div className="flex min-h-screen min-w-0 max-w-full flex-col overflow-x-clip bg-[#0B0B0D] text-[#F2F2F2]">
      <a className="skip-link" href="#main-content">
        Aller directement à l'espace de travail
      </a>

      <Topbar />

      <main id="main-content" tabIndex={-1} className="flex min-w-0 max-w-full flex-1 flex-col">
        {asyncState === "loading" && <AsyncStateView state="loading" />}

        {asyncState === "error" && (
          <AsyncStateView
            state="error"
            description={errorMessage ?? undefined}
            onRetry={() => void retryLoad()}
            actionLabel="Configurer Google Drive"
            onAction={() => setSettingsOpen(true)}
          />
        )}

        {asyncState === "empty" && (
          <AsyncStateView
            state="empty"
            actionLabel="Ouvrir Paramètres"
            onAction={() => setSettingsOpen(true)}
          />
        )}

        {asyncState === "ready" && (
          <Suspense fallback={<WorkshopLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Navigate to="/montage" replace />} />
              <Route path="/histoire" element={<HistoirePage />} />
              <Route path="/montage" element={<MontagePage />} />
              <Route path="/film" element={<FilmPage />} />
              <Route path="*" element={<Navigate to="/montage" replace />} />
            </Routes>
          </Suspense>
        )}
      </main>

      {isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer />
        </Suspense>
      )}
    </div>
  );
}

export default App;
