import { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { role: roleParam } = useParams();
  const { login } = useAuth();

  const resolveInitialRole = () => {
    if (roleParam === "admin" || location.pathname.includes("admin")) {
      return "admin";
    }
    if (roleParam === "owner" || location.pathname.includes("owner")) {
      return "owner";
    }
    return "tenant";
  };

  const [role, setRole] = useState(resolveInitialRole);
  const [authMode, setAuthMode] = useState("signin"); // "signin" | "signup"
  const [propertyCategory, setPropertyCategory] = useState("Residential"); // "Residential" | "Commercial"
  const [intent, setIntent] = useState("Rent");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (roleParam === "admin") {
      setRole("admin");
    } else if (roleParam === "owner") {
      setRole("owner");
    } else if (roleParam === "tenant" || roleParam === "user") {
      setRole("tenant");
    }
  }, [roleParam]);

  useEffect(() => {
    setIntent(propertyCategory === "Commercial" ? "Lease / Rent" : "Rent");
  }, [propertyCategory]);

  const intentOptions =
    propertyCategory === "Commercial"
      ? ["Lease / Rent", "Buy", "Co-Working"]
      : ["Rent", "Sell", "PG/Co-living"];

  const routeAfterAuth = (userData) => {
    const backendRole = String(userData?.role || "").toLowerCase();
    const effectiveRole =
      role === "admin" || backendRole === "admin"
        ? "admin"
        : role === "owner" || backendRole === "owner"
        ? "owner"
        : "tenant";

    if (effectiveRole === "admin") {
      navigate("/admin", { state: { category: propertyCategory, intent } });
      return;
    }
    if (effectiveRole === "owner") {
      navigate("/owner", { state: { category: propertyCategory, intent } });
      return;
    }
    if (propertyCategory === "Commercial") {
      navigate("/commercial", { state: { category: propertyCategory, intent } });
      return;
    }
    navigate("/tenant", { state: { category: propertyCategory, intent } });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      localStorage.setItem("rentease_portal_category", propertyCategory);
      localStorage.setItem("rentease_portal_intent", intent);

      if (authMode === "signup") {
        const res = await api.post("/auth/register", {
          name: name.trim() || email.split("@")[0],
          email: email.trim(),
          password,
          phone: phone.trim(),
          role,
        });
        const token = res.data?.token;
        const userData = {
          ...(res.data?.user || {
            name: name.trim() || email.split("@")[0],
            email: email.trim(),
          }),
          role,
        };
        if (login) login(userData, token);
        if (token) localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(userData));

        routeAfterAuth(userData);
      } else {
        const res = await api.post("/auth/login", {
          email: email.trim(),
          password,
        });
        const token = res.data?.token;
        const userData = {
          ...(res.data?.user || {
            name: email.split("@")[0],
            email: email.trim(),
          }),
          role: res.data?.user?.role || role,
        };
        if (login) login(userData, token);
        if (token) localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(userData));

        routeAfterAuth(userData);
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Authentication failed. Check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const portalBadgeText =
    role === "admin"
      ? "ADMIN PORTAL"
      : role === "owner"
      ? "OWNER PORTAL"
      : `${propertyCategory.toUpperCase()} USER PORTAL`;

  const submitButtonLabel =
    authMode === "signup"
      ? `Create ${
          role === "admin"
            ? "Admin"
            : role === "owner"
            ? "Owner"
            : propertyCategory
        } Account`
      : `Sign In to ${
          role === "admin"
            ? "Admin Dashboard"
            : role === "owner"
            ? "Owner Dashboard"
            : `${propertyCategory} Portal`
        }`;

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#061a40",
      }}
    >
      {/* TOP NAVY HERO BANNER */}
      <div
        style={{
          background: "linear-gradient(135deg, #061a40 0%, #0d2b6b 100%)",
          color: "#ffffff",
          padding: "20px 24px 56px",
        }}
      >
        <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
          {/* Brand Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "28px",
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

            <button
              type="button"
              onClick={() => navigate("/")}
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
              ← Back to Home
            </button>
          </div>

          <span
            style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: "999px",
              backgroundColor: "rgba(250, 204, 21, 0.16)",
              color: "#facc15",
              fontSize: "10.5px",
              fontWeight: 900,
              letterSpacing: "0.08em",
              marginBottom: "10px",
            }}
          >
            {portalBadgeText}
          </span>

          <h1
            style={{
              margin: 0,
              fontSize: "34px",
              fontWeight: 900,
              lineHeight: 1.18,
            }}
          >
            {propertyCategory === "Commercial" ? (
              <>
                Find &amp; lease your next commercial space with{" "}
                <span
                  style={{
                    color: "#facc15",
                    borderBottom: "3px solid #facc15",
                  }}
                >
                  RentEase
                </span>
              </>
            ) : (
              <>
                Find &amp; book your next rental home with{" "}
                <span
                  style={{
                    color: "#facc15",
                    borderBottom: "3px solid #facc15",
                  }}
                >
                  RentEase
                </span>
              </>
            )}
          </h1>

          <div
            style={{
              display: "flex",
              gap: "18px",
              flexWrap: "wrap",
              marginTop: "14px",
              fontSize: "12.5px",
              color: "rgba(255,255,255,0.88)",
              fontWeight: 600,
            }}
          >
            {propertyCategory === "Commercial" ? (
              <>
                <span>✓ Offices, showrooms &amp; warehouses</span>
                <span>✓ Plots, shops &amp; commercial studios</span>
                <span>✓ Instant site inspection booking</span>
              </>
            ) : (
              <>
                <span>✓ Villas &amp; verified homes first</span>
                <span>✓ Save favorites to wishlist</span>
                <span>✓ Instant tour booking &amp; reviews</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN AUTH SECTION */}
      <div
        style={{
          maxWidth: "1180px",
          margin: "-24px auto 48px",
          padding: "0 24px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "28px",
          alignItems: "start",
        }}
      >
        {/* LEFT INFO COLUMN */}
        <div style={{ paddingTop: "32px" }}>
          <h2 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: 900 }}>
            Why should you explore with us
          </h2>

          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              overflow: "hidden",
              border: "1px solid #e2e8f0",
              boxShadow: "0 12px 30px rgba(6, 26, 64, 0.06)",
            }}
          >
            <img
              src={
                propertyCategory === "Commercial"
                  ? "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80"
                  : "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80"
              }
              alt="RentEase Showcase"
              style={{
                width: "100%",
                height: "210px",
                objectFit: "cover",
                display: "block",
              }}
            />
            <div style={{ padding: "18px 20px", textAlign: "center" }}>
              <div style={{ fontSize: "16px", fontWeight: 900 }}>
                {propertyCategory === "Commercial"
                  ? "Verified commercial spaces & plots"
                  : "Verified villas & rental homes"}
              </div>
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "12.5px",
                  color: "#64748b",
                  lineHeight: 1.5,
                }}
              >
                {propertyCategory === "Commercial"
                  ? "Discover plots, warehouses, showrooms, office spaces, studios, and shops with instant site inspection booking."
                  : "Discover curated villas, apartments, houses, and PGs with wishlist saving and instant tour booking."}
              </p>
            </div>
          </div>

          <h3
            style={{
              margin: "24px 0 12px",
              fontSize: "18px",
              fontWeight: 900,
            }}
          >
            How it works
          </h3>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "10px" }}
          >
            <div
              style={{
                backgroundColor: "#ffffff",
                padding: "14px 16px",
                borderRadius: "14px",
                border: "1px solid #e2e8f0",
                display: "flex",
                gap: "12px",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "999px",
                  backgroundColor: "#061a40",
                  color: "#facc15",
                  fontWeight: 900,
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                1
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: "13.5px" }}>
                  {propertyCategory === "Commercial"
                    ? "Browse plots, warehouses & offices"
                    : "Browse curated villas & homes first"}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Filter by property category or city and save favorites to
                  your wishlist.
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "#ffffff",
                padding: "14px 16px",
                borderRadius: "14px",
                border: "1px solid #e2e8f0",
                display: "flex",
                gap: "12px",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "999px",
                  backgroundColor: "#061a40",
                  color: "#facc15",
                  fontWeight: 900,
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                2
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: "13.5px" }}>
                  {propertyCategory === "Commercial"
                    ? "Book instant site inspections"
                    : "Book instant house visits"}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Choose your preferred visit date and time slot directly from
                  the portal.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT AUTH CARD */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "22px",
            padding: "24px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 18px 42px rgba(6, 26, 64, 0.1)",
          }}
        >
          {/* 3-Role Switcher: Admin | Owner | User */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "8px",
              marginBottom: "14px",
            }}
          >
            {[
              { id: "admin", label: "Admin" },
              { id: "owner", label: "Owner" },
              { id: "tenant", label: "User" },
            ].map((r) => {
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  style={{
                    padding: "9px 10px",
                    borderRadius: "10px",
                    border: active ? "1.5px solid #061a40" : "1px solid #e2e8f0",
                    backgroundColor: active ? "#facc15" : "#f1f5f9",
                    color: "#061a40",
                    fontWeight: 900,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              padding: "9px 12px",
              borderRadius: "10px",
              backgroundColor: "#fefce8",
              border: "1px solid #fef08a",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "11.5px",
              fontWeight: 700,
              marginBottom: "14px",
            }}
          >
            <span>
              {role === "admin"
                ? "Approve owner properties & manage owners/users"
                : role === "owner"
                ? "Submit properties for admin approval & track listings"
                : propertyCategory === "Commercial"
                ? "Access plots, warehouses, showrooms & offices"
                : "Access villas, wishlist & instant tour booking"}
            </span>
            <span
              style={{
                padding: "2px 8px",
                borderRadius: "999px",
                backgroundColor: "#facc15",
                fontWeight: 900,
                fontSize: "10px",
              }}
            >
              FREE
            </span>
          </div>

          {/* Sign In / Create Account Tabs */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              borderBottom: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <button
              type="button"
              onClick={() => setAuthMode("signin")}
              style={{
                padding: "10px",
                border: "none",
                borderBottom:
                  authMode === "signin"
                    ? "2.5px solid #061a40"
                    : "2.5px solid transparent",
                backgroundColor: "transparent",
                fontWeight: 800,
                fontSize: "13px",
                color: authMode === "signin" ? "#061a40" : "#64748b",
                cursor: "pointer",
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              style={{
                padding: "10px",
                border: "none",
                borderBottom:
                  authMode === "signup"
                    ? "2.5px solid #061a40"
                    : "2.5px solid transparent",
                backgroundColor: "transparent",
                fontWeight: 800,
                fontSize: "13px",
                color: authMode === "signup" ? "#061a40" : "#64748b",
                cursor: "pointer",
              }}
            >
              Create Account
            </button>
          </div>

          {/* Property Type: Residential vs Commercial */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize: "11.5px",
                fontWeight: 800,
                marginBottom: "6px",
              }}
            >
              Property Type
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
              }}
            >
              {["Residential", "Commercial"].map((cat) => {
                const active = propertyCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPropertyCategory(cat)}
                    style={{
                      padding: "9px 12px",
                      borderRadius: "999px",
                      border: active ? "none" : "1px solid #cbd5e1",
                      backgroundColor: active ? "#061a40" : "#ffffff",
                      color: active ? "#ffffff" : "#061a40",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Intent Pills */}
          <div style={{ marginBottom: "14px" }}>
            <div
              style={{
                fontSize: "11.5px",
                fontWeight: 800,
                marginBottom: "6px",
              }}
            >
              You&apos;re looking to...
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {intentOptions.map((opt) => {
                const active = intent === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setIntent(opt)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "999px",
                      border: active
                        ? "1.5px solid #061a40"
                        : "1px solid #cbd5e1",
                      backgroundColor: active ? "#fef9c3" : "#ffffff",
                      color: "#061a40",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: "12px",
                fontWeight: 700,
                marginBottom: "12px",
              }}
            >
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "11px" }}
          >
            {authMode === "signup" && (
              <>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11.5px",
                      fontWeight: 800,
                      marginBottom: "4px",
                    }}
                  >
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11.5px",
                      fontWeight: 800,
                      marginBottom: "4px",
                    }}
                  >
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>
              </>
            )}

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  marginBottom: "4px",
                }}
              >
                Email Address
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  marginBottom: "4px",
                }}
              >
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: "4px",
                padding: "12px 16px",
                borderRadius: "10px",
                border: "none",
                backgroundColor: "#facc15",
                color: "#061a40",
                fontSize: "13.5px",
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              {loading ? "Please wait..." : submitButtonLabel}
            </button>
          </form>

          <p
            style={{
              margin: "14px 0 0",
              textAlign: "center",
              fontSize: "12px",
              color: "#64748b",
            }}
          >
            {authMode === "signin" ? (
              <>
                Don&apos;t have an account?{" "}
                <span
                  onClick={() => setAuthMode("signup")}
                  style={{
                    color: "#061a40",
                    fontWeight: 800,
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Create Account
                </span>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <span
                  onClick={() => setAuthMode("signin")}
                  style={{
                    color: "#061a40",
                    fontWeight: 800,
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Sign In
                </span>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}