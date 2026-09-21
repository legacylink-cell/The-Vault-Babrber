import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "@/pages/Landing";
import LocationPage from "@/pages/LocationPage";
import AdminLeads from "@/pages/AdminLeads";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/argyle" element={<LocationPage slug="argyle" />} />
        <Route path="/lantana" element={<LocationPage slug="lantana" />} />
        <Route path="/admin/leads" element={<AdminLeads />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </BrowserRouter>
  );
}
