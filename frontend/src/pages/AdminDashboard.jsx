import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const toArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.properties)) return payload.properties;
  if (Array.isArray(payload?.users)) return payload.users;
  if (Array.isArray(payload?.visits)) return payload.visits;
  return [];
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("approvals");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [consoleMode, setConsoleMode] = useState(false);

  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [visits, setVisits] = useState([]);

  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [propRes, usersRes, visitsRes] = await Promise.allSettled([
        api.get("/properties/admin/all"),
        api.get("/admin/users"),
        api.get("/visits"),
      ]);

      if (propRes.status === "fulfilled") {
        setProperties(toArray(propRes.value.data));
      } else {
        const fallbackProps = await api
          .get("/properties", { params: { includePending: "true" } })
          .catch(() => null);
        if (fallbackProps) setProperties(toArray(fallbackProps.data));
      }

      if (usersRes.status === "fulfilled") {
        setUsers(toArray(usersRes.value.data));
      }

      if (visitsRes.status === "fulfilled") {
        setVisits(toArray(visitsRes.value.data));
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Failed to load admin dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (activeTab === "payments") {
      setActiveTab("approvals");
    }
  }, [activeTab]);

  const pendingProperties = properties.filter(
    (p) =>
      p.approvalStatus === "Pending" ||
      p.status === "Pending" ||
      (p.approvedByAdmin === false && p.approvalStatus !== "Rejected")
  );

  const ownersCount = users.filter(
    (u) => String(u.role || "").toLowerCase() === "owner"
  ).length;
  const tenantsCount = Math.max(users.length - ownersCount, 0);

  const handleApproval = async (propId, nextStatus) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      const endpoint =
        nextStatus === "Published"
          ? `/properties/${propId}/approve`
          : `/properties/${propId}/reject`;
      const { data } = await api.put(endpoint);

      setProperties((prev) =>
        prev.map((p) => ((p._id || p.id) === propId ? data : p))
      );
      setStatusMsg(
        nextStatus === "Published"
          ? "Property approved! The owner can now click 'Publish Live to Users' in their Owner Dashboard."
          : "Property marked as Rejected."
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not update property approval."
      );
    }
  };

  const handleDeleteProperty = async (propId) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.delete(`/properties/${propId}`);
      setProperties((prev) => prev.filter((p) => (p._id || p.id) !== propId));
      setStatusMsg("Property removed.");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not delete property."
      );
    }
  };

  const navItems = [
    {
      id: "approvals",
      label: "Property Approvals",
      count: pendingProperties.length,
    },
    {
      id: "properties",
      label: "Manage Properties",
      count: properties.length,
    },
    {
      id: "users",
      label: "Owners & Users",
      count: users.length,
    },
    {
      id: "visits",
      label: "Visit Requests",
      count: visits.length,
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#eef2f8",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* Top Header Bar */}
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "12px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle sidebar"
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              color: "#334155",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ≡
          </button>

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
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#1d4ed8",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
              }}
            >
              R
            </div>
            <span style={{ fontWeight: 800, fontSize: "17px" }}>RentEase</span>
          </Link>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("approvals")}
            style={{
              padding: "7px 13px",
              borderRadius: "999px",
              border: "1px solid #bfdbfe",
              backgroundColor: "#eff6ff",
              color: "#1d4ed8",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Pending Approvals ({pendingProperties.length})
          </button>

          <Link
            to="/tenant"
            style={{
              padding: "7px 13px",
              borderRadius: "999px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#f8fafc",
              color: "#1e293b",
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Explore Properties
          </Link>

          <button
            type="button"
            onClick={() => setConsoleMode((prev) => !prev)}
            style={{
              padding: "7px 13px",
              borderRadius: "999px",
              border: "none",
              backgroundColor: "#1e3a8a",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {consoleMode ? "Standard Admin" : "3D Admin Console"}
          </button>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login/admin");
            }}
            style={{
              padding: "7px 13px",
              borderRadius: "999px",
              border: "none",
              backgroundColor: "#0f172a",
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

      {/* Body Layout */}
      <div
        style={{
          maxWidth: "1360px",
          margin: "0 auto",
          padding: "24px",
          display: "flex",
          alignItems: "flex-start",
          gap: "24px",
          flexWrap: "wrap",
        }}
      >
        {/* Left Sidebar */}
        {sidebarOpen && (
          <aside
            style={{
              width: "260px",
              flexShrink: 0,
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "16px",
              border: "1px solid #e2e8f0",
              boxShadow: consoleMode
                ? "0 18px 36px rgba(30, 58, 138, 0.16)"
                : "0 8px 20px rgba(15, 23, 42, 0.05)",
            }}
          >
            {/* Admin Profile Card */}
            <div
              style={{
                background: "linear-gradient(135deg, #1e40af 0%, #1d4ed8 100%)",
                color: "#ffffff",
                borderRadius: "16px",
                padding: "16px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#bfdbfe",
                  marginBottom: "6px",
                }}
              >
                3D ADMIN STAGE
              </div>
              <div style={{ fontWeight: 800, fontSize: "15px" }}>
                {user?.name || "Nayeema Banu"}
              </div>
              <div
                style={{
                  fontSize: "11.5px",
                  color: "#dbeafe",
                  marginTop: "2px",
                  wordBreak: "break-all",
                }}
              >
                {user?.email || "nayeemabanu04@gmail.com"}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  marginTop: "14px",
                  paddingTop: "12px",
                  borderTop: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: "14px" }}>
                    {ownersCount}
                  </div>
                  <div style={{ fontSize: "11px", color: "#bfdbfe" }}>
                    Owners
                  </div>
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: "14px" }}>
                    {tenantsCount}
                  </div>
                  <div style={{ fontSize: "11px", color: "#bfdbfe" }}>
                    Users
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav
              style={{ display: "flex", flexDirection: "column", gap: "6px" }}
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      borderRadius: "12px",
                      border: "none",
                      backgroundColor: isActive ? "#1d4ed8" : "transparent",
                      color: isActive ? "#ffffff" : "#1e293b",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span>{item.label}</span>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        color: isActive ? "#ffffff" : "#1d4ed8",
                      }}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        {/* Main Panel */}
        <main style={{ flex: 1, minWidth: "300px" }}>
          {statusMsg && (
            <div
              style={{
                marginBottom: "14px",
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
                marginBottom: "14px",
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
              backgroundColor: "#ffffff",
              borderRadius: "18px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.04)",
            }}
          >
            {loading ? (
              <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
                Loading admin records...
              </p>
            ) : activeTab === "approvals" ? (
              <div>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: "18px",
                    fontWeight: 800,
                  }}
                >
                  Property Approvals ({pendingProperties.length})
                </h2>
                <p
                  style={{
                    margin: "0 0 16px",
                    fontSize: "13px",
                    color: "#64748b",
                  }}
                >
                  Review and approve or reject pending property listings.
                </p>

                {pendingProperties.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                    No pending property approvals right now.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {pendingProperties.map((prop, idx) => {
                      const id = prop._id || prop.id || idx;
                      return (
                        <div
                          key={id}
                          style={{
                            padding: "12px 14px",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            backgroundColor: "#f8fafc",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "14px" }}>
                              {prop.title}
                            </div>
                            <div
                              style={{ fontSize: "12px", color: "#64748b" }}
                            >
                              {prop.city} • {prop.propertyType || "Property"} • ₹
                              {Number(prop.rentAmount || 0).toLocaleString(
                                "en-IN"
                              )}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              onClick={() => handleApproval(id, "Published")}
                              style={{
                                padding: "6px 12px",
                                borderRadius: "8px",
                                border: "none",
                                backgroundColor: "#16a34a",
                                color: "#ffffff",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproval(id, "Rejected")}
                              style={{
                                padding: "6px 12px",
                                borderRadius: "8px",
                                border: "1px solid #fecaca",
                                backgroundColor: "#fef2f2",
                                color: "#dc2626",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : activeTab === "properties" ? (
              <div>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: "18px",
                    fontWeight: 800,
                  }}
                >
                  Manage Properties ({properties.length})
                </h2>
                <p
                  style={{
                    margin: "0 0 16px",
                    fontSize: "13px",
                    color: "#64748b",
                  }}
                >
                  All property listings across the platform.
                </p>

                {properties.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                    No properties found.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {properties.map((prop, idx) => {
                      const id = prop._id || prop.id || idx;
                      return (
                        <div
                          key={id}
                          style={{
                            padding: "12px 14px",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            backgroundColor: "#f8fafc",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "14px" }}>
                              {prop.title}
                            </div>
                            <div
                              style={{ fontSize: "12px", color: "#64748b" }}
                            >
                              {prop.city} •{" "}
                              {prop.approvalStatus || "Published"} • ₹
                              {Number(prop.rentAmount || 0).toLocaleString(
                                "en-IN"
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(id)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "8px",
                              border: "1px solid #fecaca",
                              backgroundColor: "#fef2f2",
                              color: "#dc2626",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : activeTab === "users" ? (
              <div>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: "18px",
                    fontWeight: 800,
                  }}
                >
                  Owners &amp; Users ({users.length})
                </h2>
                <p
                  style={{
                    margin: "0 0 16px",
                    fontSize: "13px",
                    color: "#64748b",
                  }}
                >
                  Registered property owners and tenants.
                </p>

                {users.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                    No users found.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {users.map((u, idx) => (
                      <div
                        key={u._id || u.id || idx}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "14px" }}>
                            {u.name || "User"}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            {u.email || "No email"}
                          </div>
                        </div>
                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: "999px",
                            fontSize: "11.5px",
                            fontWeight: 700,
                            backgroundColor: "#dbeafe",
                            color: "#1d4ed8",
                            textTransform: "capitalize",
                          }}
                        >
                          {u.role || "tenant"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: "18px",
                    fontWeight: 800,
                  }}
                >
                  Visit Requests ({visits.length})
                </h2>
                <p
                  style={{
                    margin: "0 0 16px",
                    fontSize: "13px",
                    color: "#64748b",
                  }}
                >
                  Scheduled property tour requests.
                </p>

                {visits.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
                    No visit requests found.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {visits.map((v, idx) => (
                      <div
                        key={v._id || v.id || idx}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "14px" }}>
                            {v.propertyTitle ||
                              v.propertyId?.title ||
                              "Property Visit"}
                          </div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>
                            {v.preferredDate || "Upcoming"} •{" "}
                            {v.timeSlot || "10:00 AM - 11:00 AM"}
                          </div>
                        </div>
                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: "999px",
                            fontSize: "11.5px",
                            fontWeight: 700,
                            backgroundColor: "#e0f2fe",
                            color: "#0369a1",
                          }}
                        >
                          {v.status || "Scheduled"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}