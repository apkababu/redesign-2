import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";

const enabled = document.querySelector('link[rel="manifest"]') && window.isSecureContext;
const standalone = window.matchMedia("(display-mode: standalone)");
let promptEvent;
let installed = standalone.matches || navigator.standalone;
const notify = () => window.dispatchEvent(new Event("skillpulse-install"));

if (enabled) {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    notify();
  });
  if ("serviceWorker" in navigator) {
    const worker = navigator.serviceWorker;
    worker.register("/sw.js").catch((error) =>
      console.warn("Offline notice unavailable", error)
    );
  }
}

export default function InstallApp() {
  const [help, setHelp] = useState(false);
  const [, refresh] = useState(0);
  useEffect(() => {
    function update() {
      setHelp(false);
      refresh((value) => value + 1);
    }
    window.addEventListener("skillpulse-install", update);
    return () => window.removeEventListener("skillpulse-install", update);
  }, []);
  if (!enabled || installed || standalone.matches) return null;

  async function install() {
    if (!promptEvent) return setHelp(!help);
    const event = promptEvent;
    promptEvent = null;
    try {
      await event.prompt();
      await event.userChoice;
    } catch {
      setHelp(true);
    }
  }

  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return (
    <div className="install-app">
      <button type="button" className="text-button" onClick={install} aria-expanded={help}>
        <Download size={16} /> Install SkillPulse
      </button>
      {help && <p role="status">
        {appleMobile ? "In Safari, tap Share → Add to Home Screen. Enable Open as Web App if shown, then tap Add."
          : /Android/.test(navigator.userAgent) ? "In Chrome, open the ⋮ menu → Add to Home screen → Install."
          : "Look for the install icon in Chrome or Edge’s address bar. In Safari on Mac, choose File → Add to Dock."}
      </p>}
    </div>
  );
}
