import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { m } from "framer-motion";
import {
  Lock,
  LogOut,
  Loader2,
  ArrowLeft,
  Users,
  Phone,
  Mail,
  RefreshCw,
} from "lucide-react";
import { useSeo } from "@/hooks/useSeo";
import { BRAND, LOCATIONS } from "@/data/site";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const TOKEN_KEY = "vault_admin_token";

const formatError = (detail) => {
  if (!detail) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => e?.msg || JSON.stringify(e)).join(" ");
  return String(detail.msg || detail);
};

export default function AdminLeads() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [leads, setLeads] = useState(null);

  useSeo({
    title: "Lead Inbox | The Vault Barber Co.",
    description: "Private admin area.",
  });

  const load = useCallback(async (t) => {
    setBusy(true);
    try {
      const res = await fetch(`${API}/admin/offer-leads`, {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (!res.ok) throw Object.assign(new Error("failed"), { status: res.status });
      const data = await res.json();
      setLeads(data.leads);
      setError("");
    } catch (e) {
      if (e.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setLeads(null);
        setError("Session expired. Please sign in again.");
      } else {
        setError(e.message || "Couldn't load leads.");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (token) load(token);
  }, [token, load]);

  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(formatError(data.detail));
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.message || "Sign in failed.");
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setLeads(null);
  };

  const shopName = (id) =>
    LOCATIONS.find((l) => l.id === id)?.label || id || " ";

  return (
    <div
      className="min-h-screen bg-[#0a0d12] pb-20"
      data-testid="admin-leads-page"
    >
      <header className="border-b border-white/[0.07] bg-[#0d1219]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 lg:h-20 lg:px-8">
          <Link
            to="/"
            data-testid="admin-back-home"
            className="flex items-center gap-3"
          >
            <img
              src={BRAND.logo}
              alt="The Vault Barber Co."
              width="44"
              height="44"
              className="h-10 w-10 object-contain"
            />
            <span className="font-display text-[11px] tracking-[0.2em] text-[#e9e2d3]">
              LEAD INBOX
              <span className="mt-1 block text-[8px] tracking-[0.34em] text-[#c5a059]">
                THE VAULT BARBER CO.
              </span>
            </span>
          </Link>

          {token && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => load(token)}
                data-testid="admin-refresh"
                className="flex h-10 w-10 items-center justify-center border border-white/12 text-slate-300 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
                aria-label="Refresh"
              >
                <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                onClick={logout}
                data-testid="admin-logout"
                className="flex min-h-[40px] items-center gap-2 border border-white/12 px-4 font-cond text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
              >
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-12 lg:px-8 lg:py-16">
        {!token ? (
          <m.form
            onSubmit={login}
            data-testid="admin-login-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="steel-panel grain mx-auto max-w-md p-7 sm:p-9"
          >
            <span className="flex h-11 w-11 items-center justify-center bg-[#c5a059] text-[#0a0d12]">
              <Lock size={18} />
            </span>
            <h1 className="mt-6 font-cond text-3xl font-extrabold uppercase leading-[0.92] text-[#f2ece0]">
              Shop sign in
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Private area. See everyone who claimed the 15% off first visit
              offer.
            </p>

            <div className="mt-7 space-y-2.5">
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                data-testid="admin-email-input"
                className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-500 focus:border-[#c5a059]"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                data-testid="admin-password-input"
                className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-500 focus:border-[#c5a059]"
              />
            </div>

            {error && (
              <p
                data-testid="admin-login-error"
                className="mt-4 text-[12px] text-red-400"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              data-testid="admin-login-submit"
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 bg-[#c5a059] font-cond text-[13px] font-bold uppercase tracking-[0.2em] text-[#0a0d12] transition-colors hover:bg-[#d8b46b] disabled:opacity-60"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              Sign in
            </button>

            <Link
              to="/"
              className="mt-6 flex items-center justify-center gap-2 font-cond text-[11px] uppercase tracking-[0.2em] text-slate-400 hover:text-[#d8b46b]"
            >
              <ArrowLeft size={12} /> Back to site
            </Link>
          </m.form>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <span className="label">15% off first visit</span>
                <h1 className="mt-3 font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0] sm:text-5xl">
                  Lead inbox
                </h1>
              </div>
              <div
                data-testid="leads-count"
                className="steel-panel flex items-center gap-4 p-5"
              >
                <Users size={18} className="text-[#c5a059]" />
                <div>
                  <p className="font-cond text-3xl font-extrabold leading-none text-[#c5a059]">
                    {leads ? leads.length : " "}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                    Offers claimed
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <p data-testid="admin-error" className="mt-6 text-sm text-red-400">
                {error}
              </p>
            )}

            {!leads && busy && (
              <p className="mt-10 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 size={15} className="animate-spin" /> Loading leads…
              </p>
            )}

            {leads && leads.length === 0 && (
              <p
                data-testid="leads-empty"
                className="steel-panel mt-10 p-8 text-sm text-slate-400"
              >
                No one has claimed the offer yet. Once a guest fills in the 15%
                off flyer on the site, they'll show up right here.
              </p>
            )}

            {leads && leads.length > 0 && (
              <div
                data-testid="leads-table"
                className="steel-panel mt-10 overflow-x-auto"
              >
                <table className="w-full min-w-[720px] text-left">
                  <thead>
                    <tr className="border-b border-white/[0.09]">
                      {["Name", "Phone", "Email", "Shop", "Code", "Claimed"].map(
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
                        <td className="px-5 py-4 text-xs text-slate-500">
                          {new Date(l.created_at).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
