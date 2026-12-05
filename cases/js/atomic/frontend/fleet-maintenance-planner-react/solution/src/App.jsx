import { useMemo, useState } from "react";

const TODAY = "2026-12-04";

const INITIAL_VEHICLES = [
  {
    id: "V-101",
    registration: "KA 03 MN 4102",
    make: "Tata",
    model: "Ace Gold",
    odometer: 48200,
  },
  {
    id: "V-102",
    registration: "KA 05 AB 7821",
    make: "Mahindra",
    model: "Bolero Pickup",
    odometer: 73600,
  },
  {
    id: "V-103",
    registration: "KA 01 CD 2250",
    make: "Ashok Leyland",
    model: "Dost+",
    odometer: 29100,
  },
  {
    id: "V-104",
    registration: "KA 51 EF 9034",
    make: "Tata",
    model: "407 Gold",
    odometer: 91500,
  },
  {
    id: "V-105",
    registration: "KA 02 GH 6618",
    make: "Eicher",
    model: "Pro 2049",
    odometer: 55800,
  },
];

const INITIAL_MAINTENANCE = [
  {
    id: "M-201",
    vehicleId: "V-101",
    task: "Engine oil and filter",
    intervalKm: 10000,
    intervalDays: 180,
    lastServiceOdometer: 40000,
    lastServiceDate: "2026-06-01",
  },
  {
    id: "M-202",
    vehicleId: "V-101",
    task: "Brake inspection",
    intervalKm: 15000,
    intervalDays: 180,
    lastServiceOdometer: 35000,
    lastServiceDate: "2026-05-01",
  },
  {
    id: "M-203",
    vehicleId: "V-102",
    task: "Engine oil and filter",
    intervalKm: 10000,
    intervalDays: 180,
    lastServiceOdometer: 68000,
    lastServiceDate: "2026-07-01",
  },
  {
    id: "M-204",
    vehicleId: "V-102",
    task: "Tyre rotation",
    intervalKm: 12000,
    intervalDays: 120,
    lastServiceOdometer: 65000,
    lastServiceDate: "2026-08-01",
  },
  {
    id: "M-205",
    vehicleId: "V-103",
    task: "Engine oil and filter",
    intervalKm: 10000,
    intervalDays: 180,
    lastServiceOdometer: 25000,
    lastServiceDate: "2026-09-01",
  },
  {
    id: "M-206",
    vehicleId: "V-103",
    task: "Battery inspection",
    intervalKm: 15000,
    intervalDays: 365,
    lastServiceOdometer: 20000,
    lastServiceDate: "2026-01-15",
  },
  {
    id: "M-207",
    vehicleId: "V-104",
    task: "Engine oil and filter",
    intervalKm: 10000,
    intervalDays: 180,
    lastServiceOdometer: 85000,
    lastServiceDate: "2026-06-15",
  },
  {
    id: "M-208",
    vehicleId: "V-104",
    task: "Brake inspection",
    intervalKm: 15000,
    intervalDays: 180,
    lastServiceOdometer: 80000,
    lastServiceDate: "2026-05-15",
  },
  {
    id: "M-209",
    vehicleId: "V-105",
    task: "Engine oil and filter",
    intervalKm: 10000,
    intervalDays: 180,
    lastServiceOdometer: 50000,
    lastServiceDate: "2026-08-15",
  },
  {
    id: "M-210",
    vehicleId: "V-105",
    task: "Air filter replacement",
    intervalKm: 20000,
    intervalDays: 365,
    lastServiceOdometer: 40000,
    lastServiceDate: "2026-02-01",
  },
];

