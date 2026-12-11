import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const COMMERCIAL_TABS = [
  "All",
  "Plot",
  "Warehouse / Godown",
  "Showroom",
  "Office Space",
  "Studio",
  "Shop",
];

const STARTER_SPACES = [
  {
    _id: "comm-1",
    title: "Indiranagar 100ft Road High-Street Shop",
    propertyType: "Shop",
    city: "Bengaluru",
    address: "100 Feet Road, Indiranagar",
    bedrooms: 650,
    rentAmount: 78000,
    amenities: "Main Road Frontage, Power Backup, High Footfall",
    imageUrl: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1000&q=80",
    description: "650 sq.ft high-street retail shop ideal for retail, cafe, or boutique.",
  },
  {
    _id: "comm-2",
    title: "Koramangala Sound & Creative Studio",
    propertyType: "Studio",
    city: "Bengaluru",
    address: "4th Block, Koramangala",
    bedrooms: 1150,
    rentAmount: 55000,
    amenities: "Acoustic Treatment, High-Speed Fiber, Parking",
    imageUrl: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=80",
    description: "1,150 sq.ft commercial studio for media, shoots, podcasts, and creative teams.",
  },
  {
    _id: "comm-3",
    title: "Whitefield Tech Park Office Space",
    propertyType: "Office Space",
    city: "Bengaluru",
    address: "ITPL Main Road, Whitefield",
    bedrooms: 2400,
    rentAmount: 145000,
    amenities: "100% DG Backup, Central AC, Conference Room, Parking",
    imageUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80",
    description: "2,400 sq.ft commercial office space with cabins and workstations.",
  },
  {
    _id: "comm-4",
    title: "MG Road Glass-Front Brand Showroom",
    propertyType: "Showroom",
    city: "Bengaluru",
    address: "Mahatma Gandhi Road, Bengaluru",
    bedrooms: 1950,
    rentAmount: 210000,
    amenities: "Main Road Frontage, Lift Access, Fire NOC",
    imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80",
    description: "1,950 sq.ft commercial showroom with wide road frontage.",
  },
  {
    _id: "comm-5",
    title: "Peenya Industrial Warehouse / Godown",
    propertyType: "Warehouse / Godown",
    city: "Bengaluru",
    address: "Peenya Industrial Area Phase II",
    bedrooms: 6500,
    rentAmount: 110000,
    amenities: "32ft Ceiling, Truck Loading Dock, 24/7 Security",
    imageUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1000&q=80",
    description: "6,500 sq.ft warehouse / godown for storage and logistics.",
  },
  {
    _id: "comm-6",
    title: "Sarjapur Road Commercial Corner Plot",
    propertyType: "Plot",
    city: "Bengaluru",
    address: "Sarjapur Main Road, Bengaluru",
    bedrooms: 4200,
    rentAmount: 95000,
    amenities: "Corner Plot, 60ft Road, Boundary Wall",
    imageUrl: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80",
    description: "4,200 sq.ft commercial plot available for commercial lease.",
  },
];

const COMMERCIAL_WORDS = ["plot", "warehouse", "godown", "showroom", "office", "studio", "shop", "commercial"];
const isCommercialType = (p) => COMMERCIAL_WORDS.some((w) => (p?.propertyType || "").toLowerCase().includes(w));

