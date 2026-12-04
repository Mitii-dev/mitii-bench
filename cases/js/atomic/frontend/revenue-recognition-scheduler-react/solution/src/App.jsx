import { useMemo, useState } from "react";

const INITIAL_CONTRACTS = [
  {
    id: "CTR-1001",
    customer: "Northstar Systems",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    transactionPrice: 12000,
    method: "straight-line",
    status: "Active",
    milestones: [],
    schedule: [],
    modificationHistory: [],
    cancellationDate: null,
    cancellationReason: "",
    cancelledAmount: 0,
  },
  {
    id: "CTR-1002",
    customer: "BluePeak Health",
    startDate: "2026-03-15",
    endDate: "2026-09-14",
    transactionPrice: 18000,
    method: "straight-line",
    status: "Active",
    milestones: [],
    schedule: [],
    modificationHistory: [],
    cancellationDate: null,
    cancellationReason: "",
    cancelledAmount: 0,
  },
  {
    id: "CTR-1003",
    customer: "Vertex Analytics",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    transactionPrice: 15000,
    method: "milestone",
    status: "Active",
    milestones: [
      {
        id: "M-1",
        description: "Discovery",
        date: "2026-03-31",
        amount: 3000,
        completed: true,
      },
      {
        id: "M-2",
        description: "Implementation",
        date: "2026-07-31",
        amount: 7000,
        completed: false,
      },
      {
        id: "M-3",
        description: "Acceptance",
        date: "2026-12-31",
        amount: 5000,
        completed: false,
      },
    ],
    schedule: [],
    modificationHistory: [],
    cancellationDate: null,
    cancellationReason: "",
    cancelledAmount: 0,
  },
  {
    id: "CTR-1004",
    customer: "Cedar Retail Group",
    startDate: "2026-06-01",
    endDate: "2027-05-31",
    transactionPrice: 24000,
    method: "straight-line",
    status: "Active",
    milestones: [],
    schedule: [],
    modificationHistory: [],
    cancellationDate: null,
    cancellationReason: "",
    cancelledAmount: 0,
  },
];

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value) || 0);

const cents = (value) => Math.round((Number(value) + Number.EPSILON) * 100);
const fromCents = (value) => value / 100;
const dateUTC = (value) => new Date(`${value}T00:00:00.000Z`);
const iso = (date) => date.toISOString().slice(0, 10);
const daysBetween = (a, b) =>
  Math.round((dateUTC(b) - dateUTC(a)) / 86400000) + 1;

function monthPeriods(startDate, endDate) {
  const start = dateUTC(startDate);
  const end = dateUTC(endDate);
  const periods = [];
  let cursor = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1),
  );

  while (cursor <= end) {
    const monthStart = new Date(cursor);
    const monthEnd = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0),
    );
    const periodStart = monthStart < start ? start : monthStart;
    const periodEnd = monthEnd > end ? end : monthEnd;

    periods.push({
      periodStart: iso(periodStart),
      periodEnd: iso(periodEnd),
      date: iso(periodEnd),
      days: daysBetween(iso(periodStart), iso(periodEnd)),
    });

    cursor = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
    );
  }

  return periods;
}

function allocateByDays(total, periods) {
  if (!periods.length) return [];

  const totalCents = cents(total);
  const totalDays = periods.reduce((sum, period) => sum + period.days, 0);
  let allocated = 0;

  return periods.map((period, index) => {
    const amount =
      index === periods.length - 1
        ? totalCents - allocated
        : Math.round((totalCents * period.days) / totalDays);

    allocated += amount;
    return { ...period, amount: fromCents(amount) };
  });
}

