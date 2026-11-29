"use client";

import { useEffect, useState } from "react";
import { MonitorDown } from "lucide-react";
import { useT } from "@/i18n/client";
import { IconButton } from "@/components/ui/IconButton";
import { toast } from "@/components/ui/Toast";

/** Chrome/Edge/Android's install event (not in the DOM typings). */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * «ثبّت التطبيق»: shown only when the browser can install the app (it fired `beforeinstallprompt`),
 * or on iPhone/iPad Safari, where it explains «Share → Add to Home Screen». Hidden once installed.
 */
export function InstallAppButton() {
  const t = useT();
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    // Client-only facts (user agent): read after hydration so server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIos(isIos());
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep it for our button instead of the browser's mini-bar
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setPrompt(null);
      toast(t("pwa.installed"));
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [t]);

  if (!prompt && !ios) return null;

  return (
    <IconButton
      label={t("pwa.install")}
      title={t("pwa.install")}
      onClick={async () => {
        if (!prompt) return toast(t("pwa.iosHint"));
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        if (outcome === "accepted") setPrompt(null);
      }}
    >
      <MonitorDown className="size-4.5" aria-hidden="true" />
    </IconButton>
  );
}
