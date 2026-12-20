import React, { useMemo, useState } from "react";
import { initialPreferences, channels } from "../src/preferences.js";
import "./App.css";

const getId = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const clone = (value) => JSON.parse(JSON.stringify(value));

const initialSettings = {
  preferences: initialPreferences.map((item) => ({
    ...item,
    id: getId(item.title),
  })),
  frequency: "Instant",
  quietHours: false,
  quietStart: "22:00",
  quietEnd: "08:00",
};

export function App() {
  const [settings, setSettings] = useState(() => clone(initialSettings));
  const [savedSettings, setSavedSettings] = useState(() =>
    clone(initialSettings),
  );

  const [activePage, setActivePage] = useState("overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState("");

  const hasChanges = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(savedSettings),
    [settings, savedSettings],
  );

  const totalChannels = settings.preferences.length * channels.length;

  const enabledCount = settings.preferences.reduce(
    (total, preference) =>
      total + channels.filter((channel) => preference[channel]).length,
    0,
  );

  const enabledPercentage = Math.round((enabledCount / totalChannels) * 100);

  const updatePreference = (id, channel, checked) => {
    setSettings((current) => ({
      ...current,
      preferences: current.preferences.map((preference) =>
        preference.id === id
          ? { ...preference, [channel]: checked }
          : preference,
      ),
    }));
  };

  const toggleAll = (enabled) => {
    setSettings((current) => ({
      ...current,
      preferences: current.preferences.map((preference) => ({
        ...preference,
        email: enabled,
        push: enabled,
        sms: enabled,
      })),
    }));
  };

  const updateSetting = (key, value) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const saveChanges = () => {
    setSavedSettings(clone(settings));
    setToast("Your notification settings have been saved.");
  };

  const discardChanges = () => {
    setSettings(clone(savedSettings));
    setToast("Your changes have been discarded.");
  };

  const filteredPreferences = settings.preferences.filter((preference) => {
    const matchesSearch = `${preference.title} ${preference.description}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const activeChannels = channels.filter(
      (channel) => preference[channel],
    ).length;

    const matchesFilter =
      filter === "all" ||
      (filter === "enabled" && activeChannels > 0) ||
      (filter === "disabled" && activeChannels === 0);

    return matchesSearch && matchesFilter;
  });

  const allEnabled = enabledCount === totalChannels;
  const allDisabled = enabledCount === 0;

  return (
    <div className="app-shell" data-testid="notification-dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <div>
            <h2>Notify</h2>
            <span>Settings Center</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          <button
            className={activePage === "overview" ? "active" : ""}
            data-testid="nav-overview"
            onClick={() => setActivePage("overview")}
          >
            <span>▦</span> Overview
          </button>

          <button
            className={activePage === "notifications" ? "active" : ""}
            data-testid="nav-notifications"
            onClick={() => setActivePage("notifications")}
          >
            <span>♧</span> Notifications
          </button>

          <button
            className={activePage === "delivery" ? "active" : ""}
            data-testid="nav-delivery"
            onClick={() => setActivePage("delivery")}
          >
            <span>◷</span> Delivery Settings
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="avatar">JD</div>
          <div>
            <strong>Jane Doe</strong>
            <span>Personal Workspace</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Settings / </span>
            <strong>
              {activePage === "overview"
                ? "Overview"
                : activePage === "notifications"
                  ? "Notifications"
                  : "Delivery Settings"}
            </strong>
          </div>

          <div className="topbar-status">
            <span className="status-dot" />
            All systems operational
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">PREFERENCES CENTER</span>
              <h1>
                {activePage === "overview"
                  ? "Notification Settings"
                  : activePage === "notifications"
                    ? "Notifications"
                    : "Delivery Settings"}
              </h1>
              <p>
                Manage how and when you receive notifications across all your
                channels.
              </p>
            </div>

            <div className="heading-actions">
              <button
                className="button secondary"
                data-testid="reset-changes"
                disabled={!hasChanges}
                onClick={discardChanges}
              >
                Discard
              </button>

              <button
                className="button primary"
                data-testid="save-changes"
                disabled={!hasChanges}
                onClick={saveChanges}
              >
                Save Changes
              </button>
            </div>
          </div>

          <div className="save-indicator" data-testid="save-status">
            <span className={`status-dot ${hasChanges ? "warning" : ""}`} />
            {hasChanges ? "Unsaved changes" : "All changes saved"}
          </div>

          {activePage === "overview" && (
            <>
              <div className="stats-grid">
                <article className="stat-card">
                  <div className="stat-icon purple">▤</div>
                  <span>Total Channels</span>
                  <h2 data-testid="total-channels">{totalChannels}</h2>
                  <small>Across all preferences</small>
                </article>

                <article className="stat-card">
                  <div className="stat-icon green">✓</div>
                  <span>Enabled Channels</span>
                  <h2 data-testid="enabled-count">{enabledCount}</h2>
                  <small>Currently active</small>
                </article>

                <article className="stat-card">
                  <div className="stat-icon blue">◔</div>
                  <span>Enabled Percentage</span>
                  <h2 data-testid="enabled-percentage">{enabledPercentage}%</h2>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${enabledPercentage}%` }}
                    />
                  </div>
                </article>

                <article className="stat-card">
                  <div className="stat-icon orange">◷</div>
                  <span>Delivery Frequency</span>
                  <h2
                    className="frequency-value"
                    data-testid="delivery-frequency-summary"
                  >
                    {settings.frequency}
                  </h2>
                  <small>Current delivery schedule</small>
                </article>
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Channel Summary</h2>
                    <p>Notification activity across delivery channels.</p>
                  </div>
                  <button
                    className="button secondary"
                    onClick={() => setActivePage("notifications")}
                  >
                    Manage Channels →
                  </button>
                </div>

                <div className="channel-grid">
                  {channels.map((channel) => {
                    const count = settings.preferences.filter(
                      (preference) => preference[channel],
                    ).length;

                    return (
                      <div
                        className="channel-card"
                        key={channel}
                        data-testid={`channel-summary-${channel}`}
                      >
                        <div className="channel-header">
                          <strong>
                            {channel.charAt(0).toUpperCase() + channel.slice(1)}
                          </strong>
                          <span className="channel-badge">
                            {count} / {settings.preferences.length}
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${
                                (count / settings.preferences.length) * 100
                              }%`,
                            }}
                          />
                        </div>
                        <small>{count} preferences enabled</small>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activePage === "notifications" && (
            <>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Notification Preferences</h2>
                    <p>Choose which channels receive each notification.</p>
                  </div>
                  <div className="bulk-actions">
                    <button
                      className="button secondary"
                      data-testid="enable-all"
                      disabled={allEnabled}
                      onClick={() => toggleAll(true)}
                    >
                      Enable All
                    </button>
                    <button
                      className="button secondary"
                      data-testid="disable-all"
                      disabled={allDisabled}
                      onClick={() => toggleAll(false)}
                    >
                      Disable All
                    </button>
                  </div>
                </div>

                <div className="filter-bar">
                  <div className="search-box">
                    <span>⌕</span>
                    <input
                      data-testid="preference-search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search preferences..."
                    />
                  </div>

                  <select
                    data-testid="preference-filter"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                  >
                    <option value="all">All Preferences</option>
                    <option value="enabled">Enabled</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>

                <div className="preference-list" data-testid="preference-list">
                  {filteredPreferences.map((preference) => (
                    <article
                      className="preference-card"
                      key={preference.id}
                      data-testid={`preference-${preference.id}`}
                    >
                      <div className="preference-info">
                        <div className="preference-icon">
                          {preference.title.charAt(0)}
                        </div>
                        <div>
                          <h3 data-testid={`preference-title-${preference.id}`}>
                            {preference.title}
                          </h3>
                          <span
                            className="category"
                            data-testid={`preference-category-${preference.id}`}
                          >
                            {preference.category}
                          </span>
                          <p>{preference.description}</p>
                        </div>
                      </div>

                      <div className="channel-toggles">
                        {channels.map((channel) => (
                          <label className="toggle-label" key={channel}>
                            <span>
                              {channel.charAt(0).toUpperCase() +
                                channel.slice(1)}
                            </span>
                            <input
                              type="checkbox"
                              role="switch"
                              checked={preference[channel]}
                              data-testid={`${preference.id}-${channel}`}
                              onChange={(event) =>
                                updatePreference(
                                  preference.id,
                                  channel,
                                  event.target.checked,
                                )
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </article>
                  ))}

                  {filteredPreferences.length === 0 && (
                    <div className="empty-state" data-testid="empty-state">
                      <div className="empty-icon">⌕</div>
                      <h3>No preferences found</h3>
                      <p>
                        Try adjusting your search or filter to find notification
                        preferences.
                      </p>
                      <button
                        className="button secondary"
                        data-testid="clear-filters"
                        onClick={() => {
                          setSearch("");
                          setFilter("all");
                        }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {activePage === "delivery" && (
            <section className="panel delivery-panel">
              <div className="panel-heading">
                <div>
                  <h2>Delivery Preferences</h2>
                  <p>Configure your notification schedule.</p>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <h3>Delivery Frequency</h3>
                  <p>Choose how frequently notifications are delivered.</p>
                </div>
                <select
                  data-testid="delivery-frequency"
                  value={settings.frequency}
                  onChange={(event) =>
                    updateSetting("frequency", event.target.value)
                  }
                >
                  <option value="Instant">Instant</option>
                  <option value="Daily Digest">Daily Digest</option>
                  <option value="Weekly Digest">Weekly Digest</option>
                </select>
              </div>

              <div className="setting-row">
                <div>
                  <h3>Quiet Hours</h3>
                  <p>Pause notifications during your preferred hours.</p>
                </div>
                <input
                  type="checkbox"
                  role="switch"
                  checked={settings.quietHours}
                  data-testid="quiet-hours-toggle"
                  onChange={(event) =>
                    updateSetting("quietHours", event.target.checked)
                  }
                />
              </div>

              <div className="time-settings">
                <label>
                  <span>Start Time</span>
                  <input
                    type="time"
                    data-testid="quiet-hours-start"
                    value={settings.quietStart}
                    disabled={!settings.quietHours}
                    onChange={(event) =>
                      updateSetting("quietStart", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span>End Time</span>
                  <input
                    type="time"
                    data-testid="quiet-hours-end"
                    value={settings.quietEnd}
                    disabled={!settings.quietHours}
                    onChange={(event) =>
                      updateSetting("quietEnd", event.target.value)
                    }
                  />
                </label>
              </div>

              <div className="quiet-note">
                <span>ⓘ</span>
                Quiet hours suppress notifications during the configured time
                window. Your settings will be applied when saved.
              </div>
            </section>
          )}

          <footer className="page-footer">
            <span>Notification Settings Center</span>
            <span>Changes apply after saving.</span>
          </footer>
        </section>
      </main>

      {toast && (
        <div className="toast" data-testid="toast" role="status">
          <span className="toast-check">✓</span>
          <span>{toast}</span>
          <button
            data-testid="dismiss-toast"
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
