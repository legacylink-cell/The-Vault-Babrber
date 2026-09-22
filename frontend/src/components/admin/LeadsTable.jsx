import { useState } from "react";
import { Phone, Mail, Users, Trash2, Loader2 } from "lucide-react";
import { LOCATIONS } from "@/data/site";

export const LeadsTable = ({ leads, onDelete }) => {
  const [confirming, setConfirming] = useState(null);
  const [removing, setRemoving] = useState(null);

  const remove = async (id) => {
    setRemoving(id);
    await onDelete(id);
    setRemoving(null);
    setConfirming(null);
  };

  const shopName = (id) =>
    LOCATIONS.find((l) => l.id === id)?.label || id || "  ";

  const download = () => {
    const rows = [
      ["Name", "Phone", "Email", "Shop", "Code", "Claimed"],
      ...leads.map((l) => [
        l.full_name,
        l.phone,
        l.email,
        shopName(l.location),
        l.code,
        new Date(l.created_at).toLocaleString("en-US"),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `vault-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-testid="leads-view">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="label">15% off first visit</span>
          <h1 className="mt-3 font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0] sm:text-5xl">
            Lead inbox
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div
            data-testid="leads-count"
            className="steel-panel flex items-center gap-4 p-5"
          >
            <Users size={18} className="text-[#c5a059]" />
            <div>
              <p className="font-cond text-3xl font-extrabold leading-none text-[#c5a059]">
                {leads.length}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-400">
                Offers claimed
              </p>
            </div>
          </div>
          {leads.length > 0 && (
            <button
              type="button"
              onClick={download}
              data-testid="leads-export"
              className="min-h-[52px] border border-white/12 px-5 font-cond text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
            >
              Export CSV
            </button>
          )}
        </div>
      </div>

      {leads.length === 0 ? (
        <p
          data-testid="leads-empty"
          className="steel-panel mt-10 p-8 text-sm text-slate-400"
        >
          No one has claimed the offer yet. Once a guest fills in the 15% off
          flyer on the site, they'll show up right here.
        </p>
      ) : (
        <div
          data-testid="leads-table"
          className="steel-panel mt-8 overflow-x-auto"
        >
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-white/[0.09]">
                {["Name", "Phone", "Email", "Shop", "Code", "Claimed", ""].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-5 py-4 font-cond text-[10px] font-bold uppercase tracking-[0.2em] text-[#c5a059]"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {leads.map((l, i) => (
                <tr
                  key={l.id}
                  data-testid={`lead-row-${i}`}
                  className="border-b border-white/[0.05] transition-colors hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-4 font-cond text-base font-bold uppercase tracking-wide text-[#f0e9dc]">
                    {l.full_name}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-400">
                    <a
                      href={`tel:${l.phone}`}
                      className="flex items-center gap-2 hover:text-[#d8b46b]"
                    >
                      <Phone size={13} className="text-[#c5a059]" />
                      {l.phone}
                    </a>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-400">
                    <a
                      href={`mailto:${l.email}`}
                      className="flex items-center gap-2 hover:text-[#d8b46b]"
                    >
                      <Mail size={13} className="text-[#c5a059]" />
                      {l.email}
                    </a>
                  </td>
                  <td className="px-5 py-4 text-xs uppercase tracking-[0.14em] text-slate-400">
                    {shopName(l.location)}
                  </td>
                  <td className="px-5 py-4 font-cond text-sm font-bold tracking-[0.1em] text-[#e2cf9e]">
                    {l.code}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-400">
                    {new Date(l.created_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {confirming === l.id ? (
                      <span className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => remove(l.id)}
                          disabled={removing === l.id}
                          data-testid={`lead-delete-confirm-${i}`}
                          className="flex min-h-[34px] items-center gap-1.5 bg-red-500/90 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a0d12] transition-colors hover:bg-red-400 disabled:opacity-60"
                        >
                          {removing === l.id && (
                            <Loader2 size={12} className="animate-spin" />
                          )}
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          data-testid={`lead-delete-cancel-${i}`}
                          className="min-h-[34px] border border-white/12 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 transition-colors hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirming(l.id)}
                        aria-label={`Delete lead ${l.full_name}`}
                        data-testid={`lead-delete-${i}`}
                        className="flex h-9 w-9 items-center justify-center border border-white/10 text-slate-500 transition-colors hover:border-red-400/60 hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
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
