import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource-variable/newsreader";
import "./index.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error(
    'index.html has no element with id="root", so the app has nowhere to mount',
  );
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
