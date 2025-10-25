import { useEffect } from "react";
import { useLocation } from "react-router-dom";

function sendPageview(path) {
  const body = JSON.stringify({ path });

  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: "application/json" });
    navigator.sendBeacon("/api/metrics/pageview", blob);
  } else {
    fetch("/api/metrics/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body
    }).catch(() => {});
  }
}

export default function PageviewTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    sendPageview(pathname.toLowerCase());
  }, [pathname]);

  return null;
}