export default function CommercialDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [dbProps, setDbProps] = useState([]);
  const [toast, setToast] = useState("");
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rentease_wishlist") || "[]");
    } catch {
      return [];
    }
  });
  const [previewSpace, setPreviewSpace] = useState(null);
  const [inspectSpace, setInspectSpace] = useState(null);
  const [visitDate, setVisitDate] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const fetchProps = useCallback(async () => {
    try {
      const res = await api.get("/properties");
      const list = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.properties) ? res.data.properties : [];
      setDbProps(list);
    } catch {}
  }, []);

  useEffect(() => {
    fetchProps();
  }, [fetchProps]);

  const toggleWishlist = (id) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("rentease_wishlist", JSON.stringify(next));
      return next;
    });
  };

  const allSpaces = useMemo(() => {
    const fromDb = dbProps.filter(isCommercialType);
    const titles = new Set(fromDb.map((d) => (d.title || "").toLowerCase()));
    return [...fromDb, ...STARTER_SPACES.filter((s) => !titles.has(s.title.toLowerCase()))];
  }, [dbProps]);

  const filtered = useMemo(() => {
    return allSpaces.filter((s) => {
      const raw = (s.propertyType || "").toLowerCase();
      if (activeTab !== "All") {
        const t = activeTab.toLowerCase();
        if (t === "warehouse / godown") {
          if (!raw.includes("warehouse") && !raw.includes("godown")) return false;
        } else if (t === "office space") {
          if (!raw.includes("office")) return false;
        } else if (raw !== t) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (s.title || "").toLowerCase().includes(q) ||
          (s.city || "").toLowerCase().includes(q) ||
          (s.propertyType || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allSpaces, activeTab, searchQuery]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!inspectSpace) return;
    try {
      if (!String(inspectSpace._id).startsWith("comm-")) {
        await api.post("/visits", { propertyId: inspectSpace._id, visitDate, timeSlot: "11:00 AM - 12:00 PM" });
      }
    } catch {}
    notify(`Site visit booked for ${inspectSpace.title} on ${visitDate}!`);
    setInspectSpace(null);
    setVisitDate("");
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f8fafc", color: "#061a40", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ background: "linear-gradient(90deg, #061a40 0%, #0d2b6b 100%)", color: "#fff", padding: "13px 24px", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: "1260px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div onClick={() => navigate("/")} style={{ display: "flex", alignItems: "center", gap: "9px", cursor: "pointer" }}>
            <div style={{ width: "32px", height: "32px", borderRadius: "9px", backgroundColor: "#facc15", color: "#061a40", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: "17px" }}>R</div>
            <span style={{ fontWeight: 900, fontSize: "19px" }}>Rent<span style={{ color: "#facc15" }}>Ease</span></span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button type="button" onClick={() => navigate("/tenant")} style={{ padding: "8px 14px", borderRadius: "999px", border: "1px solid rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.08)", color: "#fff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>Residential Portal</button>
            <button type="button" onClick={() => navigate("/admin")} style={{ padding: "8px 14px", borderRadius: "999px", border: "1px solid rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.08)", color: "#fff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>Owner Dashboard</button>
            <span style={{ padding: "8px 14px", borderRadius: "999px", backgroundColor: "#facc15", color: "#061a40", fontSize: "12px", fontWeight: 800 }}>Commercial Portal</span>
            <button type="button" onClick={logout} style={{ padding: "8px 15px", borderRadius: "999px", border: "none", backgroundColor: "#0a2463", color: "#fff", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>Logout</button>
          </div>
        </div>
      </header>

      <section style={{ background: "linear-gradient(135deg, #061a40 0%, #0d2b6b 100%)", color: "#fff", padding: "28px 24px 36px" }}>
        <div style={{ maxWidth: "1260px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "10.5px", fontWeight: 900, color: "#facc15", letterSpacing: "0.08em" }}>COMMERCIAL SPACES, STUDIOS, SHOPS & PLOTS</div>
              <h1 style={{ margin: "6px 0", fontSize: "30px", fontWeight: 900 }}>Welcome back, {user?.name || "Commercial Explorer"}</h1>
              <p style={{ margin: 0, fontSize: "13.5px", color: "rgba(255,255,255,0.78)" }}>Browse plots, warehouses/godowns, showrooms, office spaces, studios, and shops.</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <input type="text" placeholder="Search studio, shop, plot, showroom..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ padding: "10px 16px", borderRadius: "999px", border: "1px solid rgba(255,255,255,0.22)", backgroundColor: "rgba(255,255,255,0.1)", color: "#fff", fontSize: "12.5px", minWidth: "240px", outline: "none" }} />
              <span style={{ padding: "9px 15px", borderRadius: "999px", border: "1.5px solid #facc15", color: "#facc15", fontSize: "12px", fontWeight: 800 }}>♥ Wishlist ({wishlist.length})</span>
            </div>
          </div>

          <div style={{ marginTop: "20px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {COMMERCIAL_TABS.map((tab) => {
              const selected = activeTab === tab;
              return (
                <button key={tab} type="button" onClick={() => setActiveTab(tab)} style={{ padding: "8px 18px", borderRadius: "999px", border: selected ? "none" : "1px solid rgba(255,255,255,0.2)", backgroundColor: selected ? "#facc15" : "rgba(255,255,255,0.08)", color: selected ? "#061a40" : "#fff", fontSize: "12.5px", fontWeight: 800, cursor: "pointer" }}>
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main style={{ maxWidth: "1260px", margin: "0 auto", padding: "28px 24px 56px" }}>
        <h2 style={{ margin: "0 0 18px", fontSize: "20px", fontWeight: 900 }}>
          {activeTab === "All" ? "All Commercial Spaces" : activeTab} ({filtered.length})
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "20px" }}>
          {filtered.map((space) => {
            const liked = wishlist.includes(space._id);
            return (
              <div key={space._id} style={{ backgroundColor: "#fff", borderRadius: "18px", overflow: "hidden", border: "1.5px solid #fef08a", boxShadow: "0 10px 26px rgba(6, 26, 64, 0.06)", display: "flex", flexDirection: "column" }}>
                <div style={{ position: "relative", height: "195px" }}>
                  <img src={space.imageUrl || "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80"} alt={space.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <span style={{ position: "absolute", top: "12px", left: "12px", padding: "4px 10px", borderRadius: "999px", backgroundColor: "#061a40", color: "#facc15", fontSize: "10px", fontWeight: 900 }}>
                    {(space.propertyType || "COMMERCIAL").toUpperCase()}
                  </span>
                  <button type="button" onClick={() => toggleWishlist(space._id)} style={{ position: "absolute", top: "10px", right: "12px", width: "32px", height: "32px", borderRadius: "999px", border: "none", backgroundColor: "#fff", color: liked ? "#ef4444" : "#061a40", fontSize: "15px", fontWeight: 900, cursor: "pointer" }}>
                    {liked ? "♥" : "♡"}
                  </button>
                </div>

                <div style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: "11.5px", color: "#64748b", fontWeight: 700 }}>
                      {space.city} • {Number(space.bedrooms || 1200).toLocaleString("en-IN")} sq.ft
                    </div>
                    <h3 style={{ margin: "4px 0", fontSize: "16px", fontWeight: 900 }}>{space.title}</h3>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>{space.address}</div>
                  </div>

                  <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <div>
                      <span style={{ fontSize: "16px", fontWeight: 900 }}>₹{Number(space.rentAmount || 0).toLocaleString("en-IN")}</span>
                      <span style={{ fontSize: "11.5px", color: "#64748b" }}>/mo</span>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button type="button" onClick={() => setPreviewSpace(space)} style={{ padding: "7px 11px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#fff", fontSize: "11.5px", fontWeight: 800, cursor: "pointer" }}>3D View</button>
                      <button type="button" onClick={() => setInspectSpace(space)} style={{ padding: "7px 12px", borderRadius: "8px", border: "none", backgroundColor: "#061a40", color: "#facc15", fontSize: "11.5px", fontWeight: 800, cursor: "pointer" }}>Book Visit</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {toast && (
        <div style={{ position: "fixed", bottom: "24px", right: "24px", backgroundColor: "#061a40", color: "#facc15", padding: "12px 20px", borderRadius: "12px", fontWeight: 800, fontSize: "13px", border: "1.5px solid #facc15", zIndex: 120 }}>
          {toast}
        </div>
      )}

      {previewSpace && (
        <div onClick={() => setPreviewSpace(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(6, 26, 64, 0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", zIndex: 100 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: "#fff", borderRadius: "20px", maxWidth: "540px", width: "100%", padding: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 900 }}>{previewSpace.title}</h3>
              <button type="button" onClick={() => setPreviewSpace(null)} style={{ border: "none", background: "#f1f5f9", borderRadius: "8px", padding: "6px 10px", fontWeight: 800, cursor: "pointer" }}>✕</button>
            </div>
            <img src={previewSpace.imageUrl} alt={previewSpace.title} style={{ width: "100%", height: "230px", objectFit: "cover", borderRadius: "14px" }} />
            <p style={{ fontSize: "13px", color: "#334155", marginTop: "12px" }}>{previewSpace.description}</p>
            <div style={{ fontSize: "12px", fontWeight: 700, backgroundColor: "#f8fafc", padding: "10px 12px", borderRadius: "10px" }}>Features: {previewSpace.amenities}</div>
          </div>
        </div>
      )}

      {inspectSpace && (
        <div onClick={() => setInspectSpace(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(6, 26, 64, 0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", zIndex: 100 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: "#fff", borderRadius: "20px", maxWidth: "430px", width: "100%", padding: "22px" }}>
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 900 }}>Book Commercial Visit</h3>
            <p style={{ margin: "0 0 14px", fontSize: "12.5px", color: "#64748b" }}>{inspectSpace.title}</p>
            <form onSubmit={handleBook} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} required style={{ padding: "10px 12px", borderRadius: "10px", border: "1px solid #cbd5e1" }} />
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button type="submit" style={{ flex: 1, padding: "11px", borderRadius: "10px", border: "none", backgroundColor: "#061a40", color: "#facc15", fontWeight: 800, cursor: "pointer" }}>Confirm Visit</button>
                <button type="button" onClick={() => setInspectSpace(null)} style={{ padding: "11px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", backgroundColor: "#fff", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
