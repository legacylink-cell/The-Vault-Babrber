import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { m } from "framer-motion";
import {
  Lock,
  Loader2,
  LogOut,
  RefreshCw,
  ArrowLeft,
  BarChart3,
  Inbox,
  CalendarCheck,
  MessageSquare,
  Scissors,
} from "lucide-react";
import { BRAND } from "@/data/site";
import { Dashboard } from "@/components/admin/Dashboard";
import { LeadsTable } from "@/components/admin/LeadsTable";
import { BookingsTable } from "@/components/admin/BookingsTable";
import { BookingModeSwitch } from "@/components/admin/BookingModeSwitch";
import { EnquiriesTable } from "@/components/admin/EnquiriesTable";
import { ApplicationsTable } from "@/components/admin/ApplicationsTable";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const TOKEN_KEY = "vault_admin_token";

const formatError = (detail) => {
  if (!detail) return "";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg || "").join(" ");
  return detail.msg || "Something went wrong.";
};

export default function AdminPortal({ tab = "dashboard" }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [view, setView] = useState(tab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [leads, setLeads] = useState(null);
  const [bookings, setBookings] = useState(null);
  const [bookingMode, setBookingMode] = useState(null);
  const [enquiries, setEnquiries] = useState(null);
  const [applications, setApplications] = useState(null);
  const [stats, setStats] = useState(null);
  const [days, setDays] = useState(30);

  const load = useCallback(
    async (t, range) => {
      setBusy(true);
      try {
        const opts = { headers: { Authorization: `Bearer ${t}` } };
        const [leadRes, statRes, bookRes, modeRes, enqRes, appRes] =
          await Promise.all([
            fetch(`${API}/admin/offer-leads`, opts),
            fetch(`${API}/admin/analytics?days=${range}`, opts),
            fetch(`${API}/admin/bookings`, opts),
            fetch(`${API}/booking/mode`),
            fetch(`${API}/admin/enquiries`, opts),
            fetch(`${API}/admin/applications`, opts),
          ]);
        if (leadRes.status === 401 || statRes.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setError("Session expired. Please sign in again.");
          return;
        }
        if (!leadRes.ok || !statRes.ok || !bookRes.ok)
          throw new Error("Couldn't load data.");
        const [leadData, statData, bookData] = await Promise.all([
          leadRes.json(),
          statRes.json(),
          bookRes.json(),
        ]);
        setLeads(leadData.leads);
        setStats(statData);
        setBookings(bookData.bookings);
        if (modeRes.ok) setBookingMode(await modeRes.json());
        if (enqRes.ok) setEnquiries((await enqRes.json()).enquiries);
        if (appRes.ok) setApplications((await appRes.json()).applications);
        setError("");
      } catch (e) {
        setError(e.message || "Couldn't load data.");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (token) load(token, days);
  }, [token, days, load]);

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

  const expireSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setError("Session expired. Please sign in again.");
  };

  const removeLead = async (id) => {
    const res = await fetch(`${API}/admin/offer-leads/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't delete that lead. Try refreshing.");
      return;
    }
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setError("");
  };

  const setBookingStatus = async (id, status) => {
    const res = await fetch(`${API}/admin/bookings/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't update that booking.");
      return;
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status } : b)),
    );
    setError("");
  };

  const removeBooking = async (id) => {
    const res = await fetch(`${API}/admin/bookings/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't delete that booking.");
      return;
    }
    setBookings((prev) => prev.filter((b) => b.id !== id));
    setError("");
  };

  const removeEnquiry = async (id) => {
    const res = await fetch(`${API}/admin/enquiries/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't delete that call-back request.");
      return;
    }
    setEnquiries((prev) => prev.filter((e) => e.id !== id));
    setError("");
  };

  const removeApplication = async (id) => {
    const res = await fetch(`${API}/admin/applications/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't delete that application.");
      return;
    }
    setApplications((prev) => prev.filter((a) => a.id !== id));
    setError("");
  };

  const changeBookingMode = async (mode) => {
    const res = await fetch(`${API}/admin/booking-mode`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ mode }),
    });
    if (res.status === 401) return expireSession();
    if (!res.ok) {
      setError("Couldn't change the booking mode.");
      return;
    }
    setBookingMode(await res.json());
    sessionStorage.removeItem("vault_booking_mode");
    setError("");
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setLeads(null);
    setBookings(null);
    setStats(null);
  };

  const tabs = [
    { id: "dashboard", label: "Dashboard", Icon: BarChart3 },
    { id: "leads", label: "Leads", Icon: Inbox },
    { id: "bookings", label: "Bookings", Icon: CalendarCheck },
    { id: "enquiries", label: "Call backs", Icon: MessageSquare },
    { id: "applications", label: "Barbers", Icon: Scissors },
  ];

  return (
    <div className="min-h-screen bg-[#0a0d12] pb-20" data-testid="admin-portal">
      <header className="border-b border-white/[0.07] bg-[#0d1219]">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 lg:h-20 lg:px-8">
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
              SHOP PORTAL
              <span className="mt-1 block text-[8px] tracking-[0.34em] text-[#c5a059]">
                THE VAULT BARBER CO.
              </span>
            </span>
          </Link>

          {token && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => load(token, days)}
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

        {token && (
          <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-5 [-ms-overflow-style:none] [scrollbar-width:none] lg:px-8 [&::-webkit-scrollbar]:hidden">
            {tabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                data-testid={`admin-tab-${id}`}
                className={`-mb-px flex min-h-[46px] items-center gap-2 border-b-2 px-4 font-cond text-[12px] font-bold uppercase tracking-[0.16em] transition-colors ${
                  view === id
                    ? "border-[#c5a059] text-[#e2cf9e]"
                    : "border-transparent text-slate-400 hover:text-[#d8b46b]"
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1280px] px-5 py-12 lg:px-8 lg:py-16">
        {!token ? (
          <m.form
            onSubmit={login}
            data-testid="admin-login-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="steel-panel grain mx-auto max-w-md p-7 sm:p-9"
          >
            <span className="flex h-11 w-11 items-center justify-center bg-[#c5a059] text-[#0a0d12]">
              <Lock size={18} />
            </span>
            <h1 className="mt-6 font-cond text-3xl font-extrabold uppercase leading-[0.92] text-[#f2ece0]">
              Shop sign in
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Private area. Site statistics and everyone who claimed the 15% off
              first visit offer.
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
            {error && (
              <p data-testid="admin-error" className="mb-6 text-sm text-red-400">
                {error}
              </p>
            )}

            {!stats && busy && (
              <p className="flex items-center gap-2 text-sm text-slate-400">
                <Loader2 size={15} className="animate-spin" /> Loading your
                numbers...
              </p>
            )}

            {view === "dashboard" && stats && (
              <Dashboard data={stats} days={days} onDays={setDays} />
            )}
            {view === "leads" && leads && (
              <LeadsTable leads={leads} onDelete={removeLead} />
            )}
            {view === "bookings" && bookings && (
              <>
                <BookingModeSwitch
                  state={bookingMode}
                  onChange={changeBookingMode}
                />
                <div className="mt-6">
                  <BookingsTable
                    bookings={bookings}
                    onStatus={setBookingStatus}
                    onDelete={removeBooking}
                  />
                </div>
              </>
            )}
            {view === "enquiries" && enquiries && (
              <EnquiriesTable enquiries={enquiries} onDelete={removeEnquiry} />
            )}
            {view === "applications" && applications && (
              <ApplicationsTable
                applications={applications}
                onDelete={removeApplication}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
