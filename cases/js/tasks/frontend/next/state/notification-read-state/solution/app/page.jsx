"use client";

import { useState } from "react";

const initialNotifications = [
  { id: 1, message: "Welcome to Mitii Bench", read: false },
  { id: 2, message: "Your project has been updated", read: false },
  { id: 3, message: "Your account is ready", read: false },
];

export default function Page() {
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  function toggleReadState(id) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, read: !notification.read }
          : notification,
      ),
    );
  }

  function markAllAsRead() {
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read: true,
      })),
    );
  }

  return (
    <main style={{ maxWidth: "600px", margin: "2rem auto", padding: "1rem" }}>
      <h1>Notifications</h1>

      <p>
        Unread notifications:{" "}
        <span data-testid="unread-count">{unreadCount}</span>
      </p>

      <button type="button" data-testid="mark-all-read" onClick={markAllAsRead}>
        Mark all as read
      </button>

      <ul
        data-testid="notification-list"
        style={{ padding: 0, listStyle: "none" }}
      >
        {notifications.map((notification) => (
          <li
            key={notification.id}
            data-testid={`notification-item-${notification.id}`}
            style={{
              marginTop: "1rem",
              padding: "1rem",
              border: "1px solid #ccc",
              borderRadius: "8px",
            }}
          >
            <p>{notification.message}</p>
            <p>{notification.read ? "Read" : "Unread"}</p>

            <button
              type="button"
              data-testid={`toggle-read-${notification.id}`}
              onClick={() => toggleReadState(notification.id)}
            >
              {notification.read ? "Mark as unread" : "Mark as read"}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
