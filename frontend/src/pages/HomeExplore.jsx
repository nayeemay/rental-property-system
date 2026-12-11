import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const HERO_TABS = [
  {
    id: "All",
    label: "RENT",
    headlinePrefix: "Trusted place to find a",
    headlineHighlight: "rental home",
    subtext:
      "Discover the best rental properties, apartments and homes in your preferred location.",
    accent: "#facc15",
    accentText: "#061a40",
    gradient:
      "linear-gradient(90deg, rgba(6, 26, 64, 0.25) 0%, rgba(6, 26, 64, 0.78) 44%, rgba(6, 26, 64, 0.96) 100%)",
    heroImg:
      "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1600&q=85",
    placeholder: "Search for locality, landmark, or apartment...",
  },
  {
    id: "Apartment",
    label: "APARTMENTS",
    headlinePrefix: "Modern apartments across",
    headlineHighlight: "top cities",
    subtext:
      "1, 2 & 3 BHK gated residences with zero hassle and verified details.",
    accent: "#facc15",
    accentText: "#061a40",
    gradient:
      "linear-gradient(90deg, rgba(6, 26, 64, 0.28) 0%, rgba(6, 26, 64, 0.8) 44%, rgba(6, 26, 64, 0.96) 100%)",
    heroImg:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=85",
    placeholder: "Search apartments in Indiranagar, HSR, Powai...",
  },
  {
    id: "Villa",
    label: "VILLAS",
    headlinePrefix: "Luxury courtyard & pool",
    headlineHighlight: "villas",
    subtext:
      "Private gardens, spacious living & exclusive seasonal rental offers.",
    accent: "#facc15",
    accentText: "#061a40",
    gradient:
      "linear-gradient(90deg, rgba(6, 26, 64, 0.25) 0%, rgba(6, 26, 64, 0.78) 44%, rgba(6, 26, 64, 0.96) 100%)",
    heroImg:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=85",
    placeholder: "Search villas in Jubilee Hills, Sarjapur, Devanahalli...",
  },
  {
    id: "PG",
    label: "PG / CO-LIVING",
    headlinePrefix: "Move-in ready PGs &",
    headlineHighlight: "co-living",
    subtext:
      "High-speed Wi-Fi, meals & flexible monthly stays near tech hubs.",
    accent: "#facc15",
    accentText: "#061a40",
    gradient:
      "linear-gradient(90deg, rgba(6, 26, 64, 0.28) 0%, rgba(6, 26, 64, 0.8) 44%, rgba(6, 26, 64, 0.96) 100%)",
    heroImg:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1600&q=85",
    placeholder: "Search PGs near Electronic City, Manyata, Gachibowli...",
  },
  {
    id: "House",
    label: "HOUSES & HOSTELS",
    headlinePrefix: "Independent houses &",
    headlineHighlight: "student stays",
    subtext:
      "Spacious independent houses and hostels close to campuses, offices & transit.",
    accent: "#facc15",
    accentText: "#061a40",
    gradient:
      "linear-gradient(90deg, rgba(6, 26, 64, 0.28) 0%, rgba(6, 26, 64, 0.8) 44%, rgba(6, 26, 64, 0.96) 100%)",
    heroImg:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1600&q=85",
    placeholder: "Search houses in Kharadi, Koramangala, Mysuru...",
  },
];

const POPULAR_CITIES = [
  "Bengaluru",
  "Mysuru",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Mumbai",
  "Delhi",
  "Noida",
  "Gurgaon",
  "Kolkata",
  "Ahmedabad",
  "Navi Mumbai",
];

const VILLA_POP_OFFERS = [
  {
    badge: "OFFER 1 OF 2 • VILLA DEAL",
    tag: "Year-End Villa Escape",
    title: "15% or more off luxury villa stays",
    desc: "Book tour by 7 Jan 2027 for leases starting through Jan 2027.",
    cta: "Explore 15% deal ›",
    link: "/listings?type=Villa&deal=VILLA15",
    color: "#061a40",
    image:
      "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=600&q=85",
  },
  {
    badge: "OFFER 2 OF 2 • VILLA DEAL",
    tag: "Early 2027 Villa Deals",
    title: "Zero brokerage + 10% off deposit",
    desc: "Lock in your 2027 family villa early across Bengaluru, Mysuru & Hyderabad.",
    cta: "Search zero-brokerage ›",
    link: "/listings?type=Villa&deal=EARLY2027",
    color: "#0a2463",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=85",
  },
];

