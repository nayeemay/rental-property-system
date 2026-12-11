import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const INQUIRY_TOPICS = [
  "Property Visit & Tour Scheduling",
  "Rent & Security Deposit Query",
  "List a Property on RentEase",
  "Account or Technical Support",
  "General Feedback",
];

const SUPPORT_CHANNELS = [
  {
    title: "Support Email",
    detail: "support@rentease.in",
    sub: "Replies within 2 business hours",
  },
  {
    title: "Tenant & Owner Helpline",
    detail: "+91 80 4123 9870",
    sub: "Mon – Sat • 9:00 AM to 7:00 PM IST",
  },
  {
    title: "Bengaluru Office",
    detail: "100 Feet Road, Indiranagar, Bengaluru",
    sub: "Karnataka 560038",
  },
];

const FAQS = [
  {
    q: "How do I schedule a property visit?",
    a: "Click 'Book Tour' on any listing on the Home page or inside your User Dashboard, pick your preferred date and time slot, and confirm.",
  },
  {
    q: "When can I write a verified review?",
    a: "Once your scheduled visit is approved by the Admin, a 'Write Review' button automatically appears on that visit in your User Dashboard.",
  },
  {
    q: "What property types are available on RentEase?",
    a: "RentEase supports Apartments, Villas, Studios, PGs, and Hostels across Bengaluru, Mysuru, Hyderabad, Pune, Chennai, and Mumbai.",
  },
];

export default function Contact() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const dashboardRoute =
    user?.role === "admin" || user?.role === "owner" ? "/admin" : "/tenant";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await api.post("/contact", {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message: `[${topic}] ${message.trim()}`,
      });
      setMessage("");
      setPhone("");
      setSuccessMsg("Message sent! Our team will get back to you shortly.");
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || "Could not send message. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "11px 13px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    fontSize: "13px",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        color: "#0f172a",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Top Navbar */}
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
          <div
            onClick={() => navigate("/")}
            style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
          >
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "9px",
                backgroundColor: "#c2410c",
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
          </div>

          <nav style={{ display: "flex", alignItems: "center", gap: "22px", fontSize: "14px" }}>
            <button
              type="button"
              onClick={() => navigate("/")}
              style={{
                border: "none",
                background: "none",
                padding: 0,
                color: "#475569",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate("/login/admin")}
              style={{
                border: "none",
                background: "none",
                padding: 0,
                color: "#475569",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Admin Portal
            </button>
            <span style={{ color: "#0f172a", fontSize: "14px", fontWeight: 700 }}>
              Contact
            </span>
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
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  My Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  style={{
                    padding: "8px 14px",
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
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login/tenant")}
                style={{
                  padding: "8px 16px",
                  borderRadius: "999px",
                  border: "none",
                  backgroundColor: "#0f172a",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                User Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{
          maxWidth: "1120px",
          margin: "0 auto",
          padding: "44px 24px 72px",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", maxWidth: "620px", margin: "0 auto" }}>
          <div
            style={{
              display: "inline-block",
              padding: "5px 14px",
              borderRadius: "999px",
              backgroundColor: "#ffedd5",
              color: "#c2410c",
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            Get In Touch
          </div>
          <h1 style={{ margin: 0, fontSize: "34px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Contact RentEase Support
          </h1>
          <p style={{ margin: "10px 0 0", fontSize: "14px", color: "#64748b", lineHeight: 1.6 }}>
            Have questions about a property tour, rental terms, or listing your home? Reach out directly below and our team will respond promptly.
          </p>
        </div>

        {/* Support Info Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "16px",
          }}
        >
          {SUPPORT_CHANNELS.map((item) => (
            <div
              key={item.title}
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                padding: "20px",
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 800, color: "#c2410c", textTransform: "uppercase" }}>
                {item.title}
              </div>
              <div style={{ fontSize: "15px", fontWeight: 800, marginTop: "6px" }}>
                {item.detail}
              </div>
              <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                {item.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Form + Quick FAQs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "24px",
            alignItems: "start",
          }}
        >
          {/* Form Card */}
          <form
            onSubmit={handleSubmit}
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              border: "1px solid #e2e8f0",
              padding: "28px",
              boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800 }}>Send Us a Message</h2>

            {successMsg && (
              <div
                style={{
                  padding: "11px 14px",
                  borderRadius: "10px",
                  backgroundColor: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#065f46",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                {successMsg}
              </div>
            )}

            {errorMsg && (
              <div
                style={{
                  padding: "11px 14px",
                  borderRadius: "10px",
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                {errorMsg}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nayeema Banu"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="+91 98450 11223"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  style={inputStyle}
                >
                  {INQUIRY_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "5px" }}>
                Message
              </label>
              <textarea
                rows={4}
                required
                placeholder="Tell us how we can help you..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              style={{
                padding: "12px 20px",
                borderRadius: "10px",
                border: "none",
                backgroundColor: "#0f172a",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {sending ? "Sending Message..." : "Send Message"}
            </button>
          </form>

          {/* FAQs Card */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              border: "1px solid #e2e8f0",
              padding: "28px",
              boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800 }}>
              Frequently Asked Questions
            </h2>

            {FAQS.map((faq) => (
              <div
                key={faq.q}
                style={{
                  padding: "14px",
                  borderRadius: "12px",
                  backgroundColor: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>
                  {faq.q}
                </div>
                <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}