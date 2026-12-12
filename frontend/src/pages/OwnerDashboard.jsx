import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function Tilt3DCard({
  children,
  style = {},
  maxTiltX = 5,
  maxTiltY = 7,
  lift = -3,
}) {
  const [transform, setTransform] = useState(
    "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)"
  );

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTransform(
      `perspective(1000px) rotateX(${(-y * maxTiltX).toFixed(2)}deg) rotateY(${(
        x * maxTiltY
      ).toFixed(2)}deg) translateY(${lift}px)`
    );
  };

  const handleMouseLeave = () => {
    setTransform(
      "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)"
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transformStyle: "preserve-3d",
        willChange: "transform",
        transition: "transform 0.18s ease-out",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80";

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.users)) return payload.users;
  if (Array.isArray(payload?.properties)) return payload.properties;
  if (Array.isArray(payload?.visits)) return payload.visits;
  if (Array.isArray(payload?.payments)) return payload.payments;
  if (Array.isArray(payload?.invoices)) return payload.invoices;
  if (Array.isArray(payload?.reviews)) return payload.reviews;
  return [];
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const fullListingFormRef = useRef(null);
  const livePropertiesRef = useRef(null);
  const pendingSectionRef = useRef(null);
  const readySectionRef = useRef(null);

  const [activeNav, setActiveNav] = useState("properties");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [allOwnerProps, setAllOwnerProps] = useState([]);
  const [usersDirectory, setUsersDirectory] = useState([]);
  const [visits, setVisits] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loadingData, setLoadingData] = useState(true);

  // Direct contact modal / composer state (no admin needed)
  const [contactTarget, setContactTarget] = useState(null);
  const [contactSubject, setContactSubject] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactHistory, setContactHistory] = useState([]);

  // Quick ad setup state
  const [quickName, setQuickName] = useState(user?.name || "");
  const [quickEmail, setQuickEmail] = useState(user?.email || "");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickCity, setQuickCity] = useState("Bengaluru");
  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [categoryTab, setCategoryTab] = useState("Residential");
  const [adType, setAdType] = useState("Rent");

  // Full property form state
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [bedrooms, setBedrooms] = useState(2);
  const [address, setAddress] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [propertyType, setPropertyType] = useState("Apartment");
  const [amenities, setAmenities] = useState("Parking, Wi-Fi, 24/7 Security");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Assign tenant & invoice state
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [tenantEmail, setTenantEmail] = useState("");
  const [billingMonth, setBillingMonth] = useState("December 2026");
  const [customAmount, setCustomAmount] = useState("");
  const [assigning, setAssigning] = useState(false);

  const isResaleMode = adType === "Resale";

  useEffect(() => {
    if (user?.name && !quickName) setQuickName(user.name);
    if (user?.email && !quickEmail) setQuickEmail(user.email);
  }, [user, quickName, quickEmail]);

  const refreshVisitsAndPayments = useCallback(async () => {
    try {
      const visitRes = await api.get("/visits/owner");
      setVisits(extractList(visitRes.data));
    } catch {
      // ignore
    }

    try {
      const payRes = await api.get("/payments");
      setInvoices(extractList(payRes.data));
    } catch {
      // ignore if endpoint is restricted by role
    }
  }, []);

  const loadOwnerWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const propRes = await api.get("/properties/owner/my", {
        params: {
          ownerId: user?._id || user?.id,
          ownerEmail: user?.email,
        },
      });
      const list = extractList(propRes.data);
      setAllOwnerProps(list);
      const published = list.filter(
        (p) =>
          p.approvalStatus === "Published" ||
          (!p.approvalStatus && p.approvedByAdmin !== false)
      );
      if (published.length > 0) {
        setSelectedPropertyId((prev) => prev || published[0]._id);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not load your properties."
      );
    } finally {
      setLoadingData(false);
    }

    try {
      const usersRes = await api.get("/admin/users");
      const usersList = extractList(usersRes.data);
      if (usersList.length > 0) setUsersDirectory(usersList);
    } catch {
      // If not authorized for /admin/users, managedUsers still builds from visits/invoices
    }

    await refreshVisitsAndPayments();

    try {
      const revRes = await api.get("/reviews/owner");
      setReviews(extractList(revRes.data));
    } catch {
      // ignore
    }
  }, [user, refreshVisitsAndPayments]);

  useEffect(() => {
    loadOwnerWorkspace();
  }, [loadOwnerWorkspace]);

  const scrollToSection = (ref) => {
    setTimeout(() => {
      ref.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 40);
  };

  const handleSidebarSelect = (navId) => {
    setActiveNav(navId);
    if (navId === "properties") {
      scrollToSection(livePropertiesRef);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (navId === "visits" || navId === "billing") {
        refreshVisitsAndPayments();
      }
    }
  };

  const pendingProps = allOwnerProps.filter(
    (p) => p.approvalStatus === "Pending"
  );
  const readyToPublishProps = allOwnerProps.filter(
    (p) => p.approvalStatus === "Approved_By_Admin"
  );
  const publishedProps = allOwnerProps.filter(
    (p) =>
      p.approvalStatus === "Published" ||
      (!p.approvalStatus && p.approvedByAdmin !== false)
  );
  const rejectedProps = allOwnerProps.filter(
    (p) => p.approvalStatus === "Rejected"
  );

  const handleStatusBadgeClick = (bucket) => {
    setErrorMsg("");
    setActiveNav("properties");
    if (bucket === "pending") {
      if (pendingProps.length === 0) {
        setStatusMsg("No properties are currently pending admin approval.");
        return;
      }
      scrollToSection(pendingSectionRef);
    } else if (bucket === "ready") {
      if (readyToPublishProps.length === 0) {
        setStatusMsg(
          "No properties are ready to publish yet. Once Admin approves a listing, it appears here."
        );
        return;
      }
      scrollToSection(readySectionRef);
    } else if (bucket === "live") {
      scrollToSection(livePropertiesRef);
    }
  };

  const managedUsers = (() => {
    const map = new Map();
    const currentEmail = String(user?.email || "").toLowerCase();

    usersDirectory
      .filter((u) => {
        const role = String(u.role || "user").toLowerCase();
        const email = String(u.email || "").toLowerCase();
        return role !== "admin" && email !== currentEmail;
      })
      .forEach((u) => {
        const key = String(u.email || u._id || "").toLowerCase();
        if (!key) return;
        map.set(key, {
          id: u._id || key,
          name: u.name || "Platform User",
          email: u.email || "",
          phone: u.phone || "",
          role: u.role || "User",
          source: "Account",
        });
      });

    visits.forEach((v) => {
      const email = v.tenantId?.email || v.tenantEmail || "";
      const name = v.tenantId?.name || v.tenantName || "Visitor";
      const key = String(email || v._id).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: v.tenantId?._id || v._id,
          name,
          email,
          phone: v.tenantId?.phone || v.phone || "",
          role: "Visit Request User",
          source: v.propertyId?.title || "Visit Inquiry",
        });
      }
    });

    invoices.forEach((inv) => {
      const email = inv.tenantEmail || inv.tenantId?.email || "";
      const name = inv.tenantId?.name || email || "Tenant";
      const key = String(email || inv._id).toLowerCase();
      if (!map.has(key) && email) {
        map.set(key, {
          id: inv.tenantId?._id || inv._id,
          name,
          email,
          phone: inv.tenantId?.phone || "",
          role: "Assigned Tenant",
          source: inv.month || "Rent Invoice",
        });
      }
    });

    return Array.from(map.values());
  })();

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImageUrl(dataUrl);
      setStatusMsg(`Selected image: ${file.name}`);
    } catch (err) {
      setErrorMsg(err.message || "Could not read selected image file.");
    }
  };

  const openDirectContact = (person) => {
    setContactTarget(person);
    setContactSubject(`Regarding your property inquiry — ${person.name}`);
    setContactMessage("");
  };

  const handleSendDirectMessage = (e) => {
    e.preventDefault();
    if (!contactTarget || !contactMessage.trim()) return;

    const entry = {
      id: Date.now(),
      toName: contactTarget.name,
      toEmail: contactTarget.email,
      subject: contactSubject.trim() || "Direct Owner Message",
      message: contactMessage.trim(),
      sentAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setContactHistory((prev) => [entry, ...prev]);
    setStatusMsg(
      `Direct message logged for ${contactTarget.name} (${
        contactTarget.email || "no email"
      }) — no admin approval required.`
    );
    setContactMessage("");
  };

  const handleSelectAdType = (typeOpt) => {
    setAdType(typeOpt);
    if (typeOpt === "Resale") {
      setDepositAmount("");
    }
  };

  const handleStartGuidedAd = (e) => {
    e.preventDefault();
    setErrorMsg("");

    const chosenCity = quickCity || "Bengaluru";
    setCity(chosenCity);

    let mappedType = "Apartment";
    const nextBedrooms = adType === "PG/Hostel" ? 1 : Number(bedrooms) || 2;
    if (adType === "PG/Hostel") {
      mappedType = "PG";
      setBedrooms(1);
    } else if (categoryTab === "Commercial") {
      mappedType = "Studio";
    }
    setPropertyType(mappedType);

    if (adType === "Resale") {
      setDepositAmount("");
    }

    setTitle(
      adType === "PG/Hostel"
        ? `Verified PG / Hostel in ${chosenCity}`
        : `${nextBedrooms} BHK ${mappedType} for ${adType} in ${chosenCity}`
    );

    const meta = [
      quickName ? `Owner: ${quickName}` : "",
      quickPhone ? `Phone: +91 ${quickPhone}` : "",
      whatsappUpdates ? "WhatsApp alerts active" : "",
    ]
      .filter(Boolean)
      .join(" • ");

    setDescription(
      `${categoryTab} (${adType}) listing in ${chosenCity}.${
        meta ? ` [${meta}]` : ""
      }`
    );

    setStatusMsg(
      `${categoryTab} • ${adType} template applied for ${chosenCity}. Submit below to send to Admin for approval.`
    );
    fullListingFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleSubmitForAdminApproval = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");
    setSubmitting(true);

    try {
      const numericRent = Number(rentAmount);
      const numericDeposit = isResaleMode
        ? 0
        : depositAmount !== "" && !Number.isNaN(Number(depositAmount))
        ? Number(depositAmount)
        : numericRent * 2;

      const trimmedImg = imageUrl.trim();
      const payload = {
        submittedByRole: "owner",
        ownerId: user?._id || user?.id,
        ownerName: quickName || user?.name || "Property Owner",
        ownerEmail: quickEmail || user?.email || "",
        title: title.trim(),
        city: city.trim() || "Bengaluru",
        bedrooms: Number(bedrooms) || 2,
        address: address.trim(),
        rentAmount: numericRent,
        depositAmount: numericDeposit,
        propertyType,
        category: categoryTab,
        listingMode: adType,
        amenities,
        imageUrl: trimmedImg || undefined,
        description: description.trim(),
      };

      const { data } = await api.post("/properties", payload);
      setAllOwnerProps((prev) => [data, ...prev]);

      setTitle("");
      setAddress("");
      setRentAmount("");
      setDepositAmount("");
      setImageUrl("");
      setDescription("");
      setStatusMsg(
        "Submitted! Once Admin approves it, you can click 'Publish Live to Users' here."
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not submit property for approval."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerPublishLive = async (propertyId) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      const { data } = await api.put(`/properties/${propertyId}/publish`);
      setAllOwnerProps((prev) =>
        prev.map((p) => (p._id === propertyId ? data : p))
      );
      setSelectedPropertyId((prev) => prev || data._id);
      setStatusMsg(
        "Published Live! Users can now browse and contact you directly."
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Could not publish property live."
      );
    }
  };

  const handleAssignAndInvoice = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");
    if (!selectedPropertyId) {
      setErrorMsg("Please select a published property first.");
      return;
    }

    setAssigning(true);
    try {
      const propObj = publishedProps.find((p) => p._id === selectedPropertyId);
      const amountToBill = customAmount
        ? Number(customAmount)
        : Number(propObj?.rentAmount || 0);

      const { data } = await api.post("/payments/assign-invoice", {
        propertyId: selectedPropertyId,
        tenantEmail: tenantEmail.trim().toLowerCase(),
        month: billingMonth.trim(),
        amount: amountToBill,
      });

      setInvoices((prev) => [data.invoice || data.payment || data, ...prev]);
      setTenantEmail("");
      setCustomAmount("");
      setStatusMsg(
        `Tenant assigned and rent invoice sent for ${billingMonth}.`
      );
      loadOwnerWorkspace();
    } catch (err) {
      const backendMsg = err.response?.data?.message;
      setErrorMsg(
        backendMsg
          ? `Could not assign tenant or send invoice: ${backendMsg}`
          : "Could not assign tenant or send invoice."
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleVisitDecision = async (visitId, decision) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.put(`/visits/${visitId}/status`, { status: decision });
      setVisits((prev) =>
        prev.map((v) => (v._id === visitId ? { ...v, status: decision } : v))
      );
      setStatusMsg(`Visit request marked as ${decision}.`);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Failed to update visit status."
      );
    }
  };

  const handleDeleteProperty = async (propertyId) => {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await api.delete(`/properties/${propertyId}`);
      setAllOwnerProps((prev) => prev.filter((p) => p._id !== propertyId));
      setStatusMsg("Property removed.");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Could not delete property.");
    }
  };

  const occupiedCount = publishedProps.filter(
    (p) =>
      p.status === "Rented" || p.status === "Occupied" || Boolean(p.tenantId)
  ).length;

  const sidebarItems = [
    {
      id: "properties",
      label: "Manage Properties",
      badge: publishedProps.length,
    },
    {
      id: "users",
      label: "Manage Users & Contact",
      badge: managedUsers.length,
    },
    {
      id: "visits",
      label: "Visit Requests",
      badge: visits.length,
    },
    {
      id: "billing",
      label: "Tenants & Invoices",
      badge: invoices.length,
    },
  ];

  const cardStyle = {
    backgroundColor: "#ffffff",
    borderRadius: "18px",
    padding: "22px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 12px 28px rgba(15, 23, 42, 0.06)",
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#f8fafc",
    fontSize: "13px",
    color: "#0f172a",
    outline: "none",
    boxSizing: "border-box",
  };

  const fileBtnStyle = {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1px solid #2563eb",
    backgroundColor: "#eff6ff",
    color: "#1d4ed8",
    fontSize: "12px",
    fontWeight: 800,
    cursor: "pointer",
    whiteSpace: "nowrap",
  };

  const primaryBtnStyle = {
    width: "100%",
    padding: "11px 16px",
    borderRadius: "10px",
    border: "none",
    background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
    color: "#ffffff",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 8px 18px rgba(37, 99, 235, 0.25)",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#0f172a",
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "13px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title="Toggle Sidebar"
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              color: "#0f172a",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ☰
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
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/listings"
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
            View Live Listings
          </Link>
          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#1d4ed8",
              backgroundColor: "#dbeafe",
              padding: "7px 14px",
              borderRadius: "999px",
            }}
          >
            Direct Owner-User Mode • {readyToPublishProps.length} Ready to Publish
          </span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login/owner");
            }}
            style={{
              padding: "8px 16px",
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
        </div>
      </header>

      {/* Main Layout with Left Sidebar */}
      <div
        style={{
          maxWidth: "1380px",
          margin: "0 auto",
          padding: "24px 20px 64px",
          display: "grid",
          gridTemplateColumns: sidebarOpen ? "265px 1fr" : "1fr",
          gap: "22px",
          alignItems: "start",
        }}
      >
        {/* LEFT SIDEBAR */}
        {sidebarOpen && (
          <aside
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "16px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)",
              position: "sticky",
              top: "74px",
            }}
          >
            <div
              style={{
                background:
                  "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
                color: "#ffffff",
                borderRadius: "15px",
                padding: "15px",
                marginBottom: "14px",
                boxShadow: "0 10px 22px rgba(37, 99, 235, 0.25)",
              }}
            >
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#bfdbfe",
                  marginBottom: "4px",
                }}
              >
                OWNER CONTROL PANEL
              </div>
              <div style={{ fontWeight: 800, fontSize: "15px" }}>
                {user?.name || "Property Owner"}
              </div>
              <div
                style={{
                  fontSize: "11.5px",
                  color: "rgba(255,255,255,0.82)",
                  marginBottom: "12px",
                  wordBreak: "break-word",
                }}
              >
                {user?.email || "owner@rentease.com"}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  paddingTop: "10px",
                  borderTop: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                <div>
                  <div style={{ fontSize: "15px", fontWeight: 900 }}>
                    {publishedProps.length}
                  </div>
                  <div style={{ fontSize: "11px", color: "#dbeafe" }}>
                    Properties ({occupiedCount} rented)
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "15px", fontWeight: 900 }}>
                    {managedUsers.length}
                  </div>
                  <div style={{ fontSize: "11px", color: "#dbeafe" }}>
                    Users
                  </div>
                </div>
              </div>
            </div>

            <nav
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              {sidebarItems.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSidebarSelect(item.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "11px 13px",
                      borderRadius: "12px",
                      border: "none",
                      backgroundColor: isActive ? "#1d4ed8" : "transparent",
                      color: isActive ? "#ffffff" : "#1e293b",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span>{item.label}</span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 800,
                        backgroundColor: isActive ? "#ffffff" : "#eff6ff",
                        color: "#1d4ed8",
                      }}
                    >
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div
              style={{
                marginTop: "16px",
                paddingTop: "14px",
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#475569",
                  marginBottom: "8px",
                }}
              >
                DIRECT USER CONTACT
              </div>
              <p
                style={{
                  margin: "0 0 10px",
                  fontSize: "11.5px",
                  color: "#64748b",
                  lineHeight: 1.45,
                }}
              >
                Message or email users and tenants directly without waiting on
                admin.
              </p>
              <button
                type="button"
                onClick={() => handleSidebarSelect("users")}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid #2563eb",
                  backgroundColor: "#eff6ff",
                  color: "#1d4ed8",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Open User Directory ({managedUsers.length})
              </button>
            </div>
          </aside>
        )}

        {/* MAIN CONTENT AREA */}
        <main style={{ minWidth: 0 }}>
          {/* Header & Clickable Status Buttons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800 }}>
                Owner Property &amp; User Hub
              </h1>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#64748b",
                }}
              >
                Manage your properties, manage users, and contact users directly
                with zero admin interruption.
              </p>
            </div>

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
                onClick={() => handleStatusBadgeClick("pending")}
                style={{
                  backgroundColor: "#fef9c3",
                  padding: "8px 14px",
                  borderRadius: "999px",
                  border: "1px solid #fde047",
                  fontSize: "12px",
                  fontWeight: 800,
                  color: "#854d0e",
                  cursor: "pointer",
                }}
              >
                Pending Admin: {pendingProps.length}
              </button>
              <button
                type="button"
                onClick={() => handleStatusBadgeClick("ready")}
                style={{
                  backgroundColor: "#dcfce7",
                  padding: "8px 14px",
                  borderRadius: "999px",
                  border: "1px solid #86efac",
                  fontSize: "12px",
                  fontWeight: 800,
                  color: "#166534",
                  cursor: "pointer",
                }}
              >
                Ready to Publish: {readyToPublishProps.length}
              </button>
              <button
                type="button"
                onClick={() => handleStatusBadgeClick("live")}
                style={{
                  backgroundColor: "#ffffff",
                  padding: "8px 14px",
                  borderRadius: "999px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#1e293b",
                  cursor: "pointer",
                }}
              >
                Live ({occupiedCount}/{publishedProps.length} occupied)
              </button>
            </div>
          </div>

          {/* Feedback Banners */}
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

          {/* Admin-Approved Properties Ready for Owner to Publish Live */}
          {readyToPublishProps.length > 0 && (
            <section
              ref={readySectionRef}
              style={{
                ...cardStyle,
                marginBottom: "22px",
                border: "2px solid #16a34a",
                backgroundColor: "#f0fdf4",
              }}
            >
              <h2
                style={{
                  margin: "0 0 6px",
                  fontSize: "18px",
                  fontWeight: 800,
                  color: "#14532d",
                }}
              >
                Approved by Admin — Ready to Publish (
                {readyToPublishProps.length})
              </h2>
              <p
                style={{
                  margin: "0 0 14px",
                  fontSize: "13px",
                  color: "#166534",
                }}
              >
                Click <strong>Publish Live to Users</strong> to publish your
                approved listing.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: "14px",
                }}
              >
                {readyToPublishProps.map((prop) => (
                  <div
                    key={prop._id}
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: "14px",
                      padding: "14px",
                      border: "1px solid #bbf7d0",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 10px",
                          borderRadius: "999px",
                          backgroundColor: "#dcfce7",
                          color: "#15803d",
                          fontSize: "11px",
                          fontWeight: 800,
                          marginBottom: "6px",
                        }}
                      >
                        Admin Approved
                      </span>
                      <div style={{ fontWeight: 800, fontSize: "15px" }}>
                        {prop.title}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          marginTop: "2px",
                        }}
                      >
                        {prop.city} • {prop.propertyType} • ₹
                        {Number(prop.rentAmount || 0).toLocaleString("en-IN")}
                        {prop.listingMode === "Resale" ? " (Sale)" : "/mo"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOwnerPublishLive(prop._id)}
                      style={{
                        padding: "10px 14px",
                        borderRadius: "10px",
                        border: "none",
                        backgroundColor: "#16a34a",
                        color: "#ffffff",
                        fontSize: "13px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Publish Live to Users
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 1: MANAGE PROPERTIES */}
          {activeNav === "properties" && (
            <>
              {/* Guided Quick Ad Card */}
              <div
                style={{
                  ...cardStyle,
                  padding: 0,
                  overflow: "hidden",
                  marginBottom: "22px",
                  display: "grid",
                  gridTemplateColumns: "minmax(250px, 320px) 1fr",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#f8fafc",
                    borderRight: "1px solid #e2e8f0",
                    padding: "22px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "16px",
                  }}
                >
                  <div>
                    <h2
                      style={{
                        margin: "0 0 14px",
                        fontSize: "16px",
                        fontWeight: 800,
                      }}
                    >
                      Direct Owner Control
                    </h2>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "10px",
                            backgroundColor: "#ccfbf1",
                            color: "#0f766e",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 800,
                          }}
                        >
                          ₹0
                        </div>
                        <div style={{ fontSize: "13px", fontWeight: 600 }}>
                          Zero Brokerage
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "10px",
                            backgroundColor: "#dbeafe",
                            color: "#1d4ed8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 800,
                          }}
                        >
                          ✉
                        </div>
                        <div style={{ fontSize: "13px", fontWeight: 600 }}>
                          Direct User Contact
                        </div>
                      </div>
                    </div>
                  </div>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={whatsappUpdates}
                      onChange={(e) => setWhatsappUpdates(e.target.checked)}
                    />
                    WhatsApp direct user alerts
                  </label>
                </div>

                <form
                  onSubmit={handleStartGuidedAd}
                  style={{ padding: "22px 24px" }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "12px",
                      marginBottom: "12px",
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Owner Name"
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      style={{ ...inputStyle, backgroundColor: "#ffffff" }}
                    />
                    <input
                      type="email"
                      placeholder="Owner Email"
                      value={quickEmail}
                      onChange={(e) => setQuickEmail(e.target.value)}
                      style={{ ...inputStyle, backgroundColor: "#ffffff" }}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "12px",
                      marginBottom: "14px",
                    }}
                  >
                    <input
                      type="tel"
                      placeholder="+91 Mobile Number"
                      value={quickPhone}
                      onChange={(e) => setQuickPhone(e.target.value)}
                      style={{ ...inputStyle, backgroundColor: "#ffffff" }}
                    />
                    <select
                      value={quickCity}
                      onChange={(e) => setQuickCity(e.target.value)}
                      style={{ ...inputStyle, backgroundColor: "#ffffff" }}
                    >
                      <option value="Bengaluru">Bengaluru</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Hyderabad">Hyderabad</option>
                      <option value="Pune">Pune</option>
                      <option value="Chennai">Chennai</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      marginBottom: "12px",
                    }}
                  >
                    {["Residential", "Commercial", "Land/Plot"].map(
                      (tabName, idx) => {
                        const active = categoryTab === tabName;
                        return (
                          <button
                            key={tabName}
                            type="button"
                            onClick={() => setCategoryTab(tabName)}
                            style={{
                              padding: "9px",
                              border: "none",
                              borderRight:
                                idx < 2 ? "1px solid #e2e8f0" : "none",
                              backgroundColor: active
                                ? "#f0fdfa"
                                : "transparent",
                              color: active ? "#0f766e" : "#475569",
                              fontSize: "12.5px",
                              fontWeight: active ? 800 : 600,
                              cursor: "pointer",
                            }}
                          >
                            {tabName}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "8px",
                      marginBottom: "14px",
                    }}
                  >
                    {["Rent", "Resale", "PG/Hostel", "Flatmates"].map(
                      (typeOpt) => {
                        const active = adType === typeOpt;
                        return (
                          <button
                            key={typeOpt}
                            type="button"
                            onClick={() => handleSelectAdType(typeOpt)}
                            style={{
                              padding: "8px",
                              borderRadius: "8px",
                              border: active
                                ? "1px solid #0d9488"
                                : "1px solid #cbd5e1",
                              backgroundColor: active ? "#0d9488" : "#ffffff",
                              color: active ? "#ffffff" : "#475569",
                              fontSize: "12.5px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {typeOpt}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <button
                    type="submit"
                    style={{
                      width: "100%",
                      padding: "11px 16px",
                      borderRadius: "10px",
                      border: "none",
                      backgroundColor: "#f43f5e",
                      color: "#ffffff",
                      fontSize: "13.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Prefill Property Form Below
                  </button>
                </form>
              </div>

              {/* Add Property & Assign Tenant */}
              <div
                ref={fullListingFormRef}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                  gap: "20px",
                  alignItems: "start",
                }}
              >
                <Tilt3DCard style={cardStyle}>
                  <form onSubmit={handleSubmitForAdminApproval}>
                    <h2
                      style={{
                        margin: "0 0 12px",
                        fontSize: "17px",
                        fontWeight: 800,
                      }}
                    >
                      Add Property Listing ({adType})
                    </h2>

                    <div style={{ marginBottom: "10px" }}>
                      <input
                        type="text"
                        required
                        placeholder="Property Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.4fr 0.6fr",
                        gap: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <input
                        type="text"
                        required
                        placeholder="City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        style={inputStyle}
                      />
                      <input
                        type="number"
                        min="1"
                        required
                        placeholder="BHK"
                        value={bedrooms}
                        onChange={(e) => setBedrooms(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                      <input
                        type="text"
                        required
                        placeholder="Street Address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: isResaleMode ? "1fr" : "1fr 1fr",
                        gap: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <input
                        type="number"
                        required
                        placeholder={
                          isResaleMode
                            ? "Resale Price (₹)"
                            : "Monthly Rent (₹)"
                        }
                        value={rentAmount}
                        onChange={(e) => setRentAmount(e.target.value)}
                        style={inputStyle}
                      />
                      {!isResaleMode && (
                        <input
                          type="number"
                          placeholder="Deposit (₹)"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          style={inputStyle}
                        />
                      )}
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                      <select
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value)}
                        style={inputStyle}
                      >
                        <option value="Apartment">Apartment</option>
                        <option value="Villa">Villa</option>
                        <option value="House">House</option>
                        <option value="Hostel">Hostel</option>
                        <option value="PG">PG</option>
                        <option value="Studio">Studio</option>
                        <option value="Office Space">Office Space</option>
                        <option value="Showroom">Showroom</option>
                        <option value="Warehouse / Godown">
                          Warehouse / Godown
                        </option>
                        <option value="Plot">Plot</option>
                      </select>
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                      <input
                        type="text"
                        placeholder="Parking, Wi-Fi, 24/7 Security"
                        value={amenities}
                        onChange={(e) => setAmenities(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    {/* Image URL + Choose File */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "10px",
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Cover Image URL or Choose File"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                      />
                      <label style={fileBtnStyle}>
                        Choose File
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          style={{ display: "none" }}
                        />
                      </label>
                    </div>

                    <div style={{ marginBottom: "14px" }}>
                      <textarea
                        rows="2"
                        placeholder="Property description..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        style={{ ...inputStyle, resize: "vertical" }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      style={primaryBtnStyle}
                    >
                      {submitting
                        ? "Submitting..."
                        : "Submit Property for Approval"}
                    </button>
                  </form>
                </Tilt3DCard>

                <Tilt3DCard style={cardStyle}>
                  <form onSubmit={handleAssignAndInvoice}>
                    <h2
                      style={{
                        margin: "0 0 14px",
                        fontSize: "17px",
                        fontWeight: 800,
                      }}
                    >
                      Assign User / Tenant &amp; Invoice
                    </h2>

                    <div style={{ marginBottom: "10px" }}>
                      <select
                        value={selectedPropertyId}
                        onChange={(e) => setSelectedPropertyId(e.target.value)}
                        style={inputStyle}
                      >
                        {publishedProps.length === 0 ? (
                          <option value="">
                            No live published properties yet
                          </option>
                        ) : (
                          publishedProps.map((prop) => (
                            <option key={prop._id} value={prop._id}>
                              {prop.title} — ₹
                              {Number(prop.rentAmount).toLocaleString("en-IN")}
                              {prop.listingMode === "Resale" ? " (Sale)" : "/mo"}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                      <input
                        type="email"
                        required
                        placeholder="User / Tenant Email"
                        value={tenantEmail}
                        onChange={(e) => setTenantEmail(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ marginBottom: "10px" }}>
                      <input
                        type="text"
                        required
                        placeholder="December 2026"
                        value={billingMonth}
                        onChange={(e) => setBillingMonth(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ marginBottom: "14px" }}>
                      <input
                        type="number"
                        placeholder="Custom Amount (optional)"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={assigning}
                      style={primaryBtnStyle}
                    >
                      {assigning
                        ? "Sending Invoice..."
                        : "Assign User & Send Invoice"}
                    </button>
                  </form>
                </Tilt3DCard>
              </div>

              {/* Pending Approval */}
              {pendingProps.length > 0 && (
                <section
                  ref={pendingSectionRef}
                  style={{
                    ...cardStyle,
                    marginTop: "20px",
                    border: "1.5px solid #facc15",
                  }}
                >
                  <h2
                    style={{
                      margin: "0 0 12px",
                      fontSize: "16px",
                      fontWeight: 800,
                    }}
                  >
                    Pending Admin Approval ({pendingProps.length})
                  </h2>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {pendingProps.map((item) => (
                      <div
                        key={item._id}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #fde68a",
                          backgroundColor: "#fffbeb",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "14px" }}>
                            {item.title}
                          </strong>{" "}
                          — {item.city} • ₹
                          {Number(item.rentAmount || 0).toLocaleString("en-IN")}
                          {item.listingMode === "Resale" ? " (Sale)" : "/mo"}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProperty(item._id)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "8px",
                            border: "1px solid #fecaca",
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            fontSize: "11.5px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Published Properties Grid */}
              <section
                ref={livePropertiesRef}
                style={{ ...cardStyle, marginTop: "20px" }}
              >
                <h2
                  style={{
                    margin: "0 0 14px",
                    fontSize: "17px",
                    fontWeight: 800,
                  }}
                >
                  My Live Properties ({publishedProps.length})
                </h2>

                {loadingData ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    Loading properties...
                  </p>
                ) : publishedProps.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    No live properties yet.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(270px, 1fr))",
                      gap: "16px",
                    }}
                  >
                    {publishedProps.map((prop) => (
                      <Tilt3DCard
                        key={prop._id}
                        maxTiltX={7}
                        maxTiltY={9}
                        lift={-4}
                        onClick={() => setSelectedPropertyId(prop._id)}
                        style={{
                          border:
                            selectedPropertyId === prop._id
                              ? "2px solid #2563eb"
                              : "1px solid #e2e8f0",
                          borderRadius: "14px",
                          overflow: "hidden",
                          backgroundColor: "#f8fafc",
                          cursor: "pointer",
                        }}
                      >
                        <img
                          src={
                            prop.imageUrl ||
                            (Array.isArray(prop.images) && prop.images[0]) ||
                            FALLBACK_IMG
                          }
                          alt={prop.title}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMG;
                          }}
                          style={{
                            width: "100%",
                            height: "145px",
                            objectFit: "cover",
                          }}
                        />
                        <div style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 700, fontSize: "14px" }}>
                            {prop.title}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#64748b",
                              marginTop: "3px",
                            }}
                          >
                            {prop.city} • {prop.bedrooms || 2} BHK •{" "}
                            {prop.propertyType}
                          </div>
                          <div
                            style={{
                              marginTop: "10px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 800,
                                fontSize: "14px",
                                color: "#1d4ed8",
                              }}
                            >
                              ₹{Number(prop.rentAmount).toLocaleString("en-IN")}
                              {prop.listingMode === "Resale" ? " (Sale)" : "/mo"}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProperty(prop._id);
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "8px",
                                border: "1px solid #fecaca",
                                backgroundColor: "#fef2f2",
                                color: "#b91c1c",
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </Tilt3DCard>
                    ))}
                  </div>
                )}
              </section>

              {rejectedProps.length > 0 && (
                <section
                  style={{
                    ...cardStyle,
                    marginTop: "20px",
                    border: "1px solid #fecaca",
                  }}
                >
                  <h2
                    style={{
                      margin: "0 0 10px",
                      fontSize: "16px",
                      fontWeight: 800,
                      color: "#b91c1c",
                    }}
                  >
                    Rejected Listings ({rejectedProps.length})
                  </h2>
                  {rejectedProps.map((r) => (
                    <div
                      key={r._id}
                      style={{
                        fontSize: "13px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        backgroundColor: "#fef2f2",
                        marginBottom: "6px",
                      }}
                    >
                      {r.title} — {r.city}
                    </div>
                  ))}
                </section>
              )}
            </>
          )}

          {/* TAB 2: MANAGE USERS & DIRECT CONTACT */}
          {activeNav === "users" && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "20px" }}
            >
              <section style={cardStyle}>
                <h2
                  style={{
                    margin: "0 0 6px",
                    fontSize: "18px",
                    fontWeight: 800,
                  }}
                >
                  Manage Users &amp; Direct Contact ({managedUsers.length})
                </h2>
                <p
                  style={{
                    margin: "0 0 16px",
                    fontSize: "13px",
                    color: "#64748b",
                  }}
                >
                  Contact users, visitors, and tenants directly by email,
                  phone, or direct message without admin involvement.
                </p>

                {managedUsers.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    No user inquiries or tenants found yet.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(290px, 1fr))",
                      gap: "14px",
                    }}
                  >
                    {managedUsers.map((person) => (
                      <div
                        key={person.id}
                        style={{
                          padding: "16px",
                          borderRadius: "14px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "8px",
                              marginBottom: "4px",
                            }}
                          >
                            <span style={{ fontWeight: 800, fontSize: "14px" }}>
                              {person.name}
                            </span>
                            <span
                              style={{
                                padding: "2px 9px",
                                borderRadius: "999px",
                                backgroundColor: "#dbeafe",
                                color: "#1d4ed8",
                                fontSize: "10.5px",
                                fontWeight: 800,
                              }}
                            >
                              {person.role}
                            </span>
                          </div>
                          <div style={{ fontSize: "12px", color: "#475569" }}>
                            {person.email || "No email on record"}
                          </div>
                          {person.phone && (
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#475569",
                                marginTop: "2px",
                              }}
                            >
                              Phone: {person.phone}
                            </div>
                          )}
                          <div
                            style={{
                              fontSize: "11px",
                              color: "#64748b",
                              marginTop: "4px",
                            }}
                          >
                            Source: {person.source}
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => openDirectContact(person)}
                            style={{
                              flex: 1,
                              padding: "8px 10px",
                              borderRadius: "9px",
                              border: "none",
                              backgroundColor: "#2563eb",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Message User
                          </button>

                          {person.email && (
                            <a
                              href={`mailto:${person.email}`}
                              style={{
                                padding: "8px 10px",
                                borderRadius: "9px",
                                border: "1px solid #cbd5e1",
                                backgroundColor: "#ffffff",
                                color: "#0f172a",
                                fontSize: "12px",
                                fontWeight: 700,
                                textDecoration: "none",
                              }}
                            >
                              Email
                            </a>
                          )}

                          {person.phone && (
                            <a
                              href={`tel:${person.phone}`}
                              style={{
                                padding: "8px 10px",
                                borderRadius: "9px",
                                border: "1px solid #cbd5e1",
                                backgroundColor: "#ffffff",
                                color: "#0f172a",
                                fontSize: "12px",
                                fontWeight: 700,
                                textDecoration: "none",
                              }}
                            >
                              Call
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {contactTarget && (
                <section
                  style={{
                    ...cardStyle,
                    border: "1.5px solid #2563eb",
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
                    <h3
                      style={{ margin: 0, fontSize: "16px", fontWeight: 800 }}
                    >
                      Direct Message to {contactTarget.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setContactTarget(null)}
                      style={{
                        border: "none",
                        background: "transparent",
                        fontSize: "16px",
                        fontWeight: 800,
                        cursor: "pointer",
                        color: "#64748b",
                      }}
                    >
                      ✕
                    </button>
                  </div>

                  <form
                    onSubmit={handleSendDirectMessage}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Subject"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      style={inputStyle}
                    />
                    <textarea
                      rows="3"
                      required
                      placeholder={`Write directly to ${contactTarget.name}...`}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      style={{ ...inputStyle, resize: "vertical" }}
                    />
                    <button type="submit" style={primaryBtnStyle}>
                      Send Direct Message
                    </button>
                  </form>
                </section>
              )}

              {contactHistory.length > 0 && (
                <section style={cardStyle}>
                  <h3
                    style={{
                      margin: "0 0 12px",
                      fontSize: "16px",
                      fontWeight: 800,
                    }}
                  >
                    Direct Messages Sent ({contactHistory.length})
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {contactHistory.map((msg) => (
                      <div
                        key={msg.id}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          backgroundColor: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          fontSize: "13px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: "4px",
                          }}
                        >
                          <strong>
                            To: {msg.toName}{" "}
                            {msg.toEmail ? `(${msg.toEmail})` : ""}
                          </strong>
                          <span
                            style={{ fontSize: "11px", color: "#64748b" }}
                          >
                            {msg.sentAt}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, marginBottom: "4px" }}>
                          {msg.subject}
                        </div>
                        <div style={{ color: "#334155" }}>{msg.message}</div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 3: VISIT REQUESTS */}
          {activeNav === "visits" && (
            <section style={cardStyle}>
              <h2
                style={{
                  margin: "0 0 14px",
                  fontSize: "17px",
                  fontWeight: 800,
                }}
              >
                User Visit Requests ({visits.length})
              </h2>

              {visits.length === 0 ? (
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  No user visit requests yet.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  {visits.map((v) => {
                    const status = v.status || "Pending";
                    const vEmail = v.tenantId?.email || v.tenantEmail || "";
                    const vName = v.tenantId?.name || vEmail || "User";
                    return (
                      <div
                        key={v._id}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "13px" }}>
                            {v.propertyId?.title ||
                              v.propertyTitle ||
                              "Property Visit"}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#64748b",
                              marginTop: "2px",
                            }}
                          >
                            User: {vName} • Date: {v.preferredDate} (
                            {v.timeSlot || "10:00 AM - 11:00 AM"})
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveNav("users");
                              openDirectContact({
                                id: v.tenantId?._id || v._id,
                                name: vName,
                                email: vEmail,
                                role: "Visitor",
                                source: v.propertyId?.title || "Visit Request",
                              });
                            }}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "8px",
                              border: "1px solid #2563eb",
                              backgroundColor: "#eff6ff",
                              color: "#1d4ed8",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Contact User
                          </button>

                          {status === "Pending" ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleVisitDecision(v._id, "Approved")
                                }
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: "8px",
                                  border: "none",
                                  backgroundColor: "#059669",
                                  color: "#ffffff",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleVisitDecision(v._id, "Declined")
                                }
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: "8px",
                                  border: "1px solid #cbd5e1",
                                  backgroundColor: "#ffffff",
                                  color: "#334155",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Decline
                              </button>
                            </>
                          ) : (
                            <span
                              style={{
                                padding: "5px 12px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 700,
                                backgroundColor:
                                  status === "Approved" ? "#ecfdf5" : "#fef2f2",
                                color:
                                  status === "Approved" ? "#059669" : "#b91c1c",
                              }}
                            >
                              {status === "Approved"
                                ? "✓ Approved"
                                : "✕ Declined"}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 4: TENANTS, INVOICES & REVIEWS */}
          {activeNav === "billing" && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "20px" }}
            >
              <section style={cardStyle}>
                <h2
                  style={{
                    margin: "0 0 14px",
                    fontSize: "17px",
                    fontWeight: 800,
                  }}
                >
                  Rent Ledger &amp; User Payments ({invoices.length})
                </h2>

                {invoices.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    No rent invoices or user payments recorded yet.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {invoices.map((inv, idx) => (
                      <div
                        key={inv._id || idx}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "10px",
                          fontSize: "13px",
                        }}
                      >
                        <div>
                          <strong>{inv.month || "Monthly Rent"}</strong> •{" "}
                          {inv.tenantEmail || inv.tenantId?.email || "User"}
                          {inv.paymentMethod ? ` (${inv.paymentMethod})` : ""}
                        </div>
                        <div style={{ fontWeight: 800 }}>
                          ₹{Number(inv.amount || 0).toLocaleString("en-IN")} •{" "}
                          <span
                            style={{
                              color:
                                inv.status === "Paid" ? "#059669" : "#d97706",
                            }}
                          >
                            {inv.status || "Pending"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section style={cardStyle}>
                <h2
                  style={{
                    margin: "0 0 14px",
                    fontSize: "17px",
                    fontWeight: 800,
                  }}
                >
                  User Property Reviews ({reviews.length})
                </h2>

                {reviews.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    No user visit reviews yet.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {reviews.map((rev) => (
                      <div
                        key={rev._id}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          backgroundColor: "#f8fafc",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "8px",
                          }}
                        >
                          <strong style={{ fontSize: "13px" }}>
                            {rev.propertyId?.title || "Property"} •{" "}
                            <span style={{ color: "#d97706" }}>
                              {"★".repeat(rev.rating)}
                              {"☆".repeat(5 - rev.rating)} ({rev.rating}/5)
                            </span>
                          </strong>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            By{" "}
                            {rev.tenantId?.name || rev.tenantId?.email || "User"}
                          </span>
                        </div>
                        <p
                          style={{
                            margin: "6px 0 0",
                            fontSize: "13px",
                            color: "#334155",
                          }}
                        >
                          “{rev.comment}”
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}