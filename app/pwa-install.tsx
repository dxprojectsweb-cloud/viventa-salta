"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";

const subscribeStandalone = (callback: () => void) => {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const getStandalone = () => window.matchMedia("(display-mode: standalone)").matches
  || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
const getIos = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent)
  || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const isStandalone = useSyncExternalStore(subscribeStandalone, getStandalone, () => false);
  const isIos = useSyncExternalStore(() => () => {}, getIos, () => false);
  const [installedByEvent, setInstalledByEvent] = useState(false);
  const isInstalled = isStandalone || installedByEvent;
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleInstallAvailable = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalledByEvent(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleInstallAvailable);
    window.addEventListener("appinstalled", handleInstalled);

    if ("serviceWorker" in navigator) {
      const registerWorker = () => {
        void navigator.serviceWorker.register("/sw.js").catch(() => {
          // La navegación normal sigue funcionando si el navegador bloquea el service worker.
        });
      };
      if (document.readyState === "complete") registerWorker();
      else window.addEventListener("load", registerWorker, { once: true });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallAvailable);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (isInstalled || dismissed || (!installEvent && !isIos)) return null;

  async function install() {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") setInstalledByEvent(true);
      setInstallEvent(null);
      return;
    }
    setShowIosHelp((current) => !current);
  }

  return (
    <aside className="pwa-install fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border px-4 py-3 shadow-2xl sm:bottom-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" aria-hidden="true">
        <Image src="/altora-app-icon.svg" alt="" width={32} height={32} unoptimized />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">ALTORA en tu celular</p>
        <p className="text-xs opacity-75">Accedé como si fuera una aplicación.</p>
        {showIosHelp && (
          <p className="mt-2 text-xs leading-relaxed">
            En Safari, tocá <strong>Compartir</strong> y después <strong>Añadir a pantalla de inicio</strong>.
          </p>
        )}
      </div>
      <button type="button" onClick={() => void install()} className="shrink-0 rounded-full px-3 py-2 text-xs font-bold">
        {isIos && !installEvent ? "Cómo instalar" : "Instalar"}
      </button>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Cerrar aviso de instalación" className="shrink-0 rounded-full p-1 opacity-70 hover:opacity-100">×</button>
    </aside>
  );
}