const INITIAL_HISTORY = [
  {
    id: "S-301",
    vehicleId: "V-101",
    task: "Engine oil and filter",
    date: "2026-06-01",
    odometer: 40000,
  },
  {
    id: "S-302",
    vehicleId: "V-102",
    task: "Engine oil and filter",
    date: "2026-07-01",
    odometer: 68000,
  },
  {
    id: "S-303",
    vehicleId: "V-103",
    task: "Engine oil and filter",
    date: "2026-09-01",
    odometer: 25000,
  },
  {
    id: "S-304",
    vehicleId: "V-104",
    task: "Engine oil and filter",
    date: "2026-06-15",
    odometer: 85000,
  },
  {
    id: "S-305",
    vehicleId: "V-105",
    task: "Engine oil and filter",
    date: "2026-08-15",
    odometer: 50000,
  },
];

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getMaintenanceStatus(item, vehicle, today = TODAY) {
  const nextDueOdometer = item.lastServiceOdometer + item.intervalKm;
  const nextDueDate = addDays(item.lastServiceDate, item.intervalDays);
  const daysUntilDue = Math.ceil(
    (new Date(`${nextDueDate}T00:00:00`) - new Date(`${today}T00:00:00`)) /
      86400000,
  );

  if (vehicle.odometer >= nextDueOdometer || today > nextDueDate) {
    return "Overdue";
  }

  if (nextDueOdometer - vehicle.odometer <= 500 || daysUntilDue <= 14) {
    return "Due Soon";
  }

  return "Upcoming";
}

export function getMaintenanceDetails(item) {
  return {
    nextDueOdometer: item.lastServiceOdometer + item.intervalKm,
    nextDueDate: addDays(item.lastServiceDate, item.intervalDays),
  };
}

