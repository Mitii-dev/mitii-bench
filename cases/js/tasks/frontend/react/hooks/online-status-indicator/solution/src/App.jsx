import { useEffect, useState } from "react";

export function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <main>
      <h1>Network Status</h1>

      <div
        role="status"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 12px",
          borderRadius: "6px",
          backgroundColor: isOnline ? "#dcfce7" : "#fee2e2",
          color: isOnline ? "#166534" : "#991b1b",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            backgroundColor: isOnline ? "#16a34a" : "#dc2626",
          }}
        />
        {isOnline ? "Online" : "Offline"}
      </div>
    </main>
  );
}