export function generateRecognitionSchedule(contract) {
  if (!contract.startDate || !contract.endDate) {
    throw new Error("Contract dates are required.");
  }
  if (dateUTC(contract.startDate) > dateUTC(contract.endDate)) {
    throw new Error("Contract start date must be on or before its end date.");
  }
  if (
    !Number.isFinite(Number(contract.transactionPrice)) ||
    contract.transactionPrice < 0
  ) {
    throw new Error("Transaction price must be a non-negative amount.");
  }

  if (contract.method === "milestone") {
    const milestoneTotal = contract.milestones.reduce(
      (sum, item) => sum + cents(item.amount),
      0,
    );

    if (milestoneTotal !== cents(contract.transactionPrice)) {
      throw new Error(
        "Milestone amounts must equal the contract transaction price.",
      );
    }

    for (const milestone of contract.milestones) {
      if (
        milestone.date < contract.startDate ||
        milestone.date > contract.endDate
      ) {
        throw new Error(
          "Milestone dates must fall within the contract service period.",
        );
      }
    }

    return contract.milestones
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((milestone) => ({
        id: `SCH-${contract.id}-${milestone.id}`,
        date: milestone.date,
        periodStart: milestone.date,
        periodEnd: milestone.date,
        description: milestone.description,
        amount: Number(milestone.amount),
        recognizedAmount: milestone.completed ? Number(milestone.amount) : 0,
        status: milestone.completed ? "Recognized" : "Scheduled",
        type: "milestone",
      }));
  }

  return allocateByDays(
    contract.transactionPrice,
    monthPeriods(contract.startDate, contract.endDate),
  ).map((period, index) => ({
    id: `SCH-${contract.id}-${index + 1}`,
    ...period,
    description: "Straight-line recognition",
    recognizedAmount: 0,
    status: "Scheduled",
    type: "scheduled",
  }));
}

function sumRecognized(schedule) {
  return cents(
    schedule.reduce(
      (sum, entry) => sum + Number(entry.recognizedAmount || 0),
      0,
    ),
  );
}

function sumScheduled(schedule) {
  return cents(
    schedule
      .filter((entry) => entry.status === "Scheduled")
      .reduce((sum, entry) => sum + Number(entry.amount), 0),
  );
}

export function applyContractModification(contract, modification) {
  if (contract.status !== "Active") {
    throw new Error("Only active contracts can be modified.");
  }

  const { effectiveDate, reason, treatment } = modification;
  const revisedPrice = Number(modification.transactionPrice);
  const revisedEndDate = modification.endDate || contract.endDate;

  if (!effectiveDate || !reason?.trim()) {
    throw new Error("Modification date and reason are required.");
  }
  if (effectiveDate < contract.startDate || effectiveDate > contract.endDate) {
    throw new Error(
      "Modification date must fall within the current contract period.",
    );
  }
  if (revisedEndDate < effectiveDate) {
    throw new Error("Revised end date cannot be before the effective date.");
  }
  if (!Number.isFinite(revisedPrice) || revisedPrice < 0) {
    throw new Error("Revised transaction price must be non-negative.");
  }
  if (!["prospective", "cumulative-catch-up"].includes(treatment)) {
    throw new Error("Select a supported modification treatment.");
  }
  if (contract.method !== "straight-line") {
    throw new Error(
      "Modifications are supported for straight-line contracts only.",
    );
  }

  const oldTerms = {
    transactionPrice: contract.transactionPrice,
    endDate: contract.endDate,
  };
  const revisedTerms = {
    transactionPrice: revisedPrice,
    endDate: revisedEndDate,
  };

  const historical =
    treatment === "prospective"
      ? contract.schedule.filter(
          (entry) =>
            entry.status === "Recognized" || entry.date < effectiveDate,
        )
      : contract.schedule.filter(
          (entry) =>
            entry.status === "Recognized" || entry.status === "Adjusted",
        );

  const recognized = sumRecognized(historical);
  const futurePeriods = monthPeriods(effectiveDate, revisedEndDate).filter(
    (period) => period.periodEnd >= effectiveDate,
  );

  let nextSchedule = historical.slice();
  let adjustment = 0;

  if (treatment === "prospective") {
    const preservedScheduled = historical
      .filter((entry) => entry.status === "Scheduled")
      .reduce((sum, entry) => sum + cents(entry.amount), 0);

    const remaining = cents(revisedPrice) - recognized - preservedScheduled;

    if (remaining < 0) {
      throw new Error(
        "Revised consideration cannot be less than recognized and preserved scheduled revenue.",
      );
    }

    const periods = futurePeriods
      .map((period) => {
        const clippedStart =
          period.periodStart < effectiveDate
            ? effectiveDate
            : period.periodStart;
        return {
          ...period,
          periodStart: clippedStart,
          days: daysBetween(clippedStart, period.periodEnd),
        };
      })
      .filter((period) => period.days > 0);

    const allocations = allocateByDays(fromCents(remaining), periods);

    nextSchedule = [
      ...historical,
      ...allocations.map((period, index) => ({
        id: `MOD-${contract.id}-${Date.now()}-${index}`,
        ...period,
        description: "Prospective modified recognition",
        recognizedAmount: 0,
        status: "Scheduled",
        type: "modified",
      })),
    ];
  } else {
    const revisedStart = dateUTC(contract.startDate);
    const revisedEnd = dateUTC(revisedEndDate);
    const effective = dateUTC(effectiveDate);
    const totalDays = daysBetween(iso(revisedStart), iso(revisedEnd));
    const elapsedDays = Math.max(
      0,
      Math.min(totalDays, daysBetween(iso(revisedStart), iso(effective)) - 1),
    );
    const targetCumulative = Math.round(
      (cents(revisedPrice) * elapsedDays) / totalDays,
    );

    adjustment = targetCumulative - recognized;

    nextSchedule = historical.slice();

    if (adjustment !== 0) {
      nextSchedule.push({
        id: `ADJ-${contract.id}-${Date.now()}`,
        date: effectiveDate,
        periodStart: effectiveDate,
        periodEnd: effectiveDate,
        description: "Cumulative catch-up adjustment",
        amount: fromCents(adjustment),
        recognizedAmount: fromCents(adjustment),
        status: "Adjusted",
        type: "adjustment",
      });
    }

    const futureBalance = cents(revisedPrice) - targetCumulative;
    if (futureBalance < 0) {
      throw new Error(
        "Modification would create a negative future recognition balance.",
      );
    }

    const periods = monthPeriods(effectiveDate, revisedEndDate)
      .filter((period) => period.periodEnd > effectiveDate)
      .map((period) => {
        const clippedStart =
          period.periodStart <= effectiveDate
            ? iso(new Date(dateUTC(effectiveDate).getTime() + 86400000))
            : period.periodStart;
        return {
          ...period,
          periodStart: clippedStart,
          days: daysBetween(clippedStart, period.periodEnd),
        };
      })
      .filter((period) => period.days > 0);

    const allocations = allocateByDays(fromCents(futureBalance), periods);

    nextSchedule.push(
      ...allocations.map((period, index) => ({
        id: `MOD-${contract.id}-${Date.now()}-${index}`,
        ...period,
        description: "Future recognition after catch-up",
        recognizedAmount: 0,
        status: "Scheduled",
        type: "modified",
      })),
    );
  }

  const historyEntry = {
    id: `MODH-${Date.now()}`,
    effectiveDate,
    reason: reason.trim(),
    treatment,
    previousTerms: oldTerms,
    revisedTerms,
    adjustment: fromCents(adjustment),
  };

  return {
    ...contract,
    transactionPrice: revisedPrice,
    endDate: revisedEndDate,
    schedule: nextSchedule.sort((a, b) => a.date.localeCompare(b.date)),
    modificationHistory: [...contract.modificationHistory, historyEntry],
  };
}

