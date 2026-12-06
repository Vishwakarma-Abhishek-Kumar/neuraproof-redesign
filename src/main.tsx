import { StrictMode, startTransition } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { setLoadProgress } from "./lib/loader";
import "./styles/index.css";

// The script has arrived: the loader's cube is half frosted.
setLoadProgress(0.45);

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root was not found.");

// The static fallback inside #root (for crawlers / no-JS) is replaced by the app.
root.innerHTML = "";

// As a transition, so the first render is split into short tasks instead of one long one.
startTransition(() => {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
