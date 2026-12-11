import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import HomeExplore from "./pages/HomeExplore";
import Listings from "./pages/Listings";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PropertyDetails from "./pages/PropertyDetails";
import TenantDashboard from "./pages/TenantDashboard";
import CommercialDashboard from "./pages/CommercialDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import OwnerDashboard from "./pages/OwnerDashboard";
import Contact from "./pages/Contact";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* 3D Home Page */}
          <Route path="/" element={<HomeExplore />} />
          <Route path="/explore" element={<HomeExplore />} />

          {/* Dedicated Listings & Contact Pages */}
          <Route path="/listings" element={<Listings />} />
          <Route path="/contact" element={<Contact />} />

          {/* Split-Screen Auth Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/login/:role" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Property Details & 3 Role Dashboards (Admin, Owner, User/Tenant) */}
          <Route path="/properties/:id" element={<PropertyDetails />} />
          <Route path="/property/:id" element={<PropertyDetails />} />
          <Route path="/tenant" element={<TenantDashboard />} />
          <Route path="/commercial" element={<CommercialDashboard />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />

          {/* Fallback to 3D Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}