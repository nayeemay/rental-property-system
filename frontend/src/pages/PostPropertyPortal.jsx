import { useState } from "react";
import { useNavigate } from "react-router-dom";

const TESTIMONIALS = [
  {
    name: "Anil Kumar",
    meta: "Owner • 2 BHK, Bengaluru",
    quote:
      "RentEase helped me get genuine enquiries and close my 2 BHK rental smoothly without middlemen.",
    badge: "Verified Owner",
  },
  {
    name: "Utkarsh Pratap Singh",
    meta: "Owner • 3 BHK Villa, Mysuru",
    quote:
      "Listing my villa took under five minutes and the 3D tour preview attracted serious families right away.",
    badge: "Verified Owner",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Upload your property in 3 quick steps",
    desc: "Add location, layout, and rent/sale details along with photos and 3D preview highlights.",
  },
  {
    step: "2",
    title: "Reach active tenants & buyers across cities",
    desc: "Your listing goes live to renters and home-seekers browsing across top Indian neighborhoods.",
  },
  {
    step: "3",
    title: "Start getting verified enquiries & tour requests",
    desc: "Manage scheduled visits, respond to leads, and track your listing status from one dashboard.",
  },
];

const FAQ_ITEMS = [
  {
    q: "How do I post a property on RentEase?",
    a: "Choose Owner or Broker on the right panel, select your property type and intent (Rent, Sell, or PG/Co-living), enter your mobile number to continue, and complete your listing details.",
  },
  {
    q: "Can I post a property for free?",
    a: "Yes! Basic property listings on RentEase are free for owners so you can publish your home and start receiving enquiries right away.",
  },
  {
    q: "What types of properties can I list for renting or selling?",
    a: "You can list residential properties—such as apartments, independent villas, studios, and PGs/co-living spaces—as well as commercial spaces.",
  },
  {
    q: "What are the benefits of listing with RentEase?",
    a: "You get fast publishing, organized tour scheduling, direct visibility to active seekers, and clear management tools for visits and enquiries.",
  },
  {
    q: "When do I start getting enquiries on my property?",
    a: "As soon as your property listing is published live, interested tenants and buyers can view details, save to wishlist, and request visits.",
  },
];