export function cancelContract(contract, cancellation) {
  if (contract.status !== "Active") {
    throw new Error("Only active contracts can be cancelled.");
  }

  const { cancellationDate, reason } = cancellation;

  if (!cancellationDate || !reason?.trim()) {
    throw new Error("Cancellation date and reason are required.");
  }
  if (
    cancellationDate < contract.startDate ||
    cancellationDate > contract.endDate
  ) {
    throw new Error("Cancellation date must fall within the contract period.");
  }

  let cancelledAmount = 0;

  const schedule = contract.schedule.map((entry) => {
    if (entry.status === "Recognized" || entry.status === "Adjusted") {
      return entry;
    }

    if (entry.type === "milestone") {
      if (entry.date > cancellationDate) {
        cancelledAmount += cents(entry.amount);
        return { ...entry, status: "Cancelled", recognizedAmount: 0 };
      }
      return entry;
    }

    if (entry.periodStart > cancellationDate) {
      cancelledAmount += cents(entry.amount);
      return { ...entry, status: "Cancelled", recognizedAmount: 0 };
    }

    if (entry.periodEnd > cancellationDate) {
      const eligibleDays = daysBetween(entry.periodStart, cancellationDate);
      const totalDays = daysBetween(entry.periodStart, entry.periodEnd);
      const eligibleAmount = Math.round(
        (cents(entry.amount) * eligibleDays) / totalDays,
      );
      cancelledAmount += cents(entry.amount) - eligibleAmount;

      return {
        ...entry,
        amount: fromCents(eligibleAmount),
        status: "Scheduled",
      };
    }

    return entry;
  });

  return {
    ...contract,
    status: "Cancelled",
    cancellationDate,
    cancellationReason: reason.trim(),
    cancelledAmount: fromCents(cancelledAmount),
    schedule,
  };
}