export function App() {
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [maintenance, setMaintenance] = useState(INITIAL_MAINTENANCE);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [selectedVehicle, setSelectedVehicle] = useState("V-101");
  const [newOdometer, setNewOdometer] = useState("");
  const [odometerError, setOdometerError] = useState("");
  const [filter, setFilter] = useState("All");

  const vehicleById = useMemo(
    () => Object.fromEntries(vehicles.map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  const maintenanceRows = useMemo(
    () =>
      maintenance.map((item) => {
        const vehicle = vehicleById[item.vehicleId];
        return {
          ...item,
          vehicle,
          ...getMaintenanceDetails(item),
          status: getMaintenanceStatus(item, vehicle),
        };
      }),
    [maintenance, vehicleById],
  );

  const overdueCount = maintenanceRows.filter(
    (item) => item.status === "Overdue",
  ).length;

  const dueSoonCount = maintenanceRows.filter(
    (item) => item.status === "Due Soon",
  ).length;

  const filteredMaintenance = maintenanceRows.filter(
    (item) => filter === "All" || item.status === filter,
  );

  function updateOdometer(event) {
    event.preventDefault();
    const reading = Number(newOdometer);
    const vehicle = vehicleById[selectedVehicle];

    if (!newOdometer.trim() || !Number.isFinite(reading)) {
      setOdometerError("Enter a valid odometer reading.");
      return;
    }

    if (reading <= vehicle.odometer) {
      setOdometerError(
        `Reading must be greater than the current ${vehicle.odometer.toLocaleString("en-IN")} km.`,
      );
      return;
    }

    setVehicles((current) =>
      current.map((item) =>
        item.id === selectedVehicle ? { ...item, odometer: reading } : item,
      ),
    );
    setNewOdometer("");
    setOdometerError("");
  }

  function logService(item) {
    const vehicle = vehicleById[item.vehicleId];
    const record = {
      id: `S-${Date.now()}`,
      vehicleId: item.vehicleId,
      task: item.task,
      date: TODAY,
      odometer: vehicle.odometer,
    };

    setMaintenance((current) =>
      current.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              lastServiceOdometer: vehicle.odometer,
              lastServiceDate: TODAY,
            }
          : entry,
      ),
    );

    setHistory((current) => [record, ...current]);
  }

  function resetData() {
    setVehicles(INITIAL_VEHICLES);
    setMaintenance(INITIAL_MAINTENANCE);
    setHistory(INITIAL_HISTORY);
    setSelectedVehicle("V-101");
    setNewOdometer("");
    setOdometerError("");
    setFilter("All");
  }

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#f4f6f8",
      color: "#182230",
      fontFamily: "Arial, sans-serif",
      padding: "28px",
    },
    container: { maxWidth: "1180px", margin: "0 auto" },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "16px",
      marginBottom: "24px",
    },
    muted: { color: "#667085", fontSize: "13px" },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
      gap: "14px",
      marginBottom: "24px",
    },
    panel: {
      background: "#fff",
      border: "1px solid #e4e7ec",
      borderRadius: "12px",
      padding: "18px",
      marginBottom: "20px",
    },
    metric: { fontSize: "28px", fontWeight: 700, marginTop: "8px" },
    button: {
      border: 0,
      borderRadius: "7px",
      padding: "10px 14px",
      background: "#2457a7",
      color: "#fff",
      cursor: "pointer",
      fontWeight: 600,
    },
    secondaryButton: {
      border: "1px solid #d0d5dd",
      borderRadius: "7px",
      padding: "9px 12px",
      background: "#fff",
      color: "#344054",
      cursor: "pointer",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      border: "1px solid #d0d5dd",
      borderRadius: "7px",
      padding: "10px",
      marginTop: "6px",
    },
    label: { display: "block", fontSize: "13px", fontWeight: 600 },
    row: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "12px",
      flexWrap: "wrap",
    },
    item: {
      border: "1px solid #eaecf0",
      borderRadius: "9px",
      padding: "14px",
      marginTop: "10px",
    },
    table: { width: "100%", borderCollapse: "collapse", fontSize: "14px" },
    cell: {
      padding: "12px 8px",
      textAlign: "left",
      borderBottom: "1px solid #eaecf0",
    },
  };

  function statusStyle(status) {
    const colors = {
      Overdue: { background: "#fee4e2", color: "#b42318" },
      "Due Soon": { background: "#fff1d6", color: "#93370d" },
      Upcoming: { background: "#dcfae6", color: "#067647" },
    };

    return {
      ...colors[status],
      borderRadius: "20px",
      padding: "5px 9px",
      fontSize: "12px",
      fontWeight: 700,
      whiteSpace: "nowrap",
    };
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.muted}>FLEET OPERATIONS</p>
            <h1 style={{ margin: "5px 0" }}>Fleet Maintenance Scheduler</h1>
            <p style={styles.muted}>
              Monitor vehicle usage, maintenance schedules, and service records.
            </p>
          </div>
          <button
            type="button"
            style={styles.secondaryButton}
            onClick={resetData}
          >
            Reset demo data
          </button>
        </header>

        <section aria-label="Fleet summary" style={styles.grid}>
          <article style={styles.panel}>
            <span style={styles.muted}>Total vehicles</span>
            <div style={styles.metric}>{vehicles.length}</div>
          </article>
          <article style={styles.panel}>
            <span style={styles.muted}>Overdue maintenance</span>
            <div style={{ ...styles.metric, color: "#b42318" }}>
              {overdueCount}
            </div>
          </article>
          <article style={styles.panel}>
            <span style={styles.muted}>Due soon</span>
            <div style={{ ...styles.metric, color: "#93370d" }}>
              {dueSoonCount}
            </div>
          </article>
          <article style={styles.panel}>
            <span style={styles.muted}>Service records</span>
            <div style={styles.metric}>{history.length}</div>
          </article>
        </section>

        <section style={styles.panel} aria-labelledby="fleet-heading">
          <h2 id="fleet-heading">Fleet vehicles</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {[
                    "Vehicle",
                    "Registration",
                    "Current odometer",
                    "Maintenance",
                  ].map((heading) => (
                    <th key={heading} style={styles.cell}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => {
                  const vehicleItems = maintenanceRows.filter(
                    (item) => item.vehicleId === vehicle.id,
                  );
                  const vehicleOverdue = vehicleItems.some(
                    (item) => item.status === "Overdue",
                  );
                  const vehicleDueSoon = vehicleItems.some(
                    (item) => item.status === "Due Soon",
                  );
                  const status = vehicleOverdue
                    ? "Overdue"
                    : vehicleDueSoon
                      ? "Due Soon"
                      : "Upcoming";

                  return (
                    <tr key={vehicle.id}>
                      <td style={styles.cell}>
                        <strong>
                          {vehicle.make} {vehicle.model}
                        </strong>
                        <div style={styles.muted}>{vehicle.id}</div>
                      </td>
                      <td style={styles.cell}>{vehicle.registration}</td>
                      <td style={styles.cell}>
                        {vehicle.odometer.toLocaleString("en-IN")} km
                      </td>
                      <td style={styles.cell}>
                        <span style={statusStyle(status)}>{status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section style={styles.panel} aria-labelledby="usage-heading">
          <h2 id="usage-heading">Record vehicle usage</h2>
          <form
            onSubmit={updateOdometer}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
              gap: "14px",
              alignItems: "end",
            }}
          >
            <label style={styles.label}>
              Select vehicle
              <select
                aria-label="Select vehicle"
                value={selectedVehicle}
                onChange={(event) => {
                  setSelectedVehicle(event.target.value);
                  setOdometerError("");
                }}
                style={styles.input}
              >
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.registration} — {vehicle.make} {vehicle.model}
                  </option>
                ))}
              </select>
            </label>
            <label style={styles.label}>
              New odometer reading (km)
              <input
                aria-label="New odometer reading (km)"
                type="number"
                min="0"
                value={newOdometer}
                onChange={(event) => setNewOdometer(event.target.value)}
                placeholder="Enter current mileage"
                style={styles.input}
              />
            </label>
            <button type="submit" style={styles.button}>
              Update mileage
            </button>
          </form>
          {odometerError && (
            <p role="alert" style={{ color: "#b42318", fontSize: "13px" }}>
              {odometerError}
            </p>
          )}
          <p style={styles.muted}>
            Current reading:{" "}
            {vehicleById[selectedVehicle].odometer.toLocaleString("en-IN")} km
          </p>
        </section>

        <section style={styles.panel} aria-labelledby="schedule-heading">
          <div style={styles.row}>
            <div>
              <h2 id="schedule-heading">Maintenance schedule</h2>
              <p style={styles.muted}>
                Status is calculated from both mileage and service due dates.
              </p>
            </div>
            <label style={styles.label}>
              Filter by status
              <select
                aria-label="Filter maintenance by status"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                style={{ ...styles.input, minWidth: "150px" }}
              >
                {["All", "Overdue", "Due Soon", "Upcoming"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>

          {filteredMaintenance.length === 0 ? (
            <p style={styles.muted}>No maintenance items match this filter.</p>
          ) : (
            filteredMaintenance.map((item) => (
              <article key={item.id} style={styles.item}>
                <div style={styles.row}>
                  <div>
                    <strong>{item.task}</strong>
                    <div style={styles.muted}>
                      {item.vehicle.registration} · {item.vehicle.make}{" "}
                      {item.vehicle.model}
                    </div>
                  </div>
                  <span style={statusStyle(item.status)}>{item.status}</span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "12px",
                    margin: "14px 0",
                  }}
                >
                  <div>
                    <div style={styles.muted}>Last service</div>
                    <strong>
                      {item.lastServiceOdometer.toLocaleString("en-IN")} km
                    </strong>
                  </div>
                  <div>
                    <div style={styles.muted}>Next due mileage</div>
                    <strong>
                      {item.nextDueOdometer.toLocaleString("en-IN")} km
                    </strong>
                  </div>
                  <div>
                    <div style={styles.muted}>Next due date</div>
                    <strong>{formatDate(item.nextDueDate)}</strong>
                  </div>
                  <div>
                    <div style={styles.muted}>Service interval</div>
                    <strong>
                      {item.intervalKm.toLocaleString("en-IN")} km /{" "}
                      {item.intervalDays} days
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={() => logService(item)}
                >
                  Log service — {item.task}
                </button>
              </article>
            ))
          )}
        </section>

        <section style={styles.panel} aria-labelledby="history-heading">
          <h2 id="history-heading">Service history</h2>
          {history.length === 0 ? (
            <p style={styles.muted}>No service records yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {["Date", "Vehicle", "Service performed", "Odometer"].map(
                      (heading) => (
                        <th key={heading} style={styles.cell}>
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {history.map((record) => (
                    <tr key={record.id}>
                      <td style={styles.cell}>{formatDate(record.date)}</td>
                      <td style={styles.cell}>
                        {vehicleById[record.vehicleId].registration}
                      </td>
                      <td style={styles.cell}>{record.task}</td>
                      <td style={styles.cell}>
                        {record.odometer.toLocaleString("en-IN")} km
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
