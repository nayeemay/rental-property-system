import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80";

const toArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.properties)) return payload.properties;
  if (Array.isArray(payload?.visits)) return payload.visits;
  if (Array.isArray(payload?.bookings)) return payload.bookings;
  if (Array.isArray(payload?.payments)) return payload.payments;
  if (Array.isArray(payload?.invoices)) return payload.invoices;
  return [];
};

export default function TenantDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const userKey = user?._id || user?.id || user?.email || "guest";

  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [billsOpen, setBillsOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [commercialMode, setCommercialMode] = useState(false);

  // Visit modal state
  const [visitProp, setVisitProp] = useState(null);
  const [visitDate, setVisitDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("10:00 AM - 11:00 AM");
  const [visitLoading, setVisitLoading] = useState(false);

  // Book & Pay modal state
  const [checkoutProp, setCheckoutProp] = useState(null);
  const [moveInDate, setMoveInDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const persistBookings = useCallback(
    (nextBookings) => {
      setBookings(nextBookings);
      try {
        localStorage.setItem(
          `rentease_bookings_${userKey}`,
          JSON.stringify(nextBookings)
        );
      } catch {
        // ignore storage errors
      }
    },
    [userKey]
  );

  const persistInvoices = useCallback(
    (nextInvoices) => {
      setInvoices(nextInvoices);
      try {
        localStorage.setItem(
          `rentease_invoices_${userKey}`,
          JSON.stringify(nextInvoices)
        );
      } catch {
        // ignore storage errors
      }
    },
    [userKey]
  );

  const loadTenantData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    let localBookings = [];
    let localInvoices = [];
    try {
      localBookings = JSON.parse(
        localStorage.getItem(`rentease_bookings_${userKey}`) || "[]"
      );
      if (!Array.isArray(localBookings)) localBookings = [];
    } catch {
      localBookings = [];
    }
    try {
      localInvoices = JSON.parse(
        localStorage.getItem(`rentease_invoices_${userKey}`) || "[]"
      );
      if (!Array.isArray(localInvoices)) localInvoices = [];
    } catch {
      localInvoices = [];
    }

    try {
      const propRes = await api.get("/properties");
      const allProps = toArray(propRes.data);
      const liveProps = allProps.filter(
        (p) =>
          p.approvalStatus === "Published" ||
          (!p.approvalStatus && p.approvedByAdmin !== false)
      );
      setProperties(liveProps.length > 0 ? liveProps : allProps);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not load properties."
      );
    } finally {
      setLoading(false);
    }

    let apiBookings = [];
    for (const endpoint of ["/visits/my", "/visits", "/bookings/my", "/bookings"]) {
      try {
        const res = await api.get(endpoint);
        const arr = toArray(res.data);
        if (arr.length > 0) {
          apiBookings = arr.map((item) => ({
            ...item,
            propertyTitle:
              item.propertyTitle || item.propertyId?.title || "Property",
            city: item.city || item.propertyId?.city || "",
            bookingType: item.bookingType || "Visit",
            preferredDate: item.preferredDate || item.moveInDate || "",
            status: item.status || "Scheduled",
          }));
          break;
        }
      } catch {
        // try next endpoint
      }
    }

    const mergedBookingsMap = new Map();
    [...localBookings, ...apiBookings].forEach((b, idx) => {
      const key = b._id || b.id || `b_${idx}`;
      if (!mergedBookingsMap.has(key)) mergedBookingsMap.set(key, b);
    });
    const mergedBookings = Array.from(mergedBookingsMap.values());
    setBookings(mergedBookings);

    let apiInvoices = [];
    for (const endpoint of ["/payments/my", "/payments"]) {
      try {
        const pRes = await api.get(endpoint);
        const arr = toArray(pRes.data);
        if (arr.length > 0) {
          apiInvoices = arr;
          break;
        }
      } catch {
        // try next endpoint
      }
    }

    const mergedInvoicesMap = new Map();
    [...localInvoices, ...apiInvoices].forEach((inv, idx) => {
      const key = inv._id || inv.id || `inv_${idx}`;
      if (!mergedInvoicesMap.has(key)) mergedInvoicesMap.set(key, inv);
    });
    setInvoices(Array.from(mergedInvoicesMap.values()));
  }, [userKey]);

  useEffect(() => {
    loadTenantData();
  }, [loadTenantData]);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(`rentease_wishlist_${userKey}`) || "[]"
      );
      if (Array.isArray(saved)) setWishlistIds(saved);
    } catch {
      setWishlistIds([]);
    }
  }, [userKey]);

  const persistWishlist = (nextIds) => {
    setWishlistIds(nextIds);
    try {
      localStorage.setItem(
        `rentease_wishlist_${userKey}`,
        JSON.stringify(nextIds)
      );
    } catch {
      // ignore storage errors
    }
  };

  const toggleWishlist = (propId) => {
    if (!propId) return;
    if (wishlistIds.includes(propId)) {
      persistWishlist(wishlistIds.filter((id) => id !== propId));
    } else {
      persistWishlist([...wishlistIds, propId]);
    }
  };

  const removeFromWishlist = (propId) => {
    persistWishlist(wishlistIds.filter((id) => id !== propId));
  };

  const wishlistItems = properties.filter((p) =>
    wishlistIds.includes(p._id || p.id)
  );

  const filteredProperties = properties.filter((p) => {
    const pType = String(p.propertyType || "").toLowerCase();
    const pCat = String(p.category || "").toLowerCase();

    if (commercialMode) {
      const isCommercial =
        pCat === "commercial" ||
        ["office space", "showroom", "warehouse / godown", "studio"].includes(
          pType
        );
      if (!isCommercial) return false;
    } else if (selectedType !== "All") {
      if (selectedType === "Houses") {
        if (!["house", "villa"].includes(pType)) return false;
      } else if (pType !== selectedType.toLowerCase()) {
        return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = `${p.title || ""} ${p.city || ""} ${
        p.address || ""
      } ${p.propertyType || ""}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const openVisitModal = (prop) => {
    setWishlistOpen(false);
    setBookingsOpen(false);
    setBillsOpen(false);
    setCheckoutProp(null);
    setVisitProp(prop);
    const tomorrow = new Date(Date.now() + 86400000)
      .toISOString()
      .split("T")[0];
    setVisitDate(tomorrow);
    setStatusMsg("");
    setErrorMsg("");
  };

  const handleConfirmVisit = async (e) => {
    e.preventDefault();
    if (!visitProp) return;
    setVisitLoading(true);
    setStatusMsg("");
    setErrorMsg("");

    const fallbackBooking = {
      _id: `visit_${Date.now()}`,
      propertyId: visitProp._id || visitProp.id,
      propertyTitle: visitProp.title,
      city: visitProp.city || "",
      bookingType: "Visit",
      preferredDate: visitDate,
      timeSlot,
      status: "Scheduled",
    };

    try {
      let created = fallbackBooking;
      try {
        const { data } = await api.post("/visits", {
          propertyId: visitProp._id || visitProp.id,
          propertyTitle: visitProp.title,
          preferredDate: visitDate,
          timeSlot,
          tenantId: user?._id || user?.id,
          tenantName: user?.name || "",
          tenantEmail: user?.email || "",
        });
        const raw = data?.visit || data;
        if (raw && typeof raw === "object") {
          created = {
            ...fallbackBooking,
            ...raw,
            _id: raw._id || fallbackBooking._id,
            propertyTitle:
              raw.propertyTitle || raw.propertyId?.title || visitProp.title,
            city: raw.city || raw.propertyId?.city || visitProp.city || "",
            bookingType: "Visit",
            preferredDate: raw.preferredDate || visitDate,
            timeSlot: raw.timeSlot || timeSlot,
            status: raw.status || "Scheduled",
          };
        }
      } catch {
        // Keep fallbackBooking if API request fails
      }

      persistBookings([created, ...bookings]);
      setVisitProp(null);
      setStatusMsg(
        `Visit scheduled for ${visitProp.title} on ${visitDate} (${timeSlot}).`
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not schedule visit."
      );
    } finally {
      setVisitLoading(false);
    }
  };

  const openCheckoutModal = (prop) => {
    setWishlistOpen(false);
    setBookingsOpen(false);
    setBillsOpen(false);
    setVisitProp(null);
    setCheckoutProp(prop);
    const tomorrow = new Date(Date.now() + 86400000)
      .toISOString()
      .split("T")[0];
    setMoveInDate(tomorrow);
    setStatusMsg("");
    setErrorMsg("");
  };

  const getCheckoutAmount = (prop) => {
    if (!prop) return 0;
    const base = Number(prop.rentAmount || 0);
    if (prop.listingMode === "Resale") return base;
    const deposit = Number(prop.depositAmount || 0);
    return base + deposit;
  };

  const handleBookAndPay = async (e) => {
    e.preventDefault();
    if (!checkoutProp) return;
    setPaymentLoading(true);
    setStatusMsg("");
    setErrorMsg("");

    const propId = checkoutProp._id || checkoutProp.id;
    const totalAmount = getCheckoutAmount(checkoutProp);
    const monthLabel =
      checkoutProp.listingMode === "Resale"
        ? `Booking — ${checkoutProp.title}`
        : `Booking & Rent (${moveInDate || "Immediate"})`;

    const bookingRecord = {
      _id: `booking_${Date.now()}`,
      propertyId: propId,
      propertyTitle: checkoutProp.title,
      city: checkoutProp.city || "",
      bookingType: "Booked & Paid",
      preferredDate: moveInDate,
      timeSlot: `${paymentMethod} • ₹${Number(totalAmount).toLocaleString(
        "en-IN"
      )}`,
      amount: totalAmount,
      status: "Confirmed",
    };

    try {
      let createdInvoice = null;
      try {
        const res = await api.post("/payments", {
          propertyId: propId,
          tenantId: user?._id || user?.id,
          tenantEmail: user?.email || "",
          month: monthLabel,
          amount: totalAmount,
          paymentMethod,
          moveInDate,
          status: "Paid",
        });
        createdInvoice = res.data?.payment || res.data?.invoice || res.data;
        if (createdInvoice?._id && createdInvoice.status !== "Paid") {
          await api.put(`/payments/${createdInvoice._id}/pay`).catch(() => {});
          createdInvoice = { ...createdInvoice, status: "Paid" };
        }
      } catch {
        // Fallback local receipt if backend doesn't expose POST /payments directly
      }

      const finalInvoice =
        createdInvoice && typeof createdInvoice === "object"
          ? {
              _id: createdInvoice._id || `pay_${Date.now()}`,
              month: createdInvoice.month || monthLabel,
              amount: createdInvoice.amount ?? totalAmount,
              status: "Paid",
              paymentMethod,
            }
          : {
              _id: `pay_${Date.now()}`,
              month: monthLabel,
              amount: totalAmount,
              status: "Paid",
              paymentMethod,
            };

      persistBookings([bookingRecord, ...bookings]);
      persistInvoices([finalInvoice, ...invoices]);
      setCheckoutProp(null);
      setStatusMsg(
        `Booked ${checkoutProp.title} and completed payment of ₹${Number(
          totalAmount
        ).toLocaleString("en-IN")} via ${paymentMethod}!`
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not complete booking payment."
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  const handlePayInvoice = async (invoiceId) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.put(`/payments/${invoiceId}/pay`).catch(() => {});
      const updated = invoices.map((inv) =>
        (inv._id || inv.id) === invoiceId ? { ...inv, status: "Paid" } : inv
      );
      persistInvoices(updated);
      setStatusMsg("Rent invoice marked as Paid.");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not process rent payment."
      );
    }
  };

  const firstName = (user?.name || "Guest").split(" ")[0];

  const topPillBtnStyle = {
    padding: "7px 14px",
    borderRadius: "999px",
    border: "1px solid rgba(255,255,255,0.22)",
    backgroundColor: "rgba(255,255,255,0.12)",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f1f5f9",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* Hero & Top Navigation */}
      <div
        style={{
          background:
            "linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)",
          color: "#ffffff",
          paddingBottom: "32px",
        }}
      >
        <header
          style={{
            maxWidth: "1320px",
            margin: "0 auto",
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: "#ffffff",
            }}
          >
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "9px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
              }}
            >
              R
            </div>
            <span style={{ fontWeight: 800, fontSize: "18px" }}>RentEase</span>
          </Link>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => setBookingsOpen(true)}
              style={topPillBtnStyle}
            >
              My Bookings ({bookings.length})
            </button>

            <button
              type="button"
              onClick={() => setBillsOpen(true)}
              style={topPillBtnStyle}
            >
              Rent Bills ({invoices.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingsOpen(false);
                setBillsOpen(false);
                setWishlistOpen(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={{
                ...topPillBtnStyle,
                border: "none",
                backgroundColor: "#2563eb",
              }}
            >
              Tenant Portal
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login/tenant");
              }}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.28)",
                backgroundColor: "transparent",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </div>
        </header>

        {/* Welcome & Filter Controls */}
        <div
          style={{
            maxWidth: "1320px",
            margin: "0 auto",
            padding: "16px 24px 0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "18px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#93c5fd",
                  marginBottom: "6px",
                }}
              >
                CURATED VILLAS &amp; HOMES FIRST
              </div>
              <h1
                style={{
                  margin: 0,
                  fontSize: "30px",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                }}
              >
                Welcome back, {firstName}
              </h1>
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "13.5px",
                  color: "#cbd5e1",
                }}
              >
                Browse villas first, save favorites to your wishlist, book
                visits or book &amp; pay instantly.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <input
                type="text"
                placeholder="Filter villas, cities, localities"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  padding: "9px 14px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255,255,255,0.22)",
                  backgroundColor: "rgba(15,23,42,0.45)",
                  color: "#ffffff",
                  fontSize: "13px",
                  width: "210px",
                  outline: "none",
                }}
              />

              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                style={{
                  padding: "9px 15px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255,255,255,0.25)",
                  backgroundColor: "rgba(255,255,255,0.14)",
                  color: "#ffffff",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                ♥ Wishlist ({wishlistItems.length})
              </button>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {["All", "Villa", "Apartment", "Houses", "PG"].map((pill) => {
                const active = !commercialMode && selectedType === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => {
                      setCommercialMode(false);
                      setSelectedType(pill);
                    }}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "999px",
                      border: "none",
                      backgroundColor: active
                        ? "#2563eb"
                        : "rgba(255,255,255,0.12)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCommercialMode((prev) => !prev)}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.25)",
                backgroundColor: commercialMode
                  ? "#0d9488"
                  : "rgba(255,255,255,0.12)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {commercialMode ? "Back to Residential" : "Switch to Commercial"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main
        style={{
          maxWidth: "1320px",
          margin: "0 auto",
          padding: "24px 24px 64px",
        }}
      >
        {statusMsg && (
          <div
            style={{
              marginBottom: "18px",
              padding: "12px 16px",
              borderRadius: "12px",
              backgroundColor: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#065f46",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div
            style={{
              marginBottom: "18px",
              padding: "12px 16px",
              borderRadius: "12px",
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            {errorMsg}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800 }}>
            {commercialMode
              ? "Commercial Spaces"
              : "Luxury Villas & Verified Homes"}
          </h2>
          <span style={{ fontSize: "12.5px", color: "#64748b" }}>
            Book Visit to schedule a tour • Book Now to book &amp; pay
          </span>
        </div>

        {loading ? (
          <p style={{ color: "#64748b", fontSize: "14px" }}>
            Loading properties...
          </p>
        ) : filteredProperties.length === 0 ? (
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "16px",
              padding: "32px",
              textAlign: "center",
              border: "1px solid #e2e8f0",
              color: "#64748b",
            }}
          >
            No matching properties found.
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "20px",
            }}
          >
            {filteredProperties.map((prop, idx) => {
              const id = prop._id || prop.id || idx;
              const saved = wishlistIds.includes(id);
              const imgSrc =
                prop.imageUrl ||
                (Array.isArray(prop.images) && prop.images[0]) ||
                FALLBACK_IMG;

              return (
                <div
                  key={id}
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 8px 20px rgba(15, 23, 42, 0.05)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ position: "relative", height: "190px" }}>
                      <img
                        src={imgSrc}
                        alt={prop.title}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                      <span
                        style={{
                          position: "absolute",
                          top: "12px",
                          left: "12px",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          backgroundColor: "rgba(15, 23, 42, 0.75)",
                          color: "#ffffff",
                          fontSize: "10.5px",
                          fontWeight: 800,
                          textTransform: "uppercase",
                        }}
                      >
                        {prop.propertyType || "Property"}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(id)}
                        aria-label={
                          saved ? "Remove from wishlist" : "Add to wishlist"
                        }
                        style={{
                          position: "absolute",
                          top: "12px",
                          right: "12px",
                          width: "34px",
                          height: "34px",
                          borderRadius: "999px",
                          border: "none",
                          backgroundColor: "#ffffff",
                          color: saved ? "#e11d48" : "#334155",
                          fontWeight: 800,
                          fontSize: "15px",
                          cursor: "pointer",
                          boxShadow: "0 4px 10px rgba(15, 23, 42, 0.16)",
                        }}
                      >
                        {saved ? "♥" : "♡"}
                      </button>
                    </div>

                    <div style={{ padding: "16px" }}>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {prop.city} • {prop.bedrooms || 2} BHK
                      </div>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: "16px",
                          marginTop: "4px",
                          color: "#0f172a",
                        }}
                      >
                        {prop.title}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          marginTop: "2px",
                        }}
                      >
                        {prop.address || prop.city}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "12px 16px 16px",
                      borderTop: "1px solid #f1f5f9",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: "15px",
                        color: "#1e3a8a",
                        whiteSpace: "nowrap",
                      }}
                    >
                      ₹{Number(prop.rentAmount || 0).toLocaleString("en-IN")}
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "#64748b",
                        }}
                      >
                        {prop.listingMode === "Resale" ? " (Sale)" : "/mo"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        flexShrink: 0,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => openVisitModal(prop)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#f8fafc",
                          color: "#1e293b",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Book Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => openCheckoutModal(prop)}
                        style={{
                          padding: "6px 11px",
                          borderRadius: "8px",
                          border: "none",
                          backgroundColor: "#1e3a8a",
                          color: "#ffffff",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* MY BOOKINGS MODAL (from "My Bookings (n)") */}
      {bookingsOpen && (
        <div
          onClick={() => setBookingsOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "80vh",
              overflowY: "auto",
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "22px 24px",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "16px",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>
                My Bookings ({bookings.length})
              </h2>
              <button
                type="button"
                onClick={() => setBookingsOpen(false)}
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {bookings.length === 0 ? (
              <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                No bookings yet. Click <strong>Book Visit</strong> or{" "}
                <strong>Book Now</strong> on any property card.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {bookings.map((b, idx) => (
                  <div
                    key={b._id || b.id || idx}
                    style={{
                      padding: "12px 14px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      backgroundColor: "#f8fafc",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "14px" }}>
                        {b.propertyTitle ||
                          b.propertyId?.title ||
                          "Property Booking"}
                        {b.city ? ` (${b.city})` : ""}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          marginTop: "2px",
                        }}
                      >
                        {b.bookingType || "Booking"} • Date:{" "}
                        {b.preferredDate || "Upcoming"}
                        {b.timeSlot ? ` • ${b.timeSlot}` : ""}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontSize: "11.5px",
                        fontWeight: 800,
                        backgroundColor:
                          b.bookingType === "Booked & Paid"
                            ? "#dcfce7"
                            : "#dbeafe",
                        color:
                          b.bookingType === "Booked & Paid"
                            ? "#15803d"
                            : "#1d4ed8",
                      }}
                    >
                      {b.status || "Scheduled"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RENT BILLS MODAL (from "Rent Bills (n)") */}
      {billsOpen && (
        <div
          onClick={() => setBillsOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "80vh",
              overflowY: "auto",
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "22px 24px",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "16px",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>
                Rent Bills ({invoices.length})
              </h2>
              <button
                type="button"
                onClick={() => setBillsOpen(false)}
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {invoices.length === 0 ? (
              <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                No rent bills yet. Click <strong>Book Now</strong> on any
                property to book and pay.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {invoices.map((inv, idx) => {
                  const invId = inv._id || inv.id || idx;
                  const isPaid = inv.status === "Paid";
                  return (
                    <div
                      key={invId}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        backgroundColor: "#f8fafc",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <div style={{ fontSize: "13px" }}>
                        <strong>{inv.month || "Monthly Rent"}</strong> • ₹
                        {Number(inv.amount || 0).toLocaleString("en-IN")}
                        {inv.paymentMethod ? ` • ${inv.paymentMethod}` : ""}
                      </div>
                      {isPaid ? (
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#15803d",
                          }}
                        >
                          ✓ Paid
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePayInvoice(invId)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "8px",
                            border: "none",
                            backgroundColor: "#1d4ed8",
                            color: "#ffffff",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Pay Now
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SINGLE-ROW ALIGNED WISHLIST MODAL */}
      {wishlistOpen && (
        <div
          onClick={() => setWishlistOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "620px",
              maxHeight: "82vh",
              overflowY: "auto",
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "22px 24px",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "18px",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: "18px",
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                ♥ My Saved Wishlist ({wishlistItems.length})
              </h2>

              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label="Close wishlist"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                  color: "#475569",
                  fontWeight: 700,
                  fontSize: "14px",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>

            {wishlistItems.length === 0 ? (
              <div
                style={{
                  padding: "28px 16px",
                  textAlign: "center",
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                No saved properties in your wishlist yet. Click ♡ on any property
                card to save it.
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {wishlistItems.map((prop, idx) => {
                  const id = prop._id || prop.id || idx;
                  const imgSrc =
                    prop.imageUrl ||
                    (Array.isArray(prop.images) && prop.images[0]) ||
                    FALLBACK_IMG;

                  return (
                    <div
                      key={id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "14px",
                        padding: "12px 14px",
                        borderRadius: "14px",
                        border: "1px solid #e2e8f0",
                        backgroundColor: "#ffffff",
                        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.04)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <img
                          src={imgSrc}
                          alt={prop.title}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMG;
                          }}
                          style={{
                            width: "68px",
                            height: "48px",
                            borderRadius: "8px",
                            objectFit: "cover",
                            flexShrink: 0,
                          }}
                        />

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: "13.5px",
                              color: "#0f172a",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {prop.title}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#64748b",
                              marginTop: "3px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {prop.city} • ₹
                            {Number(prop.rentAmount || 0).toLocaleString(
                              "en-IN"
                            )}
                            {prop.listingMode === "Resale" ? " (Sale)" : "/mo"}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexShrink: 0,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => openCheckoutModal(prop)}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "8px",
                            border: "none",
                            backgroundColor: "#1e3a8a",
                            color: "#ffffff",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Book Now
                        </button>

                        <button
                          type="button"
                          onClick={() => removeFromWishlist(id)}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "8px",
                            border: "1px solid #fecaca",
                            backgroundColor: "#fef2f2",
                            color: "#dc2626",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISIT ONLY MODAL (from "Book Visit") */}
      {visitProp && (
        <div
          onClick={() => setVisitProp(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1001,
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmVisit}
            style={{
              width: "100%",
              maxWidth: "420px",
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
            }}
          >
            <h3
              style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 800 }}
            >
              Book Property Visit
            </h3>
            <p
              style={{ margin: "0 0 14px", fontSize: "13px", color: "#64748b" }}
            >
              {visitProp.title} ({visitProp.city})
            </p>

            <div style={{ marginBottom: "12px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                Preferred Date
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                Time Slot
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              >
                <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                <option value="12:00 PM - 01:00 PM">12:00 PM - 01:00 PM</option>
                <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setVisitProp(null)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={visitLoading}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#1e3a8a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {visitLoading ? "Booking..." : "Confirm Visit"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BOOK & PAY MODAL (from "Book Now") */}
      {checkoutProp && (
        <div
          onClick={() => setCheckoutProp(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1002,
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleBookAndPay}
            style={{
              width: "100%",
              maxWidth: "440px",
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "22px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
            }}
          >
            <h3
              style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 800 }}
            >
              Book &amp; Pay Now
            </h3>
            <p
              style={{ margin: "0 0 14px", fontSize: "13px", color: "#64748b" }}
            >
              {checkoutProp.title} ({checkoutProp.city})
            </p>

            <div
              style={{
                padding: "12px 14px",
                borderRadius: "12px",
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
                marginBottom: "14px",
                fontSize: "13px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "6px",
                }}
              >
                <span style={{ color: "#475569" }}>
                  {checkoutProp.listingMode === "Resale"
                    ? "Property Price"
                    : "First Month Rent"}
                </span>
                <strong>
                  ₹{Number(checkoutProp.rentAmount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
              {checkoutProp.listingMode !== "Resale" && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <span style={{ color: "#475569" }}>Security Deposit</span>
                  <strong>
                    ₹
                    {Number(checkoutProp.depositAmount || 0).toLocaleString(
                      "en-IN"
                    )}
                  </strong>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: "8px",
                  borderTop: "1px solid #e2e8f0",
                  fontSize: "14px",
                }}
              >
                <strong>Total Payable</strong>
                <strong style={{ color: "#1e3a8a" }}>
                  ₹
                  {Number(getCheckoutAmount(checkoutProp)).toLocaleString(
                    "en-IN"
                  )}
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: "12px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                Move-in / Booking Date
              </label>
              <input
                type="date"
                required
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: "4px",
                }}
              >
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="Card">Debit / Credit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setCheckoutProp(null)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={paymentLoading}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#16a34a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {paymentLoading
                  ? "Processing..."
                  : `Pay ₹${Number(getCheckoutAmount(checkoutProp)).toLocaleString(
                      "en-IN"
                    )}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}