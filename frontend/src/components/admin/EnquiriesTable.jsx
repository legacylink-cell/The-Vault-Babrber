import { useState } from "react";
import { MessageSquare, Phone, Trash2, Loader2 } from "lucide-react";
import { LOCATIONS } from "@/data/site";

export const EnquiriesTable = ({ enquiries, onDelete }) => {
  const [confirming, setConfirming] = useState(null);
  const [removing, setRemoving] = useState(null);

  const remove = async (id) => {
    setRemoving(id);
    await onDelete(id);
    setRemoving(null);
    setConfirming(null);
  };

  const shopName = (id) =>
    LOCATIONS.find((l) => l.id === id)?.label || id || "—";

  if (!enquiries.length) {
    return (
      <div
        data-testid="enquiries-empty"
        className="border border-white/[0.08] bg-white/[0.02] p-12 text-center"
      >
        <MessageSquare size={22} className="mx-auto text-slate-500" />
        <p className="mt-4 font-cond text-lg font-bold uppercase tracking-wide text-[#f3ece0]">
          No call-back requests yet
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Anyone who fills the "have the shop call me" form on the home page
          lands here.
        </p>
      </div>
    );
  }

  return (
    <div data-testid="enquiries-view">
      <p
        data-testid="enquiries-count"
        className="mb-4 text-xs uppercase tracking-[0.16em] text-slate-400"
      >
        {enquiries.length} call-back request
        {enquiries.length === 1 ? "" : "s"}
      </p>

      <div className="overflow-x-auto border border-white/[0.08]">
        <table data-testid="enquiries-table" className="w-full min-w-[640px]">
          <thead className="bg-white/[0.03]">
            <tr>
              {["Name", "Phone", "Shop", "Received", ""].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left font-cond text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {enquiries.map((e, i) => (
              <tr
                key={e.id}
                data-testid={`enquiry-row-${i}`}
                className="border-t border-white/[0.06]"
              >
                <td className="px-5 py-4 text-sm text-[#f3ece0]">
                  {e.full_name}
                </td>
                <td className="px-5 py-4">
                  <a
                    href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}
                    data-testid={`enquiry-call-${i}`}
                    className="flex items-center gap-2 text-sm text-[#e2cf9e] hover:underline"
                  >
                    <Phone size={12} /> {e.phone}
                  </a>
                </td>
                <td className="px-5 py-4 text-xs uppercase tracking-[0.12em] text-slate-300">
                  {shopName(e.location)}
                </td>
                <td className="px-5 py-4 text-xs text-slate-400">
                  {new Date(e.created_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-5 py-4 text-right">
                  {confirming === e.id ? (
                    <span className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => remove(e.id)}
                        disabled={removing === e.id}
                        data-testid={`enquiry-delete-confirm-${i}`}
                        className="flex min-h-[34px] items-center gap-1.5 bg-red-500/90 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a0d12] hover:bg-red-400 disabled:opacity-60"
                      >
                        {removing === e.id && (
                          <Loader2 size={12} className="animate-spin" />
                        )}
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming(null)}
                        data-testid={`enquiry-delete-cancel-${i}`}
                        className="min-h-[34px] border border-white/12 px-3 font-cond text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 hover:text-slate-200"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirming(e.id)}
                      aria-label={`Delete enquiry from ${e.full_name}`}
                      data-testid={`enquiry-delete-${i}`}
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
    </div>
  );
};