function makeAudit(contractId, action, description) {
  return {
    id: `${Date.now()}-${Math.random()}`,
    contractId,
    action,
    description,
    timestamp: new Date().toLocaleString(),
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#182338",
    padding: 26,
    fontFamily: "Arial, sans-serif",
  },
  container: { maxWidth: 1400, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 22,
  },
  card: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 18,
    marginBottom: 16,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
    gap: 12,
  },
  split: {
    display: "grid",
    gridTemplateColumns: "minmax(0,1.1fr) minmax(300px,.9fr)",
    gap: 16,
  },
  title: { fontSize: 27, margin: 0 },
  heading: { fontSize: 17, margin: "0 0 14px" },
  muted: { color: "#68758a", fontSize: 13 },
  button: {
    background: "#24436f",
    color: "#fff",
    border: 0,
    borderRadius: 7,
    padding: "10px 13px",
    cursor: "pointer",
    fontWeight: 700,
  },
  secondary: {
    background: "#fff",
    color: "#263b5c",
    border: "1px solid #d4dce8",
    borderRadius: 7,
    padding: "9px 12px",
    cursor: "pointer",
  },
  danger: {
    background: "#fff1f1",
    color: "#a42c2c",
    border: "1px solid #efcaca",
    borderRadius: 7,
    padding: "9px 12px",
    cursor: "pointer",
  },
  field: { display: "grid", gap: 5, fontSize: 13, marginBottom: 11 },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d4dce8",
    borderRadius: 7,
    padding: 9,
    background: "#fff",
    font: "inherit",
  },
  tableWrap: { overflowX: "auto" },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 13,
    minWidth: 650,
  },
  th: {
    textAlign: "left",
    color: "#68758a",
    padding: 10,
    borderBottom: "1px solid #e5eaf1",
    fontSize: 11,
    textTransform: "uppercase",
  },
  td: {
    padding: 11,
    borderBottom: "1px solid #edf0f4",
    verticalAlign: "middle",
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    padding: "4px 8px",
    fontSize: 11,
    background: "#edf2f8",
    color: "#40516a",
  },
};

