import { useState } from "react";
import { CalendarCheck, Check, Trash2, Loader2, X } from "lucide-react";
import { LOCATIONS } from "@/data/site";

const STATUS_STYLE = {
  pending: "border-[#c5a059]/50 text-[#e2cf9e]",
  confirmed: "border-emerald-400/50 text-emerald-300",
  cancelled: "border-white/10 text-slate-500 line-through",
};

export const BookingsTable = ({ bookings, onStatus, onDelete }) => {
  const [busyId, setBusyId] = useState(null);
  const shopName = (id) => LOCATIONS.find((l) => l.id === id)?.label || id;

  const act = async (id, fn) => {
    setBusyId(id);
    await fn();
    setBusyId(null);
  };

  const upcoming = bookings.filter(
    (b) => new Date(b.start) >= new Date() && b.status !== "cancelled",
  );

  return (
    <div data-testid="bookings-view">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="label">Booked on this site</span>
          <h1 className="mt-3 font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0] sm:text-5xl">
            Chair calendar
          </h1>
        </div>
        <div
          data-testid="bookings-count"
          className="steel-panel flex items-center gap-4 p-5"
        >
          <CalendarCheck size={18} className="text-[#c5a059]" />
          <div>
            <p className="font-cond text-3xl font-extrabold leading-none text-[#c5a059]">
              {upcoming.length}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-400">
              Upcoming
            </p>
          </div>
        </div>
      </div>

      {bookings.length === 0 ? (
        <p
          data-testid="bookings-empty"
          className="steel-panel mt-10 p-8 text-sm text-slate-400"
        >
          No one has booked through this site yet. Every Book button still goes
          to your main booking page — this list only fills up if a guest uses
          the direct form at /book.
        </p>
      ) : (
        <div
          data-testid="bookings-table"
          className="steel-panel mt-8 overflow-x-auto"
        >
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-white/[0.09]">
                {[
                  "When",
                  "Guest",
                  "Service",
                  "Shop",
                  "Barber",
                  "Code",
                  "Status",
                  "",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-4 font-cond text-[10px] font-bold uppercase tracking-[0.2em] text-[#c5a059]"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b, i) => (
                <tr
                  key={b.id}
                  data-testid={`booking-row-${i}`}
                  className="border-b border-white/[0.05] transition-colors hover:bg-white/[0.02]"
                >
                  <td className="px-4 py-4 text-xs text-slate-300">
                    {new Date(b.start).toLocaleString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    <span className="mt-1 block text-[10px] text-slate-500">
                      {b.duration} min
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-cond text-base font-bold uppercase tracking-wide text-[#f0e9dc]">
                      {b.full_name}
                    </p>
                    <a
                      href={`tel:${b.phone}`}
                      className="text-xs text-slate-400 hover:text-[#d8b46b]"
                    >
                      {b.phone}
                    </a>
                    {b.notes && (
                      <p className="mt-1 max-w-[220px] text-[11px] italic text-slate-500">
                        "{b.notes}"
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-300">
                    {b.service}
                  </td>
                  <td className="px-4 py-4 text-xs uppercase tracking-[0.14em] text-slate-400">
                    {shopName(b.location)}
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-400">
                    {b.barber_name || b.barber || "First available"}
                  </td>
                  <td className="px-4 py-4 font-cond text-sm font-bold tracking-[0.1em] text-[#e2cf9e]">
                    {b.code}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`border px-2 py-1 text-[10px] uppercase tracking-[0.14em] ${
                        STATUS_STYLE[b.status] || STATUS_STYLE.pending
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="flex items-center justify-end gap-2">
                      {busyId === b.id && (
                        <Loader2 size={13} className="animate-spin text-[#c5a059]" />
                      )}
                      {b.status !== "confirmed" && (
                        <button
                          type="button"
                          onClick={() => act(b.id, () => onStatus(b.id, "confirmed"))}
                          aria-label="Confirm booking"
                          data-testid={`booking-confirm-${i}`}
                          className="flex h-9 w-9 items-center justify-center border border-white/10 text-slate-400 transition-colors hover:border-emerald-400/60 hover:text-emerald-300"
                        >
                          <Check size={14} />
                        </button>
                      )}
                      {b.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => act(b.id, () => onStatus(b.id, "cancelled"))}
                          aria-label="Cancel booking"
                          data-testid={`booking-cancel-${i}`}
                          className="flex h-9 w-9 items-center justify-center border border-white/10 text-slate-400 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
                        >
                          <X size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => act(b.id, () => onDelete(b.id))}
                        aria-label="Delete booking"
                        data-testid={`booking-delete-${i}`}
                        className="flex h-9 w-9 items-center justify-center border border-white/10 text-slate-500 transition-colors hover:border-red-400/60 hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
