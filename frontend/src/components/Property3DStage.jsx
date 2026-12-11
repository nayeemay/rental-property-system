import { useState } from "react";

const ROOM_SCENES = [
  {
    id: "living",
    label: "Living Room",
    badge: "3D Depth Stage",
    caption: "Sunlit living zone with acoustic glass & open layout",
    accent: "#2563eb",
    gradient: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0ea5e9 100%)",
  },
  {
    id: "bedroom",
    label: "Master Suite",
    badge: "3D Depth Stage",
    caption: "Wardrobe wall, cross-ventilation & balcony view",
    accent: "#0d9488",
    gradient: "linear-gradient(135deg, #0f172a 0%, #115e59 60%, #14b8a6 100%)",
  },
  {
    id: "balcony",
    label: "Sky Balcony",
    badge: "3D Depth Stage",
    caption: "Bengaluru breeze deck with evening city lighting",
    accent: "#d97706",
    gradient: "linear-gradient(135deg, #1e1b4b 0%, #7c2d12 60%, #f59e0b 100%)",
  },
];

export default function Property3DStage({ property }) {
  const [sceneId, setSceneId] = useState("living");
  const [zoom, setZoom] = useState(1);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const activeScene = ROOM_SCENES.find((s) => s.id === sceneId) || ROOM_SCENES[0];
  const coverImage =
    property?.imageUrl ||
    (Array.isArray(property?.images) && property.images[0]) ||
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80";

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number((-(py - 0.5) * 18).toFixed(2)),
      ry: Number(((px - 0.5) * 22).toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        borderRadius: "20px",
        padding: "22px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 14px 32px rgba(15, 23, 42, 0.08)",
      }}
    >
      {/* Top Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {ROOM_SCENES.map((scene) => {
            const active = scene.id === sceneId;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => setSceneId(scene.id)}
                style={{
                  padding: "7px 13px",
                  borderRadius: "999px",
                  border: active ? `1px solid ${scene.accent}` : "1px solid #cbd5e1",
                  backgroundColor: active ? scene.accent : "#f8fafc",
                  color: active ? "#ffffff" : "#334155",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {scene.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.1).toFixed(2))))}
            style={{
              padding: "6px 11px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              fontWeight: 700,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            −
          </button>
          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#475569",
              minWidth: "46px",
              textAlign: "center",
            }}
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
            style={{
              padding: "6px 11px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              fontWeight: 700,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            +
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              resetTilt();
            }}
            style={{
              padding: "6px 11px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              fontWeight: 600,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
        style={{
          perspective: "1100px",
          borderRadius: "16px",
          overflow: "hidden",
          background: activeScene.gradient,
          padding: "24px",
          minHeight: "290px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          cursor: "grab",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "680px",
            borderRadius: "16px",
            overflow: "hidden",
            position: "relative",
            transformStyle: "preserve-3d",
            transform: `scale(${zoom}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: "transform 0.14s ease-out",
            boxShadow: "0 24px 50px rgba(0, 0, 0, 0.35)",
            border: "1px solid rgba(255, 255, 255, 0.25)",
          }}
        >
          <img
            src={coverImage}
            alt={property?.title || activeScene.label}
            style={{
              width: "100%",
              height: "240px",
              objectFit: "cover",
              display: "block",
            }}
          />

          {/* Dynamic Specular Light Overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28), transparent 55%)`,
            }}
          />

          {/* Floating 3D Depth Layer Info */}
          <div
            style={{
              position: "absolute",
              left: "16px",
              right: "16px",
              bottom: "14px",
              transform: "translateZ(28px)",
              backgroundColor: "rgba(15, 23, 42, 0.78)",
              backdropFilter: "blur(8px)",
              color: "#ffffff",
              padding: "12px 16px",
              borderRadius: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              <div style={{ fontSize: "14px", fontWeight: 800 }}>
                {property?.title || "RentEase Residence"} — {activeScene.label}
              </div>
              <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "2px" }}>
                {activeScene.caption}
              </div>
            </div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "999px",
                backgroundColor: activeScene.accent,
                color: "#ffffff",
              }}
            >
              {activeScene.badge}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}