import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LazyMotion, domAnimation } from "framer-motion";
import Landing from "@/pages/Landing";

const LocationPage = lazy(() => import("@/pages/LocationPage"));
const AdminLeads = lazy(() => import("@/pages/AdminLeads"));

const Fallback = () => <div className="min-h-screen bg-[#0a0d12]" />;

export default function App() {
  return (
    <LazyMotion features={domAnimation}>
      <BrowserRouter>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/argyle" element={<LocationPage slug="argyle" />} />
            <Route path="/lantana" element={<LocationPage slug="lantana" />} />
            <Route path="/admin/leads" element={<AdminLeads />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LazyMotion>
  );
}
