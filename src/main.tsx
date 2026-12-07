import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "motion/react";
import "./index.css";
import App from "./App";
import { startBackendWarmup } from "./api/warmup";
import ThemedToaster from "./components/ThemedToaster";
import { initTheme } from "./lib/theme";

// Before rendering, so the backend starts waking as early as possible.
startBackendWarmup();
initTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* With "reduce motion" on, Motion drops transforms and keeps opacity: cross-fades instead of slides. */}
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <ThemedToaster />
    </MotionConfig>
  </StrictMode>
);
