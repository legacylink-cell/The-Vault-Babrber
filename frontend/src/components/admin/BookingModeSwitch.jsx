import { useState } from "react";
import { ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";

const OPTIONS = [
  { id: "auto", label: "Auto", hint: "Use GoHighLevel while it's up" },
  { id: "ghl", label: "GoHighLevel", hint: "Always send guests to GHL" },
  { id: "direct", label: "Our page", hint: "Send everyone to /book" },
];

export const BookingModeSwitch = ({ state, onChange }) => {
  const [saving, setSaving] = useState(null);

  if (!state) return null;

  const pick = async (mode) => {
    setSaving(mode);
    await onChange(mode);
    setSaving(null);
  };

  const live = state.effective === "direct";

  return (
    <div
      data-testid="booking-mode-switch"
      className="border border-white/[0.08] bg-white/[0.02] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-cond text-base font-bold uppercase tracking-wide text-[#f3ece0]">
            Where Book buttons go
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Guests are currently sent to{" "}
            <span
              data-testid="booking-mode-effective"
              className="font-semibold text-[#e2cf9e]"
            >
              {live ? "our own booking page" : "GoHighLevel"}
            </span>
            .
          </p>
        </div>
        <span
          data-testid="booking-mode-health"
          className={`flex items-center gap-2 border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] ${
            state.ghl_ok
              ? "border-emerald-400/35 text-emerald-300"
              : "border-red-400/40 text-red-300"
          }`}
        >
          {state.ghl_ok ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
          GoHighLevel {state.ghl_ok ? "reachable" : "down"}
        </span>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => pick(o.id)}
            disabled={saving !== null}
            data-testid={`booking-mode-${o.id}`}
            className={`border p-3 text-left transition-colors disabled:opacity-60 ${
              state.mode === o.id
                ? "border-[#c5a059] bg-[#c5a059]/[0.08]"
                : "border-white/[0.08] hover:border-[#c5a059]/45"
            }`}
          >
            <span className="flex items-center gap-2 font-cond text-[13px] font-bold uppercase tracking-[0.14em] text-[#f3ece0]">
              {saving === o.id && <Loader2 size={12} className="animate-spin" />}
              {o.label}
            </span>
            <span className="mt-1 block text-[11px] text-slate-400">
              {o.hint}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
