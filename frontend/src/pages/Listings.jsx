import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80";

const getPropertyImage = (prop) => {
  if (prop?.imageUrl && typeof prop.imageUrl === "string" && prop.imageUrl.trim()) {
    return prop.imageUrl.trim();
  }
  if (Array.isArray(prop?.images) && prop.images.length > 0 && prop.images[0]) {
    return prop.images[0];
  }
  return FALLBACK_IMAGE;
};

const isSharedSpace = (type) =>
  ["hostel", "pg", "pg / co-living"].includes(String(type || "").toLowerCase());

const formatSpaceLabel = (prop) => {
  if (isSharedSpace(prop?.propertyType)) {
    return prop?.sharingType || "Shared";
  }
  return `${prop?.bedrooms || 1} BHK`;
};

const isApprovedForUsers = (prop) => {
  if (prop?.approvedByAdmin === false) return false;
  if (String(prop?.approvalStatus || "").toLowerCase() === "pending") return false;
  if (String(prop?.approvalStatus || "").toLowerCase() === "rejected") return false;
  return true;
};

export default function Listings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("All");
  const [propertyType, setPropertyType] = useState("All");

  // Booking Modal State
  const [bookingProperty, setBookingProperty] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    moveInDate: "",
    durationMonths: 6,
    occupants: 2,
    notes: "",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Visit Modal State
  const [visitProperty, setVisitProperty] = useState(null);
  const [visitForm, setVisitForm] = useState({
    visitDate: "",
    timeSlot: "10:00 AM - 11:00 AM",
    notes: "",
  });
  const [visitSubmitting, setVisitSubmitting] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  };

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await api.get("/properties");
      const raw = res.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.properties)
        ? raw.properties
        : [];
      setProperties(list.filter(isApprovedForUsers));
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Could not load properties. Please ensure the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookingProperty) return;
    setBookingSubmitting(true);
    try {
      await api.post("/visits", {
        propertyId: bookingProperty._id,
        visitDate: bookingForm.moveInDate,
        timeSlot: `Move-In Booking (${bookingForm.durationMonths} mos • ${bookingForm.occupants} guests)`,
        notes: bookingForm.notes,
        status: "Booking Requested",
      });

      showToast(`Booking request sent for ${bookingProperty.title}!`);
      setBookingProperty(null);
      setBookingForm({
        moveInDate: "",
        durationMonths: 6,
        occupants: 2,
        notes: "",
      });
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          "Please log in as a tenant first to book a property."
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    if (!visitProperty) return;
    setVisitSubmitting(true);
    try {
      await api.post("/visits", {
        propertyId: visitProperty._id,
        visitDate: visitForm.visitDate,
        timeSlot: visitForm.timeSlot,
        notes: visitForm.notes,
        status: "Pending",
      });

      showToast(`Visit scheduled for ${visitProperty.title}!`);
      setVisitProperty(null);
      setVisitForm({
        visitDate: "",
        timeSlot: "10:00 AM - 11:00 AM",
        notes: "",
      });
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          "Please log in to schedule a property visit."
      );
    } finally {
      setVisitSubmitting(false);
    }
  };

  const cities = [
    "All",
    ...Array.from(
      new Set(properties.map((p) => (p.city || "").trim()).filter(Boolean))
    ),
  ];

  const types = [
    "All",
    "Villa",
    "Apartment",
    "House",
    "Hostel",
    "PG / Co-living",
    "Plot",
    "Warehouse / Godown",
    "Showroom",
    "Office Space",
    "Studio",
  ];

  const filteredProperties = properties.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p.title || "").toLowerCase().includes(q) ||
      (p.city || "").toLowerCase().includes(q) ||
      (p.address || "").toLowerCase().includes(q);

    const matchesCity =
      city === "All" ||
      String(p.city || "").toLowerCase() === city.toLowerCase();

    const matchesType =
      propertyType === "All" ||
      String(p.propertyType || "").toLowerCase() === propertyType.toLowerCase();

    return matchesSearch && matchesCity && matchesType;
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top right, rgba(250, 204, 21, 0.12), transparent 36%), #f8fafc",
        color: "#061a40",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* HEADER */}
      <header
        style={{
          background: "linear-gradient(90deg, #061a40 0%, #0d2b6b 100%)",
          color: "#ffffff",
          padding: "13px 24px",
          position: "sticky",
          top: 0,
          zIndex: 60,
          boxShadow: "0 8px 24px rgba(6, 26, 64, 0.18)",
        }}
      >
        <div
          style={{
            maxWidth: "1360px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div
            onClick={() => navigate("/")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "9px",
                backgroundColor: "#facc15",
                color: "#061a40",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: "17px",
              }}
            >
              R
            </div>
            <span style={{ fontWeight: 900, fontSize: "19px" }}>
              Rent<span style={{ color: "#facc15" }}>Ease</span>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={() => navigate("/tenant")}
              style={{
                padding: "8px 15px",
                borderRadius: "999px",
                border: "none",
                backgroundColor: "#facc15",
                color: "#061a40",
                fontSize: "12px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Tenant Dashboard &amp; Rent
            </button>

            {user?.role === "admin" && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                style={{
                  padding: "8px 15px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.25)",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Admin Dashboard
              </button>
            )}

            {user?.role === "owner" && (
              <button
                type="button"
                onClick={() => navigate("/owner")}
                style={{
                  padding: "8px 15px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.25)",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Owner Dashboard
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={logout}
                style={{
                  padding: "8px 15px",
                  borderRadius: "999px",
                  border: "none",
                  backgroundColor: "#0a2463",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Logout
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                style={{
                  padding: "8px 15px",
                  borderRadius: "999px",
                  border: "none",
                  backgroundColor: "#ffffff",
                  color: "#061a40",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {toastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            backgroundColor: "#061a40",
            color: "#facc15",
            padding: "12px 20px",
            borderRadius: "12px",
            fontWeight: 800,
            fontSize: "13px",
            border: "1.5px solid #facc15",
            boxShadow: "0 18px 40px rgba(6, 26, 64, 0.35)",
            zIndex: 130,
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* CONTENT */}
      <div
        style={{
          maxWidth: "1360px",
          margin: "0 auto",
          padding: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 900 }}>
              Explore Properties &amp; Book Stay
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13.5px", color: "#64748b" }}>
              Book an approved Villa, Apartment, House, or Hostel directly,
              schedule a tour, or head to your Tenant Dashboard to pay rent.
            </p>
          </div>
          <div style={{ fontSize: "13px", fontWeight: 800, color: "#0a2463" }}>
            Showing {filteredProperties.length} of {properties.length} approved listings
          </div>
        </div>

        {/* FILTER BAR */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "18px",
            padding: "16px",
            border: "1px solid #e2e8f0",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
            marginBottom: "24px",
            boxShadow: "0 8px 20px rgba(6, 26, 64, 0.05)",
          }}
        >
          <input
            type="text"
            placeholder="Search by title, city, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
            }}
          />

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              backgroundColor: "#ffffff",
            }}
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Cities" : c}
              </option>
            ))}
          </select>

          <select
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              backgroundColor: "#ffffff",
            }}
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "All Property Types" : t}
              </option>
            ))}
          </select>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "12px",
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: "18px",
            }}
          >
            {errorMsg}
          </div>
        )}

        {loading ? (
          <p style={{ fontSize: "14px", color: "#64748b" }}>
            Loading properties...
          </p>
        ) : filteredProperties.length === 0 ? (
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "28px",
              border: "1px solid #e2e8f0",
              textAlign: "center",
              color: "#64748b",
            }}
          >
            No matching approved properties found. Try clearing your filters.
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
              gap: "20px",
            }}
          >
            {filteredProperties.map((prop) => (
              <div
                key={prop._id}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "18px",
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 24px rgba(6, 26, 64, 0.06)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <img
                    src={getPropertyImage(prop)}
                    alt={prop.title}
                    onError={(e) => {
                      if (e.currentTarget.src !== FALLBACK_IMAGE) {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }
                    }}
                    style={{
                      width: "100%",
                      height: "180px",
                      objectFit: "cover",
                      display: "block",
                      backgroundColor: "#e2e8f0",
                    }}
                  />

                  <div style={{ padding: "16px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          backgroundColor: "#fef9c3",
                          color: "#854d0e",
                          fontSize: "11px",
                          fontWeight: 800,
                        }}
                      >
                        {prop.propertyType || "Property"}
                      </span>
                      <span
                        style={{
                          fontWeight: 900,
                          fontSize: "15px",
                          color: "#061a40",
                        }}
                      >
                        ₹{Number(prop.rentAmount || 0).toLocaleString("en-IN")}
                        /mo
                      </span>
                    </div>

                    <h3
                      style={{
                        margin: "0 0 4px",
                        fontSize: "17px",
                        fontWeight: 900,
                        color: "#061a40",
                      }}
                    >
                      {prop.title}
                    </h3>

                    <p
                      style={{
                        margin: "0 0 10px",
                        fontSize: "12.5px",
                        color: "#64748b",
                      }}
                    >
                      {prop.address}, {prop.city} • {formatSpaceLabel(prop)}
                    </p>

                    {prop.description && (
                      <p
                        style={{
                          margin: "0 0 12px",
                          fontSize: "12.5px",
                          color: "#475569",
                          lineHeight: 1.45,
                        }}
                      >
                        {prop.description}
                      </p>
                    )}

                    <div
                      style={{
                        fontSize: "12px",
                        color: "#0a2463",
                        fontWeight: 700,
                      }}
                    >
                      Deposit: ₹
                      {Number(prop.depositAmount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    padding: "0 16px 16px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setVisitProperty(prop)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      color: "#061a40",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Schedule Visit
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookingProperty(prop)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: "10px",
                      border: "none",
                      background:
                        "linear-gradient(90deg, #061a40 0%, #1642b8 100%)",
                      color: "#facc15",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BOOK PROPERTY / VILLA MODAL */}
      {bookingProperty && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(6, 26, 64, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 110,
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "24px",
              maxWidth: "450px",
              width: "100%",
              border: "1.5px solid #facc15",
              boxShadow: "0 24px 60px rgba(6, 26, 64, 0.35)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 900 }}>
                Book {bookingProperty.title}
              </h3>
              <button
                type="button"
                onClick={() => setBookingProperty(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "18px",
                  fontWeight: 900,
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            <p
              style={{
                margin: "0 0 14px",
                fontSize: "12.5px",
                color: "#64748b",
              }}
            >
              {bookingProperty.propertyType} • {bookingProperty.city} •{" "}
              <strong>
                ₹
                {Number(bookingProperty.rentAmount || 0).toLocaleString("en-IN")}
                /mo
              </strong>
            </p>

            <form
              onSubmit={handleConfirmBooking}
              style={{ display: "flex", flexDirection: "column", gap: "11px" }}
            >
              <label
                style={{ fontSize: "12px", fontWeight: 800, color: "#061a40" }}
              >
                Move-In Date
                <input
                  type="date"
                  required
                  value={bookingForm.moveInDate}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      moveInDate: e.target.value,
                    })
                  }
                  style={{
                    width: "100%",
                    marginTop: "4px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                  }}
                />
              </label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#061a40",
                  }}
                >
                  Duration (Months)
                  <input
                    type="number"
                    min="1"
                    max="36"
                    value={bookingForm.durationMonths}
                    onChange={(e) =>
                      setBookingForm({
                        ...bookingForm,
                        durationMonths: Number(e.target.value),
                      })
                    }
                    style={{
                      width: "100%",
                      marginTop: "4px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </label>

                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#061a40",
                  }}
                >
                  Occupants
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={bookingForm.occupants}
                    onChange={(e) =>
                      setBookingForm({
                        ...bookingForm,
                        occupants: Number(e.target.value),
                      })
                    }
                    style={{
                      width: "100%",
                      marginTop: "4px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </label>
              </div>

              <textarea
                rows={2}
                placeholder="Notes for the owner (move-in timing, lease preference)..."
                value={bookingForm.notes}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, notes: e.target.value })
                }
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />

              <button
                type="submit"
                disabled={bookingSubmitting}
                style={{
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "none",
                  background:
                    "linear-gradient(90deg, #061a40 0%, #1642b8 100%)",
                  color: "#facc15",
                  fontSize: "13.5px",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {bookingSubmitting ? "Submitting..." : "Confirm Booking"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SCHEDULE VISIT MODAL */}
      {visitProperty && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(6, 26, 64, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 110,
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "24px",
              maxWidth: "420px",
              width: "100%",
              border: "1px solid #e2e8f0",
              boxShadow: "0 24px 60px rgba(6, 26, 64, 0.35)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 900 }}>
                Schedule Visit — {visitProperty.title}
              </h3>
              <button
                type="button"
                onClick={() => setVisitProperty(null)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "18px",
                  fontWeight: 900,
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleScheduleVisit}
              style={{ display: "flex", flexDirection: "column", gap: "11px" }}
            >
              <input
                type="date"
                required
                value={visitForm.visitDate}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, visitDate: e.target.value })
                }
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />

              <select
                value={visitForm.timeSlot}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, timeSlot: e.target.value })
                }
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  backgroundColor: "#ffffff",
                }}
              >
                <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                <option value="12:00 PM - 01:00 PM">12:00 PM - 01:00 PM</option>
                <option value="03:00 PM - 04:00 PM">03:00 PM - 04:00 PM</option>
                <option value="05:00 PM - 06:00 PM">05:00 PM - 06:00 PM</option>
              </select>

              <textarea
                rows={2}
                placeholder="Optional note..."
                value={visitForm.notes}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, notes: e.target.value })
                }
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />

              <button
                type="submit"
                disabled={visitSubmitting}
                style={{
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "none",
                  background:
                    "linear-gradient(90deg, #061a40 0%, #1642b8 100%)",
                  color: "#facc15",
                  fontSize: "13.5px",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {visitSubmitting ? "Scheduling..." : "Confirm Visit"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}