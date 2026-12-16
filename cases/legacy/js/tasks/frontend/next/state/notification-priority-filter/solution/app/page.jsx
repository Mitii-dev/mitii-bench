"use client";

import { useState } from "react";

const INITIAL_NOTIFICATIONS = [
  { id: "notification-1", title: "Notification 1", priority: "High" },
  { id: "notification-2", title: "Notification 2", priority: "High" },
  { id: "notification-3", title: "Notification 3", priority: "Medium" },
  { id: "notification-4", title: "Notification 4", priority: "Medium" },
  { id: "notification-5", title: "Notification 5", priority: "Low" },
  { id: "notification-6", title: "Notification 6", priority: "Low" },
];

const PRIORITIES = ["High", "Medium", "Low"];

export default function HomePage() {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [activeFilter, setActiveFilter] = useState("All");

  function changePriority(id, priority) {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id ? { ...notification, priority } : notification,
      ),
    );
  }

  const counts = {
    High: notifications.filter((item) => item.priority === "High").length,
    Medium: notifications.filter((item) => item.priority === "Medium").length,
    Low: notifications.filter((item) => item.priority === "Low").length,
  };

  const filteredNotifications =
    activeFilter === "All"
      ? notifications
      : notifications.filter(
          (notification) => notification.priority === activeFilter,
        );

  return (
    <main>
      <h1>Notification Priority Filter</h1>

      <section>
        <h2>Priority Counts</h2>
        <p>
          High: <span data-testid="count-high">{counts.High}</span>
        </p>
        <p>
          Medium: <span data-testid="count-medium">{counts.Medium}</span>
        </p>
        <p>
          Low: <span data-testid="count-low">{counts.Low}</span>
        </p>
      </section>

      <section>
        <h2>Filter Notifications</h2>

        <button
          type="button"
          data-testid="filter-all"
          onClick={() => setActiveFilter("All")}
        >
          All
        </button>

        {PRIORITIES.map((priority) => (
          <button
            key={priority}
            type="button"
            data-testid={`filter-${priority.toLowerCase()}`}
            onClick={() => setActiveFilter(priority)}
          >
            {priority}
          </button>
        ))}
      </section>

      <section data-testid="notification-list">
        <h2>Notifications</h2>

        {filteredNotifications.map((notification) => (
          <article key={notification.id} data-testid={notification.id}>
            <h3>{notification.title}</h3>
            <p>Priority: {notification.priority}</p>

            {PRIORITIES.map((priority) => (
              <button
                key={priority}
                type="button"
                data-testid={`set-${priority.toLowerCase()}-${notification.id}`}
                onClick={() => changePriority(notification.id, priority)}
              >
                Set {priority}
              </button>
            ))}
          </article>
        ))}
      </section>
    </main>
  );
}
