import { useCallback, useEffect, useState } from "react";

const CAPABILITY_CONFIG = [
  {
    id: "notifications",
    name: "Notifications",
    permissionName: null,
  },
  {
    id: "geolocation",
    name: "Geolocation",
    permissionName: "geolocation",
  },
  {
    id: "clipboard",
    name: "Clipboard",
    permissionName: null,
  },
  {
    id: "camera",
    name: "Camera",
    permissionName: "camera",
  },
  {
    id: "microphone",
    name: "Microphone",
    permissionName: "microphone",
  },
];

function getSupportStatus(id) {
  switch (id) {
    case "notifications":
      return typeof window !== "undefined" && "Notification" in window;

    case "geolocation":
      return (
        typeof navigator !== "undefined" &&
        typeof navigator.geolocation?.getCurrentPosition === "function"
      );

    case "clipboard":
      return (
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard?.writeText === "function"
      );

    case "camera":
    case "microphone":
      return (
        typeof navigator !== "undefined" &&
        typeof navigator.mediaDevices?.getUserMedia === "function"
      );

    default:
      return false;
  }
}

function getInitialPermission(id, supported) {
  if (!supported) {
    return "Not applicable";
  }

  if (id === "notifications") {
    const permission = window.Notification.permission;

    return permission || "Unknown";
  }

  if (id === "clipboard") {
    return "Not applicable";
  }

  return "Unknown";
}

function getRecommendation(capability) {
  if (!capability.supported) {
    switch (capability.id) {
      case "notifications":
        return "Use an in-app notification or status message instead.";

      case "geolocation":
        return "Ask the user to enter their location manually.";

      case "clipboard":
        return "Provide selectable text so the user can copy it manually.";

      case "camera":
        return "Offer an image upload option instead.";

      case "microphone":
        return "Allow the user to upload an audio recording instead.";

      default:
        return "Use an alternative that does not require this capability.";
    }
  }

  if (capability.permission === "denied") {
    switch (capability.id) {
      case "notifications":
        return "The user can enable notifications in browser settings.";

      case "geolocation":
        return "Ask the user to enable location access in browser settings.";

      case "camera":
        return "Ask the user to allow camera access in browser settings.";

      case "microphone":
        return "Ask the user to allow microphone access in browser settings.";

      default:
        return "Check browser permissions before using this capability.";
    }
  }

  if (
    capability.permission === "prompt" ||
    capability.permission === "default"
  ) {
    return "Explain why this capability is needed before requesting access.";
  }

  if (capability.permission === "Unknown") {
    return "Permission status could not be determined; check browser settings if needed.";
  }

  if (capability.permission === "Not applicable") {
    return "This capability is available without a queryable permission state.";
  }

  return "Capability is available. Check permission again before use.";
}

async function inspectCapabilities() {
  const capabilities = CAPABILITY_CONFIG.map((config) => {
    const supported = getSupportStatus(config.id);

    return {
      ...config,
      supported,
      permission: getInitialPermission(config.id, supported),
      recommendation: "",
    };
  });

  const permissionsApi =
    typeof navigator !== "undefined" &&
    navigator.permissions &&
    typeof navigator.permissions.query === "function"
      ? navigator.permissions
      : null;

  if (permissionsApi) {
    await Promise.all(
      capabilities.map(async (capability) => {
        if (!capability.supported || !capability.permissionName) {
          return;
        }

        try {
          const result = await permissionsApi.query({
            name: capability.permissionName,
          });

          capability.permission = result.state || "Unknown";
        } catch {
          capability.permission = "Unknown";
        }
      }),
    );
  }

  return capabilities.map((capability) => ({
    ...capability,
    recommendation: getRecommendation(capability),
  }));
}

export function App() {
  const [capabilities, setCapabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refreshCapabilities = useCallback(async () => {
    setLoading(true);

    try {
      const results = await inspectCapabilities();

      setCapabilities(results);
      setLastUpdated(new Date().toLocaleTimeString());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCapabilities();
  }, [refreshCapabilities]);

  return (
    <main
      data-testid="device-capability-inspector"
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 8px" }}>Device Capability Inspector</h1>

          <p style={{ margin: 0, color: "#64748b" }}>
            Review browser API support, permissions, and alternatives.
          </p>
        </div>

        <button
          type="button"
          data-testid="refresh-capabilities"
          onClick={refreshCapabilities}
          disabled={loading}
          style={{
            padding: "10px 16px",
            border: "none",
            borderRadius: "8px",
            background: loading ? "#94a3b8" : "#2563eb",
            color: "#fff",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {loading && (
        <p
          data-testid="inspection-loading"
          role="status"
          style={{ color: "#64748b" }}
        >
          Inspecting browser capabilities...
        </p>
      )}

      {!loading && (
        <>
          <section
            data-testid="capability-list"
            aria-label="Browser capabilities"
            style={{
              display: "grid",
              gap: "12px",
            }}
          >
            {capabilities.map((capability) => (
              <article
                key={capability.id}
                data-testid="capability-item"
                data-capability={capability.id}
                style={{
                  padding: "18px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  background: "#f8fafc",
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
                  <h2
                    data-testid="capability-name"
                    style={{ margin: 0, fontSize: "18px" }}
                  >
                    {capability.name}
                  </h2>

                  <span
                    data-testid="capability-support"
                    style={{
                      fontWeight: 600,
                      color: capability.supported ? "#15803d" : "#b91c1c",
                    }}
                  >
                    {capability.supported ? "Supported" : "Unsupported"}
                  </span>
                </div>

                <p style={{ margin: "12px 0 6px" }}>
                  <strong>Permission:</strong>{" "}
                  <span data-testid="capability-permission">
                    {capability.permission}
                  </span>
                </p>

                <p
                  data-testid="capability-recommendation"
                  style={{
                    margin: "8px 0 0",
                    color: "#475569",
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Recommendation:</strong> {capability.recommendation}
                </p>
              </article>
            ))}
          </section>

          <p
            style={{
              marginTop: "20px",
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            Last inspected: {lastUpdated || "Not available"}
          </p>
        </>
      )}
    </main>
  );
}
