import { Navigate, Route, Routes } from "react-router-dom";
import { AsyncStateView } from "./components/AsyncStateView";
import { SettingsDrawer } from "./components/SettingsDrawer";
import { Topbar } from "./components/Topbar";
import { useStudioStore } from "./hooks/useStudioStore";
import { FilmFinalPage } from "./pages/FilmFinalPage";
import { HistoirePage } from "./pages/HistoirePage";
import { MontagePage } from "./pages/MontagePage";

export function App() {
  const { asyncState, errorMessage, retryLoad, setSettingsOpen } = useStudioStore();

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
          <Routes>
            <Route path="/" element={<Navigate to="/montage" replace />} />
            <Route path="/histoire" element={<HistoirePage />} />
            <Route path="/montage" element={<MontagePage />} />
            <Route path="/film" element={<FilmFinalPage />} />
            <Route path="*" element={<Navigate to="/montage" replace />} />
          </Routes>
        )}
      </main>

      <SettingsDrawer />
    </div>
  );
}

export default App;