export default function PostPropertyPortal() {
  const navigate = useNavigate();

  // Right-side Quick Post Card State
  const [roleTab, setRoleTab] = useState("Owner"); // "Owner" | "Broker"
  const [actionTab, setActionTab] = useState("Post listing"); // "Post listing" | "Import listing"
  const [propertyCategory, setPropertyCategory] = useState("Residential"); // "Residential" | "Commercial"
  const [intent, setIntent] = useState("Rent"); // "Rent" | "Sell" | "PG/Co-living"
  const [phone, setPhone] = useState("");
  const [formMsg, setFormMsg] = useState("");

  // FAQ Accordion State
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const handleProceed = (e) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setFormMsg("Please enter a valid 10-digit mobile number to continue.");
      return;
    }
    setFormMsg("");
    navigate("/login/admin", {
      state: {
        roleTab,
        actionTab,
        propertyCategory,
        intent,
        phone: `+91 ${digits.slice(-10)}`,
      },
    });
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#ffffff",
        color: "#061a40",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ROYAL NAVY TOP BAND WITH CURVED BOTTOM */}
      <div
        style={{
          background: "linear-gradient(135deg, #061a40 0%, #0d2b6b 65%, #133885 100%)",
          color: "#ffffff",
          borderBottomLeftRadius: "36px",
          borderBottomRightRadius: "36px",
          paddingBottom: "56px",
        }}
      >
        {/* Header Bar */}
        <header
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "18px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div
            onClick={() => navigate("/")}
            style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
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
            <span style={{ fontWeight: 900, fontSize: "19px", letterSpacing: "0.02em" }}>
              RENT<span style={{ color: "#facc15" }}>EASE</span>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={() => navigate("/")}
              style={{
                padding: "8px 15px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.24)",
                backgroundColor: "rgba(255,255,255,0.08)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Home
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
              Owner Login
            </button>
          </div>
        </header>

        {/* Two-Column Hero Area (Left: Headline + Checklist + Testimonials | Right: Quick Post Card) */}
        <div
          style={{
            maxWidth: "1200px",
            margin: "12px auto 0",
            padding: "0 24px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "32px",
            alignItems: "start",
          }}
        >
          {/* Left Hero Column */}
          <div style={{ gridColumn: "span 1", paddingTop: "10px" }}>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(28px, 3.6vw, 40px)",
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
              }}
            >
              Sell or rent your property faster with{" "}
              <span
                style={{
                  color: "#facc15",
                  borderBottom: "3px solid #facc15",
                  paddingBottom: "2px",
                }}
              >
                RentEase
              </span>
            </h1>

            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: "22px 0 26px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                fontSize: "15px",
                fontWeight: 600,
              }}
            >
              {[
                "Post property for free",
                "Get verified enquiries & tour requests",
                "Showcase homes with interactive 3D previews",
              ].map((point) => (
                <li key={point} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span
                    style={{
                      width: "20px",
                      height: "20px",
                      borderRadius: "999px",
                      backgroundColor: "#facc15",
                      color: "#061a40",
                      fontSize: "12px",
                      fontWeight: 900,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    ✓
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {/* Testimonial Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                gap: "14px",
              }}
            >
              {TESTIMONIALS.map((item) => (
                <div
                  key={item.name}
                  style={{
                    backgroundColor: "#ffffff",
                    color: "#061a40",
                    borderRadius: "14px",
                    padding: "16px",
                    boxShadow: "0 16px 34px rgba(6, 26, 64, 0.25)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "8px",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "14px" }}>{item.name}</div>
                      <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "1px" }}>
                        {item.meta}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "6px",
                        backgroundColor: "#fef9c3",
                        color: "#061a40",
                        fontSize: "10px",
                        fontWeight: 800,
                      }}
                    >
                      {item.badge}
                    </span>
                  </div>
                  <p
                    style={{
                      margin: "10px 0 0",
                      fontSize: "12px",
                      color: "#334155",
                      lineHeight: 1.5,
                    }}
                  >
                    {item.quote}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Sticky Quick Post Card */}
          <div
            style={{
              position: "sticky",
              top: "20px",
              justifySelf: "end",
              width: "100%",
              maxWidth: "400px",
              zIndex: 20,
            }}
          >
            {/* Top Role Tabs: Owner / Broker */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", paddingLeft: "6px" }}>
              {["Owner", "Broker"].map((tab) => {
                const active = roleTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setRoleTab(tab)}
                    style={{
                      padding: "9px 18px",
                      borderTopLeftRadius: "12px",
                      borderTopRightRadius: "12px",
                      border: "none",
                      backgroundColor: active ? "#ffffff" : "#facc15",
                      color: "#061a40",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleProceed}
              style={{
                backgroundColor: "#ffffff",
                color: "#061a40",
                borderRadius: "16px",
                borderTopLeftRadius: roleTab === "Owner" ? "4px" : "16px",
                padding: "20px",
                boxShadow: "0 24px 60px rgba(6, 26, 64, 0.22)",
                border: "1px solid #e2e8f0",
              }}
            >
              {/* Promo Banner Strip */}
              <div
                style={{
                  backgroundColor: "#fef9c3",
                  border: "1px solid #fde047",
                  borderRadius: "10px",
                  padding: "9px 12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  marginBottom: "16px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                }}
              >
                <span>
                  Get <strong>priority visibility</strong> when you list your property today
                </span>
                <span
                  style={{
                    backgroundColor: "#facc15",
                    color: "#061a40",
                    padding: "3px 8px",
                    borderRadius: "999px",
                    fontSize: "10.5px",
                    fontWeight: 900,
                    whiteSpace: "nowrap",
                  }}
                >
                  FREE
                </span>
              </div>

              {/* Post listing / Import listing Tabs */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  borderBottom: "1px solid #e2e8f0",
                  marginBottom: "16px",
                }}
              >
                {["Post listing", "Import listing"].map((t) => {
                  const active = actionTab === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActionTab(t)}
                      style={{
                        padding: "9px 6px",
                        border: "none",
                        borderBottom: active ? "2.5px solid #061a40" : "2.5px solid transparent",
                        background: "none",
                        color: active ? "#061a40" : "#64748b",
                        fontSize: "12.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>

              {/* Property Type */}
              <div style={{ marginBottom: "14px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "8px" }}>
                  Property Type
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {["Residential", "Commercial"].map((cat) => {
                    const active = propertyCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPropertyCategory(cat)}
                        style={{
                          flex: 1,
                          padding: "8px 12px",
                          borderRadius: "999px",
                          border: active ? "1.5px solid #061a40" : "1px solid #cbd5e1",
                          backgroundColor: active ? "#061a40" : "#ffffff",
                          color: active ? "#facc15" : "#334155",
                          fontSize: "12px",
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

              {/* Looking to */}
              <div style={{ marginBottom: "14px" }}>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "8px" }}>
                  You're looking to...
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {["Rent", "Sell", "PG/Co-living"].map((item) => {
                    const active = intent === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setIntent(item)}
                        style={{
                          padding: "7px 14px",
                          borderRadius: "999px",
                          border: active ? "1.5px solid #061a40" : "1px solid #cbd5e1",
                          backgroundColor: active ? "#fef9c3" : "#ffffff",
                          color: "#061a40",
                          fontSize: "12px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Number Input */}
              <div style={{ marginBottom: "14px" }}>
                <label
                  htmlFor="owner-phone"
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}
                >
                  Mobile number
                </label>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    border: "1px solid #cbd5e1",
                    borderRadius: "10px",
                    overflow: "hidden",
                    backgroundColor: "#ffffff",
                  }}
                >
                  <span
                    style={{
                      padding: "10px 12px",
                      backgroundColor: "#f8fafc",
                      borderRight: "1px solid #e2e8f0",
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#061a40",
                    }}
                  >
                    +91
                  </span>
                  <input
                    id="owner-phone"
                    type="tel"
                    placeholder="Enter phone no."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{
                      flex: 1,
                      border: "none",
                      outline: "none",
                      padding: "10px 12px",
                      fontSize: "13px",
                      color: "#061a40",
                    }}
                  />
                </div>
                {formMsg && (
                  <div style={{ color: "#dc2626", fontSize: "11.5px", fontWeight: 700, marginTop: "5px" }}>
                    {formMsg}
                  </div>
                )}
              </div>

              <button
                type="submit"
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#facc15",
                  color: "#061a40",
                  fontSize: "14px",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                Proceed
              </button>

              <div
                style={{
                  marginTop: "12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "11.5px",
                  color: "#64748b",
                }}
              >
                <span>Need another way?</span>
                <button
                  type="button"
                  onClick={() => navigate("/contact")}
                  style={{
                    border: "none",
                    background: "none",
                    padding: 0,
                    color: "#061a40",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Contact Support ›
                </button>
              </div>

              <div
                style={{
                  marginTop: "10px",
                  paddingTop: "10px",
                  borderTop: "1px solid #f1f5f9",
                  fontSize: "12px",
                  color: "#475569",
                  textAlign: "center",
                }}
              >
                Existing user?{" "}
                <button
                  type="button"
                  onClick={() => navigate("/login/admin")}
                  style={{
                    border: "none",
                    background: "none",
                    padding: 0,
                    color: "#061a40",
                    fontWeight: 800,
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Login Here
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* LOWER EDITORIAL SECTIONS (Left 65% width on desktop so sticky right card stays beside it) */}
      <main
        style={{
          maxWidth: "1200px",
          margin: "36px auto 72px",
          padding: "0 24px",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 1fr)",
          gap: "32px",
        }}
      >
        <div>
          {/* Why should you list with us */}
          <section style={{ marginBottom: "44px" }}>
            <h2 style={{ margin: "0 0 18px", fontSize: "24px", fontWeight: 800, color: "#061a40" }}>
              Why should you list with us
            </h2>

            <div
              style={{
                borderRadius: "20px",
                border: "1px solid #e2e8f0",
                overflow: "hidden",
                backgroundColor: "#ffffff",
                boxShadow: "0 12px 30px rgba(6, 26, 64, 0.05)",
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1100&q=85"
                alt="Verified property seekers"
                style={{ width: "100%", height: "250px", objectFit: "cover", display: "block" }}
              />
              <div style={{ padding: "24px", textAlign: "center" }}>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#061a40" }}>
                  Active <span style={{ color: "#0a2463" }}>property seekers</span>
                </div>
                <p
                  style={{
                    margin: "8px auto 0",
                    maxWidth: "440px",
                    fontSize: "13.5px",
                    color: "#64748b",
                    lineHeight: 1.6,
                  }}
                >
                  Connect with tenants and home buyers actively searching across verified apartments, villas, studios, and PGs.
                </p>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section style={{ marginBottom: "44px" }}>
            <h2 style={{ margin: "0 0 20px", fontSize: "24px", fontWeight: 800, color: "#061a40" }}>
              How it works
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "16px",
                    padding: "16px 18px",
                    borderRadius: "16px",
                    backgroundColor: "#f8fafc",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      backgroundColor: "#061a40",
                      color: "#facc15",
                      fontWeight: 900,
                      fontSize: "14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {item.step}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "16px", color: "#061a40" }}>
                      {item.title}
                    </div>
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b", lineHeight: 1.55 }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section>
            <h2 style={{ margin: "0 0 16px", fontSize: "24px", fontWeight: 800, color: "#061a40" }}>
              Frequently asked questions
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    style={{
                      borderRadius: "14px",
                      border: "1px solid #e2e8f0",
                      backgroundColor: "#ffffff",
                      overflow: "hidden",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      style={{
                        width: "100%",
                        padding: "16px 18px",
                        border: "none",
                        backgroundColor: "transparent",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        textAlign: "left",
                        fontSize: "14.5px",
                        fontWeight: 800,
                        color: "#061a40",
                        cursor: "pointer",
                      }}
                    >
                      <span>{faq.q}</span>
                      <span style={{ fontSize: "18px", color: "#061a40", fontWeight: 700 }}>
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>

                    {isOpen && (
                      <div
                        style={{
                          padding: "0 18px 16px",
                          fontSize: "13px",
                          color: "#475569",
                          lineHeight: 1.65,
                        }}
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Spacer column on wide screens for sticky right card */}
        <div aria-hidden="true" />
      </main>
    </div>
  );
}