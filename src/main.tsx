import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { ensureZodJitless } from "./contracts/companionSchemas";
import { StudioProvider } from "./hooks/useStudioStore";
import App from "./App";
import "./index.css";

ensureZodJitless();

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Élément racine #root introuvable.");
}

createRoot(rootEl).render(
  <StrictMode>
    <HashRouter>
      <StudioProvider>
        <App />
      </StudioProvider>
    </HashRouter>
  </StrictMode>,
);