export default function HomeExplore() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const aboutRef = useRef(null);

  const [properties, setProperties] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");

  const [showVillaPop, setShowVillaPop] = useState(true);
  const [activeOfferIdx, setActiveOfferIdx] = useState(0);
  const [hoveringOfferPop, setHoveringOfferPop] = useState(false);

  const [activeTabId, setActiveTabId] = useState("All");
  const [selectedCity, setSelectedCity] = useState("All India");
  const [cityPopoverOpen, setCityPopoverOpen] = useState(false);
  const [cityFilterText, setCityFilterText] = useState("");
  const [searchText, setSearchText] = useState("");

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isHoveringStage, setIsHoveringStage] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const activeTab = HERO_TABS.find((t) => t.id === activeTabId) || HERO_TABS[0];
  const currentPopOffer =
    VILLA_POP_OFFERS[activeOfferIdx] || VILLA_POP_OFFERS[0];

  const fetchProperties = useCallback(async () => {
    setErrorMsg("");
    try {
      const { data } = await api.get("/properties");
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.properties)
        ? data.properties
        : [];
      setProperties(list);
    } catch (err) {
      const base = api?.defaults?.baseURL || "(default baseURL)";
      const status = err?.response?.status ? ` (HTTP ${err.response.status})` : "";
      const serverMsg =
        err?.response?.data?.message || err?.message || "Network error";
      setErrorMsg(
        `Failed to load properties${status}: ${serverMsg} [${base}/properties]`
      );
    }
  }, []);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    if (!showVillaPop || cityPopoverOpen || hoveringOfferPop) return;
    const timer = setInterval(() => {
      setActiveOfferIdx((prev) => (prev + 1) % VILLA_POP_OFFERS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [showVillaPop, cityPopoverOpen, hoveringOfferPop]);

  const stageItems = properties.slice(0, 7);

  useEffect(() => {
    if (!autoRotate || isHoveringStage || stageItems.length <= 1) return;
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % stageItems.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [autoRotate, isHoveringStage, stageItems.length]);

  useEffect(() => {
    if (activeStageIdx >= stageItems.length) {
      setActiveStageIdx(0);
    }
  }, [activeStageIdx, stageItems.length]);

  const handleCenterMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-normY * 14).toFixed(2)),
      ry: Number((normX * 16).toFixed(2)),
      gx: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      gy: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    });
  };

  const resetCenterTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCity !== "All India") params.set("city", selectedCity);
    if (searchText.trim()) params.set("location", searchText.trim());
    if (activeTabId !== "All") params.set("type", activeTabId);
    const qs = params.toString();
    navigate(qs ? `/listings?${qs}` : "/listings");
  };

  const filteredPopoverCities = POPULAR_CITIES.filter((c) =>
    c.toLowerCase().includes(cityFilterText.trim().toLowerCase())
  );

  const dashboardRoute =
    user?.role === "admin" || user?.role === "owner" ? "/admin" : "/tenant";

  const activeItem = stageItems[activeStageIdx] || null;

  const getRelativeOffset = (idx, total) => {
    let diff = idx - activeStageIdx;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        color: "#0f172a",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        overflowX: "hidden",
      }}
    >
      {/* FULL-BLEED ROYAL NAVY + GOLD HERO & NAVBAR */}
      <div
        style={{
          position: "relative",
          backgroundImage: `${activeTab.gradient}, url("${activeTab.heroImg}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#ffffff",
          transition: "background-image 0.45s ease",
        }}
      >
        <header
          style={{
            borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
            backgroundColor: "#061a40",
            position: "relative",
            zIndex: 40,
          }}
        >
          <div
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "13px 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "14px",
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                position: "relative",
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
                    borderRadius: "8px",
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
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: "19px",
                    letterSpacing: "0.02em",
                  }}
                >
                  RENT<span style={{ color: "#facc15" }}>EASE</span>
                </span>
              </div>

              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  onClick={() => setCityPopoverOpen((prev) => !prev)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.24)",
                    backgroundColor: "rgba(255,255,255,0.08)",
                    color: "#ffffff",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span>{selectedCity}</span>
                  <span style={{ fontSize: "10px" }}>▾</span>
                </button>

                {cityPopoverOpen && (
                  <div
                    style={{
                      position: "absolute",
                      top: "calc(100% + 10px)",
                      left: 0,
                      width: "min(440px, 90vw)",
                      backgroundColor: "#ffffff",
                      color: "#0f172a",
                      borderRadius: "16px",
                      boxShadow: "0 24px 54px rgba(6, 26, 64, 0.35)",
                      padding: "18px",
                      zIndex: 60,
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Search for city..."
                      value={cityFilterText}
                      onChange={(e) => setCityFilterText(e.target.value)}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "10px 14px",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        outline: "none",
                        marginBottom: "14px",
                      }}
                    />

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#475569",
                        }}
                      >
                        Popular cities
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCity("All India");
                          setCityPopoverOpen(false);
                          navigate("/listings");
                        }}
                        style={{
                          border: "none",
                          background: "none",
                          padding: 0,
                          color: "#0a2463",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        View all cities ›
                      </button>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        gap: "8px",
                      }}
                    >
                      {filteredPopoverCities.map((city) => {
                        const isSelected = selectedCity === city;
                        return (
                          <button
                            key={city}
                            type="button"
                            onClick={() => {
                              setSelectedCity(city);
                              setCityPopoverOpen(false);
                              navigate(
                                `/listings?city=${encodeURIComponent(city)}`
                              );
                            }}
                            style={{
                              padding: "9px 10px",
                              borderRadius: "10px",
                              border: isSelected
                                ? "1.5px solid #061a40"
                                : "1px solid #e2e8f0",
                              backgroundColor: isSelected ? "#fef9c3" : "#ffffff",
                              color: "#061a40",
                              fontSize: "12px",
                              fontWeight: 700,
                              textAlign: "left",
                              cursor: "pointer",
                            }}
                          >
                            {city}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      style={{
                        marginTop: "14px",
                        paddingTop: "10px",
                        borderTop: "1px solid #f1f5f9",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "12px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCity("All India");
                          setCityPopoverOpen(false);
                        }}
                        style={{
                          border: "none",
                          background: "none",
                          padding: 0,
                          color: "#061a40",
                          fontWeight: 700,
                          textDecoration: "underline",
                          cursor: "pointer",
                        }}
                      >
                        All India
                      </button>
                      <span style={{ color: "#64748b" }}>
                        {properties.length}+ verified homes live
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <nav
              style={{
                display: "flex",
                alignItems: "center",
                gap: "22px",
                fontSize: "14px",
              }}
            >
              <span
                style={{
                  color: "#facc15",
                  fontWeight: 700,
                  borderBottom: "2px solid #facc15",
                  paddingBottom: "3px",
                }}
              >
                Home
              </span>
              <button
                type="button"
                onClick={() => navigate("/listings")}
                style={{
                  border: "none",
                  background: "none",
                  padding: "0 0 3px 0",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Listings
              </button>
              <button
                type="button"
                onClick={() => {
                  setCityPopoverOpen(false);
                  if (!showVillaPop) {
                    setShowVillaPop(true);
                  } else {
                    setActiveOfferIdx(
                      (prev) => (prev + 1) % VILLA_POP_OFFERS.length
                    );
                  }
                }}
                style={{
                  border: "none",
                  background: "none",
                  padding: "0 0 3px 0",
                  color: "#facc15",
                  fontSize: "14px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Offers
              </button>
              <button
                type="button"
                onClick={() =>
                  aboutRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                style={{
                  border: "none",
                  background: "none",
                  padding: "0 0 3px 0",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                About
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                style={{
                  border: "none",
                  background: "none",
                  padding: "0 0 3px 0",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Contact
              </button>
            </nav>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(dashboardRoute)}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "999px",
                      border: "1px solid rgba(255,255,255,0.28)",
                      backgroundColor: "rgba(255,255,255,0.1)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "999px",
                      border: "none",
                      backgroundColor: "#facc15",
                      color: "#061a40",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/login/tenant")}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "999px",
                      border: "1px solid rgba(255,255,255,0.25)",
                      backgroundColor: "rgba(255,255,255,0.08)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Login / Register
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/login/admin")}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "999px",
                      border: "none",
                      backgroundColor: "#facc15",
                      color: "#061a40",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    List Property
                  </button>
                </>
              )}
            </div>

            {showVillaPop && !cityPopoverOpen && (
              <div
                onMouseEnter={() => setHoveringOfferPop(true)}
                onMouseLeave={() => setHoveringOfferPop(false)}
                style={{
                  position: "absolute",
                  top: "calc(100% + 12px)",
                  left: "24px",
                  width: "250px",
                  backgroundColor: "#ffffff",
                  color: "#061a40",
                  borderRadius: "16px",
                  overflow: "hidden",
                  boxShadow: "0 22px 48px rgba(6, 26, 64, 0.35)",
                  border: "1px solid rgba(255, 255, 255, 0.85)",
                  zIndex: 45,
                }}
              >
                <div style={{ position: "relative", height: "104px" }}>
                  <img
                    src={currentPopOffer.image}
                    alt={currentPopOffer.title}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      top: "8px",
                      left: "10px",
                      padding: "3px 8px",
                      borderRadius: "999px",
                      backgroundColor: "#061a40",
                      color: "#facc15",
                      fontSize: "9px",
                      fontWeight: 800,
                      letterSpacing: "0.05em",
                    }}
                  >
                    {currentPopOffer.badge}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowVillaPop(false)}
                    aria-label="Close villa offer popup"
                    style={{
                      position: "absolute",
                      top: "8px",
                      right: "8px",
                      width: "22px",
                      height: "22px",
                      borderRadius: "999px",
                      border: "none",
                      backgroundColor: "rgba(6, 26, 64, 0.75)",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    ×
                  </button>
                </div>

                <div style={{ padding: "12px 14px 14px" }}>
                  <div
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 800,
                      color: "#0a2463",
                    }}
                  >
                    {currentPopOffer.tag}
                  </div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: 800,
                      color: "#061a40",
                      marginTop: "2px",
                      lineHeight: 1.25,
                    }}
                  >
                    {currentPopOffer.title}
                  </div>
                  <div
                    style={{
                      fontSize: "11.5px",
                      color: "#475569",
                      marginTop: "4px",
                      lineHeight: 1.45,
                    }}
                  >
                    {currentPopOffer.desc}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: "11px",
                      gap: "8px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => navigate(currentPopOffer.link)}
                      style={{
                        border: "none",
                        background: "none",
                        padding: 0,
                        color: "#061a40",
                        fontSize: "12px",
                        fontWeight: 800,
                        textDecoration: "underline",
                        textDecorationColor: "#facc15",
                        textDecorationThickness: "2px",
                        cursor: "pointer",
                      }}
                    >
                      {currentPopOffer.cta}
                    </button>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Previous offer"
                        onClick={() =>
                          setActiveOfferIdx(
                            (prev) =>
                              (prev - 1 + VILLA_POP_OFFERS.length) %
                              VILLA_POP_OFFERS.length
                          )
                        }
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#f8fafc",
                          color: "#061a40",
                          fontSize: "11px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Next offer"
                        onClick={() =>
                          setActiveOfferIdx(
                            (prev) => (prev + 1) % VILLA_POP_OFFERS.length
                          )
                        }
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#f8fafc",
                          color: "#061a40",
                          fontSize: "11px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "48px 24px 64px",
          }}
        >
          <div
            style={{
              maxWidth: "760px",
              marginLeft: "auto",
              marginRight: showVillaPop && !cityPopoverOpen ? "24px" : "auto",
              transition: "margin 0.25s ease",
              textAlign: "left",
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(28px, 4vw, 44px)",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
              }}
            >
              {activeTab.headlinePrefix}{" "}
              <span style={{ color: "#facc15" }}>
                {activeTab.headlineHighlight}
              </span>
            </h1>
            <p
              style={{
                margin: "8px 0 24px",
                fontSize: "15px",
                color: "rgba(255,255,255,0.9)",
                fontWeight: 500,
              }}
            >
              {activeTab.subtext}
            </p>

            <div
              style={{
                display: "inline-flex",
                flexWrap: "wrap",
                backgroundColor: "rgba(6, 26, 64, 0.72)",
                backdropFilter: "blur(8px)",
                borderTopLeftRadius: "14px",
                borderTopRightRadius: "14px",
                padding: "4px 6px 0",
                gap: "4px",
              }}
            >
              {HERO_TABS.map((tab) => {
                const isSelected = tab.id === activeTabId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    style={{
                      padding: "11px 18px",
                      border: "none",
                      borderBottom: isSelected
                        ? "3px solid #facc15"
                        : "3px solid transparent",
                      background: "none",
                      color: isSelected
                        ? "#facc15"
                        : "rgba(255,255,255,0.78)",
                      fontSize: "12px",
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleHeroSearch}
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "0 18px 18px 18px",
                padding: "8px 8px 8px 20px",
                boxShadow: "0 20px 45px rgba(6, 26, 64, 0.35)",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <input
                type="text"
                placeholder={activeTab.placeholder}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{
                  flex: "1 1 280px",
                  border: "none",
                  outline: "none",
                  fontSize: "14px",
                  color: "#061a40",
                  background: "transparent",
                  padding: "10px 0",
                }}
              />
              <button
                type="submit"
                style={{
                  padding: "13px 32px",
                  borderRadius: "12px",
                  border: "none",
                  backgroundColor: "#facc15",
                  color: "#061a40",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Search
              </button>
            </form>

            <div
              style={{
                marginTop: "20px",
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={() => navigate("/login/admin")}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.22)",
                  backgroundColor: "rgba(6, 26, 64, 0.65)",
                  color: "#ffffff",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Are you a Property Owner?{" "}
                <span
                  style={{
                    color: "#facc15",
                    textDecoration: "underline",
                    fontWeight: 800,
                  }}
                >
                  List / Rent for FREE ›
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            maxWidth: "1200px",
            margin: "16px auto 0",
            padding: "0 24px",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "12px",
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {errorMsg}
          </div>
        </div>
      )}

      {stageItems.length > 0 && (
        <section
          onMouseEnter={() => setIsHoveringStage(true)}
          onMouseLeave={() => {
            setIsHoveringStage(false);
            resetCenterTilt();
          }}
          style={{
            maxWidth: "1240px",
            margin: "28px auto 0",
            padding: "10px 24px 36px",
          }}
        >
          <div
            style={{
              maxWidth: "1100px",
              margin: "0 auto 14px",
              padding: "0 12px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "23px",
                fontWeight: 800,
                color: "#061a40",
              }}
            >
              RentEase&apos;s top picks
            </h2>
            <p
              style={{
                margin: "3px 0 0",
                fontSize: "13.5px",
                color: "#64748b",
              }}
            >
              Explore top living options in interactive 3D depth
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              marginBottom: "18px",
              fontSize: "12px",
              color: "#64748b",
            }}
          >
            <button
              type="button"
              onClick={() =>
                setActiveStageIdx(
                  (prev) => (prev - 1 + stageItems.length) % stageItems.length
                )
              }
              aria-label="Previous property"
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "999px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 4px 10px rgba(15,23,42,0.06)",
              }}
            >
              ←
            </button>

            <span>3D Depth Stage • Hover center card to tilt</span>

            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              style={{
                padding: "5px 12px",
                borderRadius: "999px",
                border: autoRotate ? "1px solid #fde047" : "1px solid #cbd5e1",
                backgroundColor: autoRotate ? "#fef9c3" : "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                color: "#061a40",
                cursor: "pointer",
              }}
            >
              Auto-Rotate: {autoRotate ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveStageIdx((prev) => (prev + 1) % stageItems.length)
              }
              aria-label="Next property"
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "999px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 4px 10px rgba(15,23,42,0.06)",
              }}
            >
              →
            </button>
          </div>

          <div
            style={{
              position: "relative",
              height: "380px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              perspective: "1400px",
              transformStyle: "preserve-3d",
            }}
          >
            {stageItems.map((item, idx) => {
              const offset = getRelativeOffset(idx, stageItems.length);
              const absOffset = Math.abs(offset);
              if (absOffset > 2) return null;

              const isCenter = offset === 0;
              const translateX = offset * 235;
              const translateZ = isCenter ? 70 : -absOffset * 95;
              const rotateY = isCenter ? tilt.ry : offset * -24;
              const rotateX = isCenter ? tilt.rx : 0;
              const scale = isCenter ? 1.04 : 1 - absOffset * 0.12;
              const zIndex = 20 - absOffset * 5;
              const opacity = isCenter ? 1 : absOffset === 1 ? 0.88 : 0.6;
              const rawType = item.propertyType || "Apartment";
              const displayType =
                rawType.toLowerCase() === "studio" ? "House" : rawType;

              return (
                <div
                  key={item._id}
                  onMouseMove={isCenter ? handleCenterMouseMove : undefined}
                  onMouseLeave={isCenter ? resetCenterTilt : undefined}
                  onClick={() => {
                    if (isCenter) navigate(`/property/${item._id}`);
                    else setActiveStageIdx(idx);
                  }}
                  style={{
                    position: "absolute",
                    width: "275px",
                    height: "355px",
                    borderRadius: "24px",
                    overflow: "hidden",
                    cursor: "pointer",
                    transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
                    transition: isCenter
                      ? "transform 0.16s ease-out, box-shadow 0.25s ease"
                      : "all 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
                    zIndex,
                    opacity,
                    boxShadow: isCenter
                      ? "0 30px 60px rgba(6, 26, 64, 0.32), 0 0 0 2px #facc15"
                      : "0 16px 32px rgba(15, 23, 42, 0.14)",
                    backgroundColor: "#061a40",
                  }}
                >
                  <img
                    src={
                      item.imageUrl ||
                      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=85"
                    }
                    alt={item.title}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />

                  {isCenter && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.26) 0%, transparent 60%)`,
                      }}
                    />
                  )}

                  <div
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "14px",
                      right: "14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        padding: "5px 11px",
                        borderRadius: "999px",
                        backgroundColor: "rgba(6, 26, 64, 0.78)",
                        backdropFilter: "blur(8px)",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 800,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                      }}
                    >
                      {displayType}
                    </span>
                    <span
                      style={{
                        padding: "5px 10px",
                        borderRadius: "999px",
                        backgroundColor: "rgba(255, 255, 255, 0.92)",
                        color: "#061a40",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      {item.bedrooms} BHK
                    </span>
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      bottom: "14px",
                      left: "14px",
                      right: "14px",
                      padding: "13px 15px",
                      borderRadius: "16px",
                      backgroundColor: "rgba(6, 26, 64, 0.82)",
                      backdropFilter: "blur(10px)",
                      border: "1px solid rgba(255, 255, 255, 0.16)",
                      color: "#ffffff",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "10px",
                        fontWeight: 800,
                        color: "#facc15",
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      {item.city || "Bengaluru"}
                    </div>
                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 800,
                        marginTop: "2px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: "6px",
                      }}
                    >
                      <span style={{ fontSize: "14px", fontWeight: 800 }}>
                        ₹{Number(item.rentAmount || 0).toLocaleString("en-IN")}
                        {item.type === "Sale" ? "" : "/mo"}
                      </span>
                      {isCenter && (
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: "#facc15",
                          }}
                        >
                          Inspect 3D →
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "7px",
              marginTop: "16px",
            }}
          >
            {stageItems.map((item, idx) => {
              const active = idx === activeStageIdx;
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  aria-label={`Select ${item.title}`}
                  style={{
                    width: active ? "24px" : "8px",
                    height: "8px",
                    borderRadius: "999px",
                    border: "none",
                    backgroundColor: active ? "#061a40" : "#cbd5e1",
                    transition: "all 0.25s ease",
                    cursor: "pointer",
                  }}
                />
              );
            })}
          </div>

          {activeItem && (
            <div
              style={{
                maxWidth: "740px",
                margin: "22px auto 0",
                padding: "16px 22px",
                borderRadius: "18px",
                backgroundColor: "#ffffff",
                border: "1px solid #e2e8f0",
                boxShadow: "0 12px 30px rgba(15, 23, 42, 0.05)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: "15px",
                    color: "#061a40",
                  }}
                >
                  {activeItem.title}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "#64748b",
                    marginTop: "2px",
                  }}
                >
                  {activeItem.address}, {activeItem.city} •{" "}
                  {(activeItem.propertyType || "Apartment").toLowerCase() ===
                  "studio"
                    ? "House"
                    : activeItem.propertyType || "Apartment"}
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => navigate(`/property/${activeItem._id}`)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: "999px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#ffffff",
                    color: "#061a40",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Open 3D Tour
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/listings")}
                  style={{
                    padding: "9px 18px",
                    borderRadius: "999px",
                    border: "none",
                    backgroundColor: "#facc15",
                    color: "#061a40",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Browse All {properties.length} Homes →
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <section
        ref={aboutRef}
        id="about"
        style={{
          maxWidth: "1100px",
          margin: "12px auto 64px",
          padding: "0 24px",
        }}
      >
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "24px",
            border: "1px solid #e2e8f0",
            padding: "32px 28px",
            boxShadow: "0 12px 32px rgba(15, 23, 42, 0.04)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "24px",
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#0a2463",
                textTransform: "uppercase",
              }}
            >
              About RentEase
            </div>
            <h2
              style={{
                margin: "6px 0 10px",
                fontSize: "24px",
                fontWeight: 800,
                color: "#061a40",
              }}
            >
              Modern Living Made Simple & Transparent
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: "14px",
                color: "#475569",
                lineHeight: 1.65,
              }}
            >
              RentEase helps tenants, students, and families discover verified
              apartments, villas, houses, PGs, and hostels with interactive 3D
              previews, instant tour scheduling, and verified resident reviews.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
            }}
          >
            <div
              style={{
                padding: "16px",
                borderRadius: "16px",
                backgroundColor: "#061a40",
              }}
            >
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "#facc15",
                }}
              >
                {properties.length || 22}+
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#e2e8f0",
                  marginTop: "2px",
                }}
              >
                Curated Homes
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                borderRadius: "16px",
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "#061a40",
                }}
              >
                12 Cities
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#475569",
                  marginTop: "2px",
                }}
              >
                Pan-India Coverage
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                borderRadius: "16px",
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "#061a40",
                }}
              >
                3D Tours
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#475569",
                  marginTop: "2px",
                }}
              >
                Interactive Depth
              </div>
            </div>
            <div
              style={{
                padding: "16px",
                borderRadius: "16px",
                backgroundColor: "#061a40",
              }}
            >
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 800,
                  color: "#facc15",
                }}
              >
                24/7
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#e2e8f0",
                  marginTop: "2px",
                }}
              >
                Tour & Support Access
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer
        style={{
          backgroundColor: "#061a40",
          color: "#cbd5e1",
          padding: "44px 24px 28px",
        }}
      >
        <div
          style={{
            maxWidth: "1100px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "28px",
            paddingBottom: "28px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.14)",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "10px",
              }}
            >
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  backgroundColor: "#facc15",
                  color: "#061a40",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                }}
              >
                R
              </div>
              <span
                style={{
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "17px",
                }}
              >
                RENT<span style={{ color: "#facc15" }}>EASE</span>
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#94a3b8",
                lineHeight: 1.6,
              }}
            >
              Your smart home discovery and rental experience across Bengaluru,
              Mysuru, Hyderabad, Pune, Chennai, and Mumbai.
            </p>
          </div>

          <div>
            <div
              style={{
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                marginBottom: "10px",
              }}
            >
              Explore
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "13px",
              }}
            >
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "#94a3b8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => navigate("/listings")}
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "#94a3b8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                All Listings
              </button>
              <button
                type="button"
                onClick={() => {
                  setCityPopoverOpen(false);
                  setShowVillaPop(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "#facc15",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                Villa Offers
              </button>
              <button
                type="button"
                onClick={() =>
                  aboutRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "#94a3b8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                About RentEase
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "#94a3b8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                Contact Support
              </button>
            </div>
          </div>

          <div>
            <div
              style={{
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                marginBottom: "10px",
              }}
            >
              Get In Touch
            </div>
            <div
              style={{
                fontSize: "13px",
                color: "#94a3b8",
                lineHeight: 1.7,
              }}
            >
              <div>support@rentease.in</div>
              <div>+91 80 4123 9870</div>
              <div>Indiranagar, Bengaluru 560038</div>
            </div>
          </div>
        </div>

        <div
          style={{
            maxWidth: "1100px",
            margin: "18px auto 0",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            fontSize: "12px",
            color: "#64748b",
          }}
        >
          <span>© 2026 RentEase. All rights reserved.</span>
          <span>Built with MERN & Interactive 3D Showcase</span>
        </div>
      </footer>
    </div>
  );
}