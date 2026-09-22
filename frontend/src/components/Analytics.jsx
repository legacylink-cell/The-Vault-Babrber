import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackPageview, trackEvent, initSessionEnd } from "@/lib/analytics";

const LABELS = {
  booking: "Booking click",
  call: "Call click",
  directions: "Directions click",
};

export const Analytics = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);

  useEffect(() => initSessionEnd(), []);

  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const testId = a.getAttribute("data-testid") || "";
      if (href.includes("appointmentbooking")) {
        trackEvent(
          "booking_click",
          `${LABELS.booking} · ${href.includes("757011") ? "Lantana" : "Argyle"}`,
        );
      } else if (href.startsWith("tel:")) {
        trackEvent("call_click", LABELS.call);
      } else if (testId.includes("directions")) {
        trackEvent("directions_click", LABELS.directions);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
};
