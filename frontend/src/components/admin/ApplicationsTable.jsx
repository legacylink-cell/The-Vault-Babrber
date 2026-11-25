import { useState } from "react";
import { Scissors, Phone, Instagram, Trash2, Loader2 } from "lucide-react";
import { LOCATIONS } from "@/data/site";

export const ApplicationsTable = ({ applications, onDelete }) => {
  const [confirming, setConfirming] = useState(null);
  const [removing, setRemoving] = useState(null);

  const remove = async (id) => {
    setRemoving(id);
    await onDelete(id);
    setRemoving(null);
    setConfirming(null);
  };

  const shopName = (id) =>
    id === "either"
      ? "Either shop"
      : LOCATIONS.find((l) => l.id === id)?.label || id || "—";

  if (!applications.length) {
    return (
      <div
        data-testid="applications-empty"
        className="border border-white/[0.08] bg-white/[0.02] p-12 text-center"
      >
        <Scissors size={22} className="mx-auto text-slate-500" />
        <p className="mt-4 font-cond text-lg font-bold uppercase tracking-wide text-[#f3ece0]">
          No barber applications yet
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Everyone who applies on the careers page lands here, with their
          Instagram so you can see their work before you call.
        </p>
      </div>
    );
  }

  return (
    <div data-testid="applications-view">
      <p
        data-testid="applications-count"
        className="mb-4 text-xs uppercase tracking-[0.16em] text-slate-400"
      >
        {applications.length} application{applications.length === 1 ? "" : "s"}
      </p>

      <div className="grid gap-3">
        {applications.map((a, i) => (
          <div
            key={a.id}
            data-testid={`application-row-${i}`}
            className="border border-white/[0.08] bg-white/[0.02] p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-cond text-lg font-bold uppercase tracking-wide text-[#f3ece0]">
                  {a.full_name}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#c5a059]">
                  {a.experience} · {a.licensed} · {a.availability} ·{" "}
                  {shopName(a.location)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">
                  {new Date(a.created_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
                {confirming === a.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => remove(a.id)}
                      disabled={removing === a.id}
                      data-testid={`application-delete-confirm-${i}`}
                      className="flex min-h-[34px] items-center gap-1.5 bg-red-500/90 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a0d12] hover:bg-red-400 disabled:opacity-60"
                    >
                      {removing === a.id && (
                        <Loader2 size={12} className="animate-spin" />
                      )}
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      data-testid={`application-delete-cancel-${i}`}
                      className="min-h-[34px] border border-white/12 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-200"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(a.id)}
                    aria-label={`Delete application from ${a.full_name}`}
                    data-testid={`application-delete-${i}`}
                    className="flex h-9 w-9 items-center justify-center border border-white/10 text-slate-500 transition-colors hover:border-red-400/60 hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-5">
              <a
                href={`tel:${a.phone.replace(/[^\d+]/g, "")}`}
                data-testid={`application-call-${i}`}
                className="flex items-center gap-2 text-sm text-[#e2cf9e] hover:underline"
              >
                <Phone size={12} /> {a.phone}
              </a>
              {a.email && (
                <a
                  href={`mailto:${a.email}`}
                  data-testid={`application-email-${i}`}
                  className="text-sm text-slate-300 hover:underline"
                >
                  {a.email}
                </a>
              )}
              {a.instagram && (
                <a
                  href={`https://instagram.com/${a.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`application-instagram-${i}`}
                  className="flex items-center gap-2 text-sm text-[#e2cf9e] hover:underline"
                >
                  <Instagram size={12} /> @{a.instagram}
                </a>
              )}
            </div>

            {a.note && (
              <p className="mt-4 border-l-2 border-[#c5a059]/40 pl-4 text-sm leading-relaxed text-slate-300">
                {a.note}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