export function App() {
  const [contracts, setContracts] = useState(() =>
    INITIAL_CONTRACTS.map((contract) => ({
      ...contract,
      schedule: generateRecognitionSchedule(contract),
    })),
  );
  const [selectedId, setSelectedId] = useState("CTR-1001");
  const [auditLog, setAuditLog] = useState([]);
  const [notice, setNotice] = useState("");
  const [modification, setModification] = useState({
    effectiveDate: "2026-07-01",
    transactionPrice: "14000",
    endDate: "2026-12-31",
    treatment: "prospective",
    reason: "",
  });
  const [cancellation, setCancellation] = useState({
    cancellationDate: "2026-08-31",
    reason: "",
  });

  const selected = contracts.find((item) => item.id === selectedId);

  const totals = useMemo(() => {
    const recognized = contracts.reduce(
      (sum, contract) => sum + sumRecognized(contract.schedule),
      0,
    );
    const scheduled = contracts.reduce(
      (sum, contract) => sum + sumScheduled(contract.schedule),
      0,
    );
    const cancelled = contracts.reduce(
      (sum, contract) => sum + cents(contract.cancelledAmount || 0),
      0,
    );
    return {
      contractValue: contracts.reduce(
        (sum, contract) => sum + cents(contract.transactionPrice),
        0,
      ),
      recognized,
      unrecognized: scheduled,
      cancelled,
    };
  }, [contracts]);

  function updateContract(id, updater) {
    setContracts((current) =>
      current.map((contract) =>
        contract.id === id ? updater(contract) : contract,
      ),
    );
  }

  function addAudit(contractId, action, description) {
    setAuditLog((current) => [
      makeAudit(contractId, action, description),
      ...current,
    ]);
  }

  function handleGenerate() {
    try {
      updateContract(selected.id, (contract) => ({
        ...contract,
        schedule: generateRecognitionSchedule(contract),
      }));
      addAudit(
        selected.id,
        "Schedule Generated",
        "Recognition schedule generated from current contract terms.",
      );
      setNotice("Recognition schedule generated.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  function recognizeEntry(entry) {
    if (selected.status !== "Active") {
      setNotice("Cancelled contracts cannot recognize additional revenue.");
      return;
    }
    if (entry.status !== "Scheduled") {
      setNotice("Only scheduled entries can be recognized.");
      return;
    }
    if (selected.cancellationDate && entry.date > selected.cancellationDate) {
      setNotice("Revenue cannot be recognized after cancellation.");
      return;
    }

    updateContract(selected.id, (contract) => ({
      ...contract,
      schedule: contract.schedule.map((item) =>
        item.id === entry.id
          ? {
              ...item,
              recognizedAmount: item.amount,
              status: "Recognized",
            }
          : item,
      ),
    }));
    addAudit(
      selected.id,
      "Revenue Recognized",
      `${money(entry.amount)} recognized for ${entry.date}.`,
    );
    setNotice(`${money(entry.amount)} recognized.`);
  }

  function handleModification(event) {
    event.preventDefault();
    try {
      const updated = applyContractModification(selected, {
        ...modification,
        transactionPrice: Number(modification.transactionPrice),
      });
      setContracts((current) =>
        current.map((contract) =>
          contract.id === selected.id ? updated : contract,
        ),
      );
      const last = updated.modificationHistory.at(-1);
      addAudit(
        selected.id,
        "Contract Modified",
        `${last.treatment} modification effective ${last.effectiveDate}; revised value ${money(last.revisedTerms.transactionPrice)}.`,
      );
      setNotice("Contract modification applied.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  function handleCancellation(event) {
    event.preventDefault();
    try {
      const updated = cancelContract(selected, cancellation);
      setContracts((current) =>
        current.map((contract) =>
          contract.id === selected.id ? updated : contract,
        ),
      );
      addAudit(
        selected.id,
        "Contract Cancelled",
        `Cancelled effective ${cancellation.cancellationDate}: ${cancellation.reason}.`,
      );
      setNotice(
        "Contract cancelled. Historical recognition entries were preserved.",
      );
    } catch (error) {
      setNotice(error.message);
    }
  }

  function resetDemo() {
    setContracts(
      INITIAL_CONTRACTS.map((contract) => ({
        ...contract,
        schedule: generateRecognitionSchedule(contract),
      })),
    );
    setSelectedId("CTR-1001");
    setAuditLog([]);
    setNotice("Demo contracts and activity restored.");
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <p style={styles.muted}>FINANCE OPERATIONS / REVENUE ACCOUNTING</p>
            <h1 style={styles.title}>Revenue Recognition Scheduler</h1>
            <p style={styles.muted}>
              Build, modify, and reconcile contract revenue schedules.
            </p>
          </div>
          <button style={styles.secondary} onClick={resetDemo}>
            Reset Demo
          </button>
        </header>

        {notice && (
          <p
            role="status"
            style={{
              background: "#eaf1ff",
              color: "#24436f",
              padding: 11,
              borderRadius: 8,
            }}
          >
            {notice}
          </p>
        )}

        <section style={styles.grid}>
          {[
            ["Contract Value", money(fromCents(totals.contractValue))],
            ["Recognized Revenue", money(fromCents(totals.recognized))],
            ["Unrecognized Revenue", money(fromCents(totals.unrecognized))],
            ["Cancelled Amount", money(fromCents(totals.cancelled))],
          ].map(([label, value]) => (
            <article key={label} style={styles.card}>
              <p style={styles.muted}>{label}</p>
              <strong style={{ fontSize: 23 }}>{value}</strong>
            </article>
          ))}
        </section>

        <section style={styles.card}>
          <h2 style={styles.heading}>Contract Portfolio</h2>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {[
                    "Contract",
                    "Customer",
                    "Service Period",
                    "Value",
                    "Method",
                    "Status",
                    "Recognized",
                    "Unrecognized",
                  ].map((item) => (
                    <th style={styles.th} key={item}>
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {contracts.map((contract) => (
                  <tr
                    key={contract.id}
                    style={{
                      background:
                        selectedId === contract.id ? "#f0f5ff" : "#fff",
                    }}
                  >
                    <td style={styles.td}>
                      <button
                        style={{
                          border: 0,
                          background: "none",
                          color: "#24528c",
                          cursor: "pointer",
                          fontWeight: 700,
                        }}
                        onClick={() => setSelectedId(contract.id)}
                      >
                        {contract.id}
                      </button>
                    </td>
                    <td style={styles.td}>{contract.customer}</td>
                    <td style={styles.td}>
                      {contract.startDate} – {contract.endDate}
                    </td>
                    <td style={styles.td}>
                      {money(contract.transactionPrice)}
                    </td>
                    <td style={styles.td}>{contract.method}</td>
                    <td style={styles.td}>
                      <span style={styles.badge}>{contract.status}</span>
                    </td>
                    <td style={styles.td}>
                      {money(fromCents(sumRecognized(contract.schedule)))}
                    </td>
                    <td style={styles.td}>
                      {money(fromCents(sumScheduled(contract.schedule)))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {selected && (
          <>
            <section style={styles.split}>
              <article style={styles.card}>
                <h2 style={styles.heading}>Contract Details</h2>
                <div style={styles.grid}>
                  {[
                    ["Contract", selected.id],
                    ["Customer", selected.customer],
                    ["Start Date", selected.startDate],
                    ["End Date", selected.endDate],
                    ["Transaction Price", money(selected.transactionPrice)],
                    ["Recognition Method", selected.method],
                    [
                      "Recognized Revenue",
                      money(fromCents(sumRecognized(selected.schedule))),
                    ],
                    [
                      "Unrecognized Revenue",
                      money(fromCents(sumScheduled(selected.schedule))),
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p style={styles.muted}>{label}</p>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 18 }}>
                  <button style={styles.button} onClick={handleGenerate}>
                    Generate Recognition Schedule
                  </button>
                </div>
                {selected.method === "milestone" && (
                  <div style={{ marginTop: 18 }}>
                    <h3 style={styles.heading}>Milestones</h3>
                    {selected.milestones.map((milestone) => (
                      <div
                        key={milestone.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          padding: 9,
                          borderBottom: "1px solid #edf0f4",
                        }}
                      >
                        <span>
                          {milestone.description} · {milestone.date}
                        </span>
                        <strong>
                          {money(milestone.amount)} ·{" "}
                          {milestone.completed ? "Complete" : "Pending"}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </article>

              <article style={styles.card}>
                <h2 style={styles.heading}>Contract Modifications</h2>
                <p style={styles.muted}>
                  Apply prospective or cumulative catch-up accounting to
                  straight-line contracts.
                </p>
                <form onSubmit={handleModification}>
                  <label style={styles.field}>
                    Effective Date
                    <input
                      aria-label="Modification effective date"
                      style={styles.input}
                      type="date"
                      value={modification.effectiveDate}
                      onChange={(e) =>
                        setModification({
                          ...modification,
                          effectiveDate: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label style={styles.field}>
                    Revised Transaction Price
                    <input
                      aria-label="Revised transaction price"
                      style={styles.input}
                      type="number"
                      min="0"
                      step="0.01"
                      value={modification.transactionPrice}
                      onChange={(e) =>
                        setModification({
                          ...modification,
                          transactionPrice: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label style={styles.field}>
                    Revised End Date
                    <input
                      aria-label="Revised end date"
                      style={styles.input}
                      type="date"
                      value={modification.endDate}
                      onChange={(e) =>
                        setModification({
                          ...modification,
                          endDate: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label style={styles.field}>
                    Accounting Treatment
                    <select
                      aria-label="Modification treatment"
                      style={styles.input}
                      value={modification.treatment}
                      onChange={(e) =>
                        setModification({
                          ...modification,
                          treatment: e.target.value,
                        })
                      }
                    >
                      <option value="prospective">Prospective</option>
                      <option value="cumulative-catch-up">
                        Cumulative Catch-up
                      </option>
                    </select>
                  </label>
                  <label style={styles.field}>
                    Modification Reason
                    <textarea
                      aria-label="Modification reason"
                      style={styles.input}
                      value={modification.reason}
                      onChange={(e) =>
                        setModification({
                          ...modification,
                          reason: e.target.value,
                        })
                      }
                    />
                  </label>
                  <button
                    style={styles.button}
                    type="submit"
                    disabled={
                      selected.status !== "Active" ||
                      selected.method !== "straight-line"
                    }
                  >
                    Apply Modification
                  </button>
                </form>

                <hr
                  style={{
                    border: 0,
                    borderTop: "1px solid #e8edf3",
                    margin: "18px 0",
                  }}
                />
                <h3 style={styles.heading}>Cancellation</h3>
                <form onSubmit={handleCancellation}>
                  <label style={styles.field}>
                    Cancellation Date
                    <input
                      aria-label="Cancellation date"
                      style={styles.input}
                      type="date"
                      value={cancellation.cancellationDate}
                      onChange={(e) =>
                        setCancellation({
                          ...cancellation,
                          cancellationDate: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label style={styles.field}>
                    Cancellation Reason
                    <textarea
                      aria-label="Cancellation reason"
                      style={styles.input}
                      value={cancellation.reason}
                      onChange={(e) =>
                        setCancellation({
                          ...cancellation,
                          reason: e.target.value,
                        })
                      }
                    />
                  </label>
                  <button
                    style={styles.danger}
                    type="submit"
                    disabled={selected.status !== "Active"}
                  >
                    Cancel Contract
                  </button>
                </form>
                {selected.cancellationDate && (
                  <p style={styles.muted}>
                    Cancelled on {selected.cancellationDate}:{" "}
                    {selected.cancellationReason}
                  </p>
                )}
              </article>
            </section>

            <section style={styles.card}>
              <h2 style={styles.heading}>Recognition Schedule</h2>
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {[
                        "Recognition Date",
                        "Period",
                        "Description",
                        "Scheduled Revenue",
                        "Recognized Revenue",
                        "Closing Balance",
                        "Status",
                        "Action",
                      ].map((item) => (
                        <th style={styles.th} key={item}>
                          {item}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.schedule.map((entry, index) => {
                      const recognizedToDate = selected.schedule
                        .slice(0, index + 1)
                        .reduce(
                          (sum, item) =>
                            sum + cents(item.recognizedAmount || 0),
                          0,
                        );
                      const closing =
                        cents(selected.transactionPrice) - recognizedToDate;
                      return (
                        <tr key={entry.id}>
                          <td style={styles.td}>{entry.date}</td>
                          <td style={styles.td}>
                            {entry.periodStart} – {entry.periodEnd}
                          </td>
                          <td style={styles.td}>{entry.description}</td>
                          <td style={styles.td}>{money(entry.amount)}</td>
                          <td style={styles.td}>
                            {money(entry.recognizedAmount)}
                          </td>
                          <td style={styles.td}>{money(fromCents(closing))}</td>
                          <td style={styles.td}>
                            <span style={styles.badge}>{entry.status}</span>
                          </td>
                          <td style={styles.td}>
                            {entry.status === "Scheduled" &&
                              selected.status === "Active" && (
                                <button
                                  style={styles.secondary}
                                  onClick={() => recognizeEntry(entry)}
                                >
                                  Recognize
                                </button>
                              )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {selected.schedule.length === 0 && (
                <p style={styles.muted}>No schedule generated.</p>
              )}
            </section>

            <section style={styles.card}>
              <h2 style={styles.heading}>Modification History</h2>
              {selected.modificationHistory.length === 0 ? (
                <p style={styles.muted}>No modifications recorded.</p>
              ) : (
                selected.modificationHistory.map((item) => (
                  <div
                    key={item.id}
                    style={{ padding: 11, borderBottom: "1px solid #edf0f4" }}
                  >
                    <strong>
                      {item.treatment} · {item.effectiveDate}
                    </strong>
                    <p style={styles.muted}>{item.reason}</p>
                    <p style={styles.muted}>
                      Previous: {money(item.previousTerms.transactionPrice)} →
                      Revised: {money(item.revisedTerms.transactionPrice)}
                    </p>
                    {item.adjustment !== 0 && (
                      <p>Catch-up adjustment: {money(item.adjustment)}</p>
                    )}
                  </div>
                ))
              )}
            </section>
          </>
        )}

        <section style={styles.card}>
          <h2 style={styles.heading}>Audit Log</h2>
          {auditLog.length === 0 ? (
            <p style={styles.muted}>No audit activity recorded yet.</p>
          ) : (
            auditLog.map((entry) => (
              <div
                key={entry.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "110px 150px 1fr 170px",
                  gap: 10,
                  padding: 10,
                  borderBottom: "1px solid #edf0f4",
                  fontSize: 13,
                }}
              >
                <strong>{entry.contractId}</strong>
                <strong>{entry.action}</strong>
                <span>{entry.description}</span>
                <span style={styles.muted}>{entry.timestamp}</span>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

export { INITIAL_CONTRACTS, sumRecognized, sumScheduled };
