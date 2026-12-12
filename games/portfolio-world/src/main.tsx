import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./input";
import "./styles.css";
import App from "./App";
import { useGame } from "./store";
import { openKnot } from "./dialogue/engine";
import { LANDMARKS, doorOf } from "./content";

// ?test exposes the game state, so scripts/shoot.mjs can drive the page.
if (new URLSearchParams(location.search).has("test")) {
  Object.assign(window, {
    __island: { useGame, openKnot },
    __doors: Object.fromEntries(LANDMARKS.map((l) => [l.id, doorOf(l)])),
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
