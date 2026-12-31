import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { LangProvider } from "./i18n";
import "./styles.css";

// Browsers step focused number/date/time inputs on mouse-wheel, so scrolling
// the page while a field is focused silently changes the entered value.
// Cancel the wheel's default action on focused stepper inputs (capture +
// non-passive, before the browser steps the value) and scroll manually, so
// the value is untouched, focus is kept, and the page still scrolls.
// Unfocused fields, keyboard up/down, and pinch-zoom (ctrl/meta) are unaffected.
const STEPPER_INPUTS =
  'input[type="number"], input[type="date"], input[type="time"], input[type="datetime-local"], input[type="month"], input[type="week"]';
document.addEventListener(
  "wheel",
  (e) => {
    const target = e.target as Element | null;
    if (
      !(target instanceof HTMLInputElement) ||
      !target.matches(STEPPER_INPUTS) ||
      document.activeElement !== target ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    }
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1;
    const dx = e.deltaX * unit;
    const dy = e.deltaY * unit;
    let el: HTMLElement | null = target.parentElement;
    while (el) {
      const { overflowY } = getComputedStyle(el);
      if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) break;
      el = el.parentElement;
    }
    if (el) el.scrollBy({ left: dx, top: dy });
    else window.scrollBy({ left: dx, top: dy });
  },
  { capture: true, passive: false },
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </React.StrictMode>
);
