import { useEffect, useRef, useState } from "react";

const initialPermission = () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return window.Notification.permission;
};

export function App() {
  const [permission, setPermission] = useState(initialPermission);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [delay, setDelay] = useState("5");
  const [notifications, setNotifications] = useState([]);
  const [feedback, setFeedback] = useState("");

  const timers = useRef(new Map());
  const nextId = useRef(1);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => clearTimeout(timer));
      timers.current.clear();
    };
  }, []);

  const requestPermission = async () => {
    if (permission === "unsupported") {
      setFeedback("Browser notifications are not supported.");
      return;
    }

    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);

      if (result === "granted") {
        setFeedback("Notification permission granted.");
      } else if (result === "denied") {
        setFeedback("Notification permission denied.");
      } else {
        setFeedback("Notification permission was not granted.");
      }
    } catch {
      setFeedback("Unable to request notification permission.");
    }
  };

  const scheduleNotification = (event) => {
    event.preventDefault();
    setFeedback("");

    if (permission !== "granted") {
      setFeedback("Notification permission is required.");
      return;
    }

    if (typeof window === "undefined" || !("Notification" in window)) {
      setFeedback("Browser notifications are not supported.");
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    const delaySeconds = Number(delay);

    if (!trimmedTitle || !trimmedMessage) {
      setFeedback("Title and message are required.");
      return;
    }

    if (
      !Number.isInteger(delaySeconds) ||
      delaySeconds < 1 ||
      delaySeconds > 60
    ) {
      setFeedback("Delay must be between 1 and 60 seconds.");
      return;
    }

    const id = nextId.current++;

    const notification = {
      id,
      title: trimmedTitle,
      message: trimmedMessage,
      delay: delaySeconds,
      status: "pending",
    };

    setNotifications((current) => [...current, notification]);

    const timer = setTimeout(() => {
      timers.current.delete(id);

      try {
        new window.Notification(trimmedTitle, {
          body: trimmedMessage,
        });

        setNotifications((current) =>
          current.map((item) =>
            item.id === id ? { ...item, status: "delivered" } : item,
          ),
        );
      } catch {
        setNotifications((current) =>
          current.map((item) =>
            item.id === id ? { ...item, status: "failed" } : item,
          ),
        );
      }
    }, delaySeconds * 1000);

    timers.current.set(id, timer);

    setTitle("");
    setMessage("");
    setDelay("5");
    setFeedback("Notification scheduled successfully.");
  };

  const cancelNotification = (id) => {
    const timer = timers.current.get(id);

    if (!timer) return;

    clearTimeout(timer);
    timers.current.delete(id);

    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status: "cancelled" } : item,
      ),
    );

    setFeedback("Notification cancelled.");
  };

  const permissionLabel =
    {
      default: "Permission not requested",
      granted: "Permission granted",
      denied: "Permission denied",
      unsupported: "Notifications unsupported",
    }[permission] || "Unknown permission state";

  return (
    <main
      data-testid="notification-center"
      style={{
        maxWidth: "680px",
        margin: "40px auto",
        padding: "28px",
        fontFamily: "Arial, sans-serif",
        color: "#202938",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "14px",
        boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
      }}
    >
      <header style={{ marginBottom: "28px" }}>
        <h1>Browser Notification Center</h1>
        <p style={{ color: "#64748b" }}>
          Schedule and manage your local browser notifications.
        </p>
      </header>

      <section style={{ marginBottom: "28px" }}>
        <h2>Notification Permission</h2>

        <p data-testid="permission-status" aria-live="polite">
          {permissionLabel}
        </p>

        <button
          type="button"
          data-testid="request-permission"
          onClick={requestPermission}
          disabled={
            permission === "granted" ||
            permission === "denied" ||
            permission === "unsupported"
          }
        >
          Request Permission
        </button>
      </section>

      <section style={{ marginBottom: "28px" }}>
        <h2>Schedule Notification</h2>

        <form
          onSubmit={scheduleNotification}
          style={{
            display: "grid",
            gap: "14px",
          }}
        >
          <label>
            Notification Title
            <input
              data-testid="notification-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter notification title"
              required
              style={inputStyle}
            />
          </label>

          <label>
            Notification Message
            <textarea
              data-testid="notification-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Enter notification message"
              required
              rows={3}
              style={inputStyle}
            />
          </label>

          <label>
            Delay (seconds)
            <input
              data-testid="notification-delay"
              type="number"
              min="1"
              max="60"
              step="1"
              value={delay}
              onChange={(event) => setDelay(event.target.value)}
              required
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            data-testid="schedule-notification"
            disabled={permission !== "granted"}
          >
            Schedule Notification
          </button>
        </form>
      </section>

      {feedback && (
        <p role="status" aria-live="polite">
          {feedback}
        </p>
      )}

      {permission === "unsupported" && (
        <p role="alert">Your browser does not support the Notification API.</p>
      )}

      {permission === "denied" && (
        <p role="alert">
          Notifications are blocked. Enable them in your browser settings.
        </p>
      )}

      <section>
        <h2>Scheduled Notifications</h2>

        <div data-testid="notification-list">
          {notifications.length === 0 ? (
            <p>No notifications scheduled yet.</p>
          ) : (
            notifications.map((notification) => (
              <article
                key={notification.id}
                data-testid="notification-item"
                style={{
                  padding: "14px",
                  marginBottom: "12px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
              >
                <h3>{notification.title}</h3>

                <p>{notification.message}</p>

                <p>Delay: {notification.delay} seconds</p>

                <p>
                  Status: <strong>{notification.status}</strong>
                </p>

                {notification.status === "pending" && (
                  <button
                    type="button"
                    data-testid="cancel-notification"
                    onClick={() => cancelNotification(notification.id)}
                  >
                    Cancel
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "10px",
  marginTop: "6px",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  fontSize: "14px",
};
