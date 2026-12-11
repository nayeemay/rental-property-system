import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Property3DStage from "../components/Property3DStage";

const TIME_SLOTS = [
  "10:00 AM - 11:00 AM",
  "12:00 PM - 01:00 PM",
  "02:00 PM - 03:00 PM",
  "04:30 PM - 05:30 PM",
];

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [property, setProperty] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Tour booking form state
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split("T")[0];
  });
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [submittingTour, setSubmittingTour] = useState(false);
  const [tourSuccess, setTourSuccess] = useState("");
  const [tourError, setTourError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPageError("");

    Promise.all([
      api.get(`/properties/${id}`),
      api.get(`/reviews/property/${id}`).catch(() => ({ data: [] })),
    ])
      .then(([propRes, revRes]) => {
        if (!active) return;
        setProperty(propRes.data?.property || propRes.data || null);
        setReviews(Array.isArray(revRes.data) ? revRes.data : []);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(err.response?.data?.message || "Could not load property details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleBookTour = async (e) => {
    e.preventDefault();
    setTourSuccess("");
    setTourError("");

    if (!user) {
      navigate("/login/tenant");
      return;
    }

    setSubmittingTour(true);
    try {
      await api.post("/visits", {
        propertyId: id,
        preferredDate,
        timeSlot,
        notes: notes.trim(),
      });
      setTourSuccess(
        `Tour request sent to the property owner for ${preferredDate} (${timeSlot}).`
      );
      setNotes("");
    } catch (err) {
      setTourError(
        err.response?.data?.message || "Could not submit your tour request. Please try again."
      );
    } finally {
      setSubmittingTour(false);
    }
  };

  const amenityList = Array.isArray(property?.amenities)
    ? property.amenities
    : typeof property?.amenities === "string"
    ? property.amenities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
    : ["Parking", "Wi-Fi", "24/7 Security"];

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "14px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            textDecoration: "none",
            color: "#0f172a",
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

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <Link
            to="/explore"
            style={{
              textDecoration: "none",
              color: "#334155",
              fontSize: "13px",
              fontWeight: 600,
              padding: "7px 14px",
              borderRadius: "999px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
            }}
          >
            ← Back to Explore
          </Link>

          {user ? (
            <>
              <Link
                to={user.role === "owner" ? "/owner" : user.role === "admin" ? "/admin" : "/tenant"}
                style={{
                  textDecoration: "none",
                  color: "#1d4ed8",
                  backgroundColor: "#dbeafe",
                  fontSize: "12px",
                  fontWeight: 700,
                  padding: "7px 14px",
                  borderRadius: "999px",
                }}
              >
                {user.name || "Dashboard"}
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login/tenant");
                }}
                style={{
                  padding: "8px 15px",
                  borderRadius: "999px",
                  border: "none",
                  backgroundColor: "#1d4ed8",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login/tenant"
              style={{
                textDecoration: "none",
                padding: "8px 16px",
                borderRadius: "999px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              Tenant Login
            </Link>
          )}
        </div>
      </header>

      <main style={{ maxWidth: "1160px", margin: "0 auto", padding: "28px 24px 64px" }}>
        {loading ? (
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "32px",
              border: "1px solid #e2e8f0",
              fontSize: "14px",
              color: "#64748b",
            }}
          >
            Loading residence and 3D stage...
          </div>
        ) : pageError || !property ? (
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "32px",
              border: "1px solid #fecaca",
              color: "#b91c1c",
            }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: "18px" }}>Property Unavailable</h2>
            <p style={{ margin: "0 0 16px", fontSize: "13px" }}>
              {pageError || "This property could not be found."}
            </p>
            <Link
              to="/explore"
              style={{
                display: "inline-block",
                textDecoration: "none",
                padding: "9px 16px",
                borderRadius: "10px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              Browse Available Homes
            </Link>
          </div>
        ) : (
          <>
            {/* Property Header Summary */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "16px",
                marginBottom: "22px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      backgroundColor: "#dbeafe",
                      color: "#1d4ed8",
                    }}
                  >
                    {property.propertyType || property.type || "Apartment"}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      backgroundColor: property.status === "Rented" ? "#fef3c7" : "#ecfdf5",
                      color: property.status === "Rented" ? "#b45309" : "#059669",
                    }}
                  >
                    {property.status || "Available"}
                  </span>
                  {averageRating && (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "4px 10px",
                        borderRadius: "999px",
                        backgroundColor: "#fef3c7",
                        color: "#b45309",
                      }}
                    >
                      ★ {averageRating} ({reviews.length} visit review
                      {reviews.length === 1 ? "" : "s"})
                    </span>
                  )}
                </div>

                <h1 style={{ margin: "10px 0 6px", fontSize: "26px", fontWeight: 800 }}>
                  {property.title}
                </h1>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  {property.address ? `${property.address}, ` : ""}
                  {property.city || "Bengaluru"} • {property.bedrooms || 2} BHK
                  {property.ownerId?.name ? ` • Listed by ${property.ownerId.name}` : ""}
                </p>
              </div>

              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "16px",
                  padding: "14px 20px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 24px rgba(15, 23, 42, 0.06)",
                  textAlign: "right",
                }}
              >
                <div style={{ fontSize: "24px", fontWeight: 800, color: "#1d4ed8" }}>
                  ₹{Number(property.rentAmount || 0).toLocaleString("en-IN")}
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>/mo</span>
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
                  Deposit: ₹
                  {Number(
                    property.depositAmount ?? Number(property.rentAmount || 0) * 2
                  ).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Main Grid: 3D Stage + Overview + Verified Reviews on Left, Tour Booking on Right */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                gap: "24px",
                alignItems: "start",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* 3D Interactive Stage */}
                <Property3DStage property={property} />

                {/* Description & Amenities */}
                <section
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "18px",
                    padding: "22px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
                  }}
                >
                  <h2 style={{ margin: "0 0 10px", fontSize: "17px", fontWeight: 800 }}>
                    About This Home
                  </h2>
                  <p
                    style={{
                      margin: "0 0 18px",
                      fontSize: "13px",
                      lineHeight: 1.6,
                      color: "#475569",
                    }}
                  >
                    {property.description ||
                      "Thoughtfully maintained residence in Bengaluru with natural light, convenient commute access, and verified owner support."}
                  </p>

                  <h3 style={{ margin: "0 0 10px", fontSize: "14px", fontWeight: 800 }}>
                    Amenities & Features
                  </h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {amenityList.map((item) => (
                      <span
                        key={item}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "999px",
                          backgroundColor: "#f1f5f9",
                          color: "#1e293b",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </section>

                {/* Verified Visitor Reviews */}
                <section
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "18px",
                    padding: "22px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
                  }}
                >
                  <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 800 }}>
                    Verified Visitor Reviews ({reviews.length})
                  </h2>

                  {reviews.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                      No visitor reviews yet. Tenants with an approved visit can leave a review from
                      their Tenant Portal.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {reviews.map((rev) => (
                        <div
                          key={rev._id}
                          style={{
                            padding: "12px 14px",
                            borderRadius: "12px",
                            backgroundColor: "#f8fafc",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "8px",
                              fontSize: "12px",
                            }}
                          >
                            <strong style={{ color: "#0f172a" }}>
                              {rev.tenantId?.name || "Verified Visitor"}
                            </strong>
                            <span style={{ fontWeight: 800, color: "#d97706" }}>
                              {"★".repeat(rev.rating)}
                              {"☆".repeat(5 - rev.rating)} ({rev.rating}/5)
                            </span>
                          </div>
                          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#334155" }}>
                            “{rev.comment}”
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Request a Tour Form */}
              <form
                onSubmit={handleBookTour}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "18px",
                  padding: "24px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 12px 28px rgba(15, 23, 42, 0.06)",
                  position: "sticky",
                  top: "82px",
                }}
              >
                <h2 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 800 }}>
                  Schedule a Property Tour
                </h2>
                <p style={{ margin: "0 0 16px", fontSize: "12px", color: "#64748b" }}>
                  Pick a date and time slot—your request goes directly to the property owner.
                </p>

                {tourSuccess && (
                  <div
                    style={{
                      marginBottom: "14px",
                      padding: "11px 14px",
                      borderRadius: "10px",
                      backgroundColor: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      color: "#065f46",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    {tourSuccess}
                  </div>
                )}

                {tourError && (
                  <div
                    style={{
                      marginBottom: "14px",
                      padding: "11px 14px",
                      borderRadius: "10px",
                      backgroundColor: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "#b91c1c",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    {tourError}
                  </div>
                )}

                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: "6px",
                    }}
                  >
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      fontSize: "13px",
                      color: "#0f172a",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: "6px",
                    }}
                  >
                    Time Slot
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      fontSize: "13px",
                      color: "#0f172a",
                      boxSizing: "border-box",
                    }}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: "6px",
                    }}
                  >
                    Message for Owner (optional)
                  </label>
                  <textarea
                    rows="3"
                    placeholder="Move-in timeline, parking questions, etc."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      fontSize: "13px",
                      color: "#0f172a",
                      resize: "vertical",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingTour || property.status === "Rented"}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: "10px",
                    border: "none",
                    background:
                      property.status === "Rented"
                        ? "#94a3b8"
                        : "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                    color: "#ffffff",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: property.status === "Rented" ? "not-allowed" : "pointer",
                    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.25)",
                  }}
                >
                  {property.status === "Rented"
                    ? "Currently Occupied"
                    : submittingTour
                    ? "Sending Request..."
                    : "Request a Tour"}
                </button>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}