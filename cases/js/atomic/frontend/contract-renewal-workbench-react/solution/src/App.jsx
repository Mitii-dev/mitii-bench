import { useMemo, useState } from "react";

export const INITIAL_AS_OF_DATE = "2026-12-04";

export const MOCK_CONTRACTS = [
  {
    id: "cloud-hosting",
    name: "Cloud Hosting Agreement",
    vendor: "Northstar Cloud",
    owner: "Engineering",
    startDate: "2025-01-01",
    endDate: "2027-02-28",
    noticePeriodDays: 90,
    renewalWindowDays: 120,
    renewalTermMonths: 12,
    annualValueCents: 2400000,
    autoRenew: true,
    approvalStatus: "pending",
  },
  {
    id: "payroll-platform",
    name: "Payroll Platform Subscription",
    vendor: "PeopleCore",
    owner: "People Operations",
    startDate: "2025-03-01",
    endDate: "2027-01-15",
    noticePeriodDays: 60,
    renewalWindowDays: 90,
    renewalTermMonths: 12,
    annualValueCents: 1800000,
    autoRenew: false,
    approvalStatus: "pending",
  },
  {
    id: "office-lease",
    name: "Regional Office Lease",
    vendor: "Meridian Properties",
    owner: "Facilities",
    startDate: "2024-07-01",
    endDate: "2026-12-20",
    noticePeriodDays: 30,
    renewalWindowDays: 90,
    renewalTermMonths: 24,
    annualValueCents: 9600000,
    autoRenew: false,
    approvalStatus: "approved",
  },
  {
    id: "security-audit",
    name: "Security Audit Services",
    vendor: "Redwood Assurance",
    owner: "Security",
    startDate: "2025-06-01",
    endDate: "2027-08-31",
    noticePeriodDays: 45,
    renewalWindowDays: 90,
    renewalTermMonths: 12,
    annualValueCents: 1250000,
    autoRenew: false,
    approvalStatus: "approved",
  },
  {
    id: "crm-license",
    name: "CRM Enterprise License",
    vendor: "Orbit Systems",
    owner: "Sales",
    startDate: "2024-12-01",
    endDate: "2026-11-30",
    noticePeriodDays: 60,
    renewalWindowDays: 120,
    renewalTermMonths: 12,
    annualValueCents: 3600000,
    autoRenew: true,
    approvalStatus: "rejected",
  },
  {
    id: "marketing-services",
    name: "Marketing Services Retainer",
    vendor: "Brightline Media",
    owner: "Marketing",
    startDate: "2025-02-01",
    endDate: "2027-01-04",
    noticePeriodDays: 30,
    renewalWindowDays: 60,
    renewalTermMonths: 6,
    annualValueCents: 2100000,
    autoRenew: false,
    approvalStatus: "pending",
  },
  {
    id: "data-warehouse",
    name: "Data Warehouse Support",
    vendor: "Atlas Data",
    owner: "Data",
    startDate: "2025-09-01",
    endDate: "2028-03-31",
    noticePeriodDays: 90,
    renewalWindowDays: 120,
    renewalTermMonths: 12,
    annualValueCents: 4200000,
    autoRenew: true,
    approvalStatus: "approved",
  },
];

const APPROVAL_STATUSES = ["pending", "approved", "rejected"];

function parseDate(value, fieldName) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${fieldName} must be a valid YYYY-MM-DD date.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error(`${fieldName} must be a valid calendar date.`);
  }

  return date;
}

function addDays(date, amount) {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + amount);
  return result;
}

function daysBetween(from, to) {
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00.000Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatCurrency(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function analyzeContracts(contracts, asOfDate) {
  if (!Array.isArray(contracts)) {
    throw new Error("contracts must be an array.");
  }

  const referenceDate = parseDate(asOfDate, "asOfDate");
  const seenIds = new Set();

  const enriched = contracts.map((contract, index) => {
    if (!contract || typeof contract !== "object" || Array.isArray(contract)) {
      throw new Error(`Contract at index ${index} must be an object.`);
    }

    const requiredStrings = ["id", "name", "vendor", "owner"];

    for (const field of requiredStrings) {
      if (
        typeof contract[field] !== "string" ||
        contract[field].trim() === ""
      ) {
        throw new Error(
          `Contract ${index}: ${field} must be a non-empty string.`,
        );
      }
    }

    if (seenIds.has(contract.id)) {
      throw new Error(`Duplicate contract id: ${contract.id}`);
    }
    seenIds.add(contract.id);

    const startDate = parseDate(contract.startDate, `${contract.id}.startDate`);
    const endDate = parseDate(contract.endDate, `${contract.id}.endDate`);

    if (startDate > endDate) {
      throw new Error(`${contract.id}: startDate must not be after endDate.`);
    }

    for (const field of [
      "noticePeriodDays",
      "renewalWindowDays",
      "renewalTermMonths",
    ]) {
      const value = contract[field];
      const minimum = field === "noticePeriodDays" ? 0 : 1;

      if (!Number.isSafeInteger(value) || value < minimum) {
        throw new Error(
          `${contract.id}: ${field} must be an integer of at least ${minimum}.`,
        );
      }
    }

    if (
      !Number.isSafeInteger(contract.annualValueCents) ||
      contract.annualValueCents < 0
    ) {
      throw new Error(
        `${contract.id}: annualValueCents must be a non-negative safe integer.`,
      );
    }

    if (typeof contract.autoRenew !== "boolean") {
      throw new Error(`${contract.id}: autoRenew must be a boolean.`);
    }

    if (!APPROVAL_STATUSES.includes(contract.approvalStatus)) {
      throw new Error(`${contract.id}: approvalStatus is invalid.`);
    }

    const noticeDeadline = addDays(endDate, -contract.noticePeriodDays);
    const renewalWindowStart = addDays(endDate, -contract.renewalWindowDays);
    const daysUntilExpiry = daysBetween(referenceDate, endDate);
    const daysUntilNotice = daysBetween(referenceDate, noticeDeadline);

    let lifecycleStatus = "upcoming";

    if (daysUntilExpiry < 0) {
      lifecycleStatus = "expired";
    } else if (daysUntilNotice < 0) {
      lifecycleStatus = "notice-overdue";
    } else if (daysUntilNotice <= 30) {
      lifecycleStatus = "notice-due";
    } else if (referenceDate >= renewalWindowStart) {
      lifecycleStatus = "renewal-window";
    }

    return {
      ...contract,
      noticeDeadline: noticeDeadline.toISOString().slice(0, 10),
      renewalWindowStart: renewalWindowStart.toISOString().slice(0, 10),
      daysUntilExpiry,
      daysUntilNotice,
      lifecycleStatus,
    };
  });

  const summary = {
    totalContracts: enriched.length,
    activeContracts: enriched.filter((item) => item.daysUntilExpiry >= 0)
      .length,
    expiredContracts: enriched.filter(
      (item) => item.lifecycleStatus === "expired",
    ).length,
    renewalWindowCount: enriched.filter(
      (item) => item.lifecycleStatus === "renewal-window",
    ).length,
    noticeDueCount: enriched.filter(
      (item) => item.lifecycleStatus === "notice-due",
    ).length,
    noticeOverdueCount: enriched.filter(
      (item) => item.lifecycleStatus === "notice-overdue",
    ).length,
    pendingApprovals: enriched.filter(
      (item) => item.approvalStatus === "pending",
    ).length,
    totalAnnualValueCents: enriched.reduce(
      (total, item) => total + item.annualValueCents,
      0,
    ),
  };

  return { contracts: enriched, summary };
}

const initialApprovals = Object.fromEntries(
  MOCK_CONTRACTS.map((contract) => [contract.id, contract.approvalStatus]),
);

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f4f6fa",
    color: "#182230",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  shell: { maxWidth: "1440px", margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    flexWrap: "wrap",
    marginBottom: "24px",
  },
  eyebrow: {
    margin: "0 0 8px",
    color: "#52647a",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "1.4px",
    textTransform: "uppercase",
  },
  heading: { margin: 0, fontSize: "30px", letterSpacing: "-0.8px" },
  subtitle: { margin: "8px 0 0", color: "#65758b", fontSize: "14px" },
  button: {
    border: "1px solid #d5dce6",
    borderRadius: "8px",
    padding: "10px 14px",
    background: "#fff",
    color: "#243449",
    fontWeight: 650,
    cursor: "pointer",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e7ef",
    borderRadius: "12px",
    padding: "20px",
    boxShadow: "0 3px 12px rgba(25, 40, 65, 0.035)",
  },
  sectionTitle: { margin: "0 0 16px", fontSize: "16px" },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    marginBottom: "20px",
  },
  metric: {
    border: "1px solid #e5eaf1",
    borderRadius: "10px",
    padding: "14px",
    background: "#fbfcfe",
  },
  metricLabel: { color: "#66758a", fontSize: "12px", marginBottom: "8px" },
  metricValue: { fontSize: "23px", fontWeight: 750, letterSpacing: "-0.5px" },
  filters: {
    display: "grid",
    gridTemplateColumns: "minmax(220px, 2fr) repeat(3, minmax(150px, 1fr))",
    gap: "12px",
    marginBottom: "16px",
  },
  field: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #d8e0ea",
    borderRadius: "8px",
    background: "#fff",
    color: "#26364a",
    padding: "10px 11px",
    fontSize: "13px",
  },
  tableWrap: { overflowX: "auto", width: "100%" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: "1120px" },
  th: {
    padding: "12px 10px",
    textAlign: "left",
    color: "#6a788c",
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    borderBottom: "1px solid #e7ebf1",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "13px 10px",
    borderBottom: "1px solid #edf0f4",
    fontSize: "12px",
    verticalAlign: "middle",
    whiteSpace: "nowrap",
  },
  muted: { color: "#748196" },
  badge: {
    display: "inline-block",
    padding: "5px 8px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  lowerGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.4fr) minmax(300px, 1fr)",
    gap: "16px",
    marginTop: "16px",
  },
  approvalCard: {
    border: "1px solid #e8edf3",
    borderRadius: "9px",
    padding: "13px",
    marginBottom: "10px",
  },
  actionRow: { display: "flex", gap: "8px", marginTop: "12px" },
  approve: {
    border: "1px solid #16845b",
    background: "#e9f7f0",
    color: "#126b4a",
    borderRadius: "7px",
    padding: "7px 10px",
    fontWeight: 700,
    cursor: "pointer",
  },
  reject: {
    border: "1px solid #d9a2a2",
    background: "#fff1f1",
    color: "#a33b3b",
    borderRadius: "7px",
    padding: "7px 10px",
    fontWeight: 700,
    cursor: "pointer",
  },
};

const lifecycleColors = {
  expired: { background: "#fce8e8", color: "#a33333" },
  "notice-overdue": { background: "#fff0e6", color: "#a64c12" },
  "notice-due": { background: "#fff6dc", color: "#8a6500" },
  "renewal-window": { background: "#e8f0ff", color: "#315caa" },
  upcoming: { background: "#edf1f5", color: "#536276" },
};

const approvalColors = {
  pending: { background: "#fff5dc", color: "#8a6500" },
  approved: { background: "#e6f5ed", color: "#18734c" },
  rejected: { background: "#fce8e8", color: "#a33333" },
};

function StatusBadge({ value, colors }) {
  return (
    <span style={{ ...styles.badge, ...colors[value] }}>
      {value.replaceAll("-", " ")}
    </span>
  );
}

function Metric({ label, value, testId }) {
  return (
    <div style={styles.metric}>
      <div style={styles.metricLabel}>{label}</div>
      <div style={styles.metricValue} data-testid={testId}>
        {value}
      </div>
    </div>
  );
}

export function App() {
  const [asOfDate, setAsOfDate] = useState(INITIAL_AS_OF_DATE);
  const [approvals, setApprovals] = useState(initialApprovals);
  const [search, setSearch] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");

  const sourceContracts = useMemo(
    () =>
      MOCK_CONTRACTS.map((contract) => ({
        ...contract,
        approvalStatus: approvals[contract.id],
      })),
    [approvals],
  );

  const analysis = useMemo(
    () => analyzeContracts(sourceContracts, asOfDate),
    [sourceContracts, asOfDate],
  );

  const filteredContracts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return analysis.contracts.filter((contract) => {
      const matchesSearch =
        !query ||
        contract.name.toLowerCase().includes(query) ||
        contract.vendor.toLowerCase().includes(query);

      const matchesLifecycle =
        lifecycleFilter === "all" ||
        contract.lifecycleStatus === lifecycleFilter;

      const matchesApproval =
        approvalFilter === "all" || contract.approvalStatus === approvalFilter;

      return matchesSearch && matchesLifecycle && matchesApproval;
    });
  }, [analysis, search, lifecycleFilter, approvalFilter]);

  const pendingContracts = analysis.contracts.filter(
    (contract) => contract.approvalStatus === "pending",
  );

  function decide(contractId, decision) {
    if (!APPROVAL_STATUSES.includes(decision)) return;

    setApprovals((current) => {
      if (current[contractId] !== "pending") return current;
      return { ...current, [contractId]: decision };
    });
  }

  function resetWorkbench() {
    setAsOfDate(INITIAL_AS_OF_DATE);
    setApprovals(initialApprovals);
    setSearch("");
    setLifecycleFilter("all");
    setApprovalFilter("all");
  }

  const summary = analysis.summary;

  return (
    <main style={styles.page} data-testid="contract-renewal-workbench">
      <div style={styles.shell}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>Legal operations / Contract portfolio</p>
            <h1 style={styles.heading}>Contract renewal workbench</h1>
            <p style={styles.subtitle}>
              Monitor renewal windows, notice obligations, and approval
              decisions.
            </p>
          </div>
          <button
            type="button"
            style={styles.button}
            onClick={resetWorkbench}
            data-testid="reset-workbench"
          >
            Reset workbench
          </button>
        </header>

        <section style={styles.panel} data-testid="renewal-summary">
          <h2 style={styles.sectionTitle}>Portfolio overview</h2>
          <div style={styles.summaryGrid}>
            <Metric
              label="Total contracts"
              value={summary.totalContracts}
              testId="total-contracts"
            />
            <Metric
              label="Active contracts"
              value={summary.activeContracts}
              testId="active-contracts"
            />
            <Metric
              label="Expired contracts"
              value={summary.expiredContracts}
              testId="expired-contracts"
            />
            <Metric
              label="In renewal window"
              value={summary.renewalWindowCount}
              testId="renewal-window-count"
            />
            <Metric
              label="Notice due"
              value={summary.noticeDueCount}
              testId="notice-due-count"
            />
            <Metric
              label="Notice overdue"
              value={summary.noticeOverdueCount}
              testId="notice-overdue-count"
            />
            <Metric
              label="Pending approvals"
              value={summary.pendingApprovals}
              testId="pending-approvals"
            />
            <Metric
              label="Annual contract value"
              value={formatCurrency(summary.totalAnnualValueCents)}
              testId="total-annual-value"
            />
          </div>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "13px",
            }}
          >
            Reference date
            <input
              type="date"
              value={asOfDate}
              onChange={(event) => setAsOfDate(event.target.value)}
              style={{ ...styles.field, width: "170px" }}
              data-testid="as-of-date"
            />
          </label>
        </section>

        <section style={{ ...styles.panel, marginTop: "16px" }}>
          <h2 style={styles.sectionTitle}>Contract register</h2>
          <div style={styles.filters}>
            <input
              type="search"
              aria-label="Search contracts"
              placeholder="Search contract or vendor..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={styles.field}
              data-testid="contract-search"
            />
            <select
              aria-label="Filter by lifecycle"
              value={lifecycleFilter}
              onChange={(event) => setLifecycleFilter(event.target.value)}
              style={styles.field}
              data-testid="lifecycle-filter"
            >
              <option value="all">All lifecycle statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="renewal-window">Renewal window</option>
              <option value="notice-due">Notice due</option>
              <option value="notice-overdue">Notice overdue</option>
              <option value="expired">Expired</option>
            </select>
            <select
              aria-label="Filter by approval"
              value={approvalFilter}
              onChange={(event) => setApprovalFilter(event.target.value)}
              style={styles.field}
              data-testid="approval-filter"
            >
              <option value="all">All approval statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <button
              type="button"
              style={styles.button}
              onClick={() => {
                setSearch("");
                setLifecycleFilter("all");
                setApprovalFilter("all");
              }}
            >
              Clear filters
            </button>
          </div>

          <div style={styles.tableWrap}>
            <table style={styles.table} data-testid="contract-table">
              <thead>
                <tr>
                  {[
                    "Contract",
                    "Vendor",
                    "Owner",
                    "Annual value",
                    "Start date",
                    "End date",
                    "Notice deadline",
                    "Renewal window",
                    "Lifecycle",
                    "Auto-renew",
                    "Approval",
                  ].map((heading) => (
                    <th style={styles.th} key={heading}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredContracts.map((contract) => (
                  <tr
                    key={contract.id}
                    data-testid={`contract-row-${contract.id}`}
                  >
                    <td style={styles.td}>
                      <strong>{contract.name}</strong>
                      <div style={{ ...styles.muted, marginTop: "4px" }}>
                        {contract.renewalTermMonths}-month renewal
                      </div>
                    </td>
                    <td style={styles.td}>{contract.vendor}</td>
                    <td style={styles.td}>{contract.owner}</td>
                    <td style={styles.td}>
                      {formatCurrency(contract.annualValueCents)}
                    </td>
                    <td style={styles.td}>{formatDate(contract.startDate)}</td>
                    <td style={styles.td}>{formatDate(contract.endDate)}</td>
                    <td style={styles.td}>
                      {formatDate(contract.noticeDeadline)}
                    </td>
                    <td style={styles.td}>
                      {formatDate(contract.renewalWindowStart)}
                    </td>
                    <td style={styles.td}>
                      <StatusBadge
                        value={contract.lifecycleStatus}
                        colors={lifecycleColors}
                      />
                    </td>
                    <td style={styles.td}>
                      {contract.autoRenew ? "Enabled" : "Disabled"}
                    </td>
                    <td style={styles.td}>
                      <span data-testid={`approval-status-${contract.id}`}>
                        <StatusBadge
                          value={contract.approvalStatus}
                          colors={approvalColors}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredContracts.length === 0 && (
                  <tr>
                    <td
                      style={{
                        ...styles.td,
                        textAlign: "center",
                        padding: "28px",
                      }}
                      colSpan={11}
                    >
                      <span data-testid="empty-contracts">
                        No contracts match these filters.
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div style={styles.lowerGrid}>
          <section style={styles.panel} data-testid="approval-queue">
            <h2 style={styles.sectionTitle}>Approval queue</h2>
            <p style={{ ...styles.subtitle, margin: "-8px 0 16px" }}>
              Review contracts awaiting a renewal decision.
            </p>
            {pendingContracts.length === 0 ? (
              <p style={styles.muted}>There are no pending approvals.</p>
            ) : (
              pendingContracts.map((contract) => (
                <article
                  key={contract.id}
                  style={styles.approvalCard}
                  data-testid={`approval-row-${contract.id}`}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: "13px" }}>
                        {contract.name}
                      </strong>
                      <div
                        style={{
                          ...styles.muted,
                          fontSize: "12px",
                          marginTop: "5px",
                        }}
                      >
                        {contract.vendor} · {contract.owner}
                      </div>
                    </div>
                    <strong style={{ fontSize: "13px", whiteSpace: "nowrap" }}>
                      {formatCurrency(contract.annualValueCents)}
                    </strong>
                  </div>
                  <div
                    style={{
                      ...styles.muted,
                      fontSize: "12px",
                      marginTop: "9px",
                    }}
                  >
                    Expires {formatDate(contract.endDate)} · Notice by{" "}
                    {formatDate(contract.noticeDeadline)}
                  </div>
                  <div style={styles.actionRow}>
                    <button
                      type="button"
                      style={styles.approve}
                      onClick={() => decide(contract.id, "approved")}
                      data-testid={`approve-contract-${contract.id}`}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      style={styles.reject}
                      onClick={() => decide(contract.id, "rejected")}
                      data-testid={`reject-contract-${contract.id}`}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.sectionTitle}>Renewal guidance</h2>
            <div
              style={{ fontSize: "13px", lineHeight: 1.7, color: "#59697e" }}
            >
              <p>
                <strong>Renewal window:</strong> The configured number of days
                before contract expiry when renewal planning begins.
              </p>
              <p>
                <strong>Notice deadline:</strong> The last date to provide
                notice under the contract's notice-period terms.
              </p>
              <p>
                <strong>Notice due:</strong> The notice deadline is within the
                next 30 calendar days.
              </p>
              <p>
                <strong>Notice overdue:</strong> The notice deadline has passed,
                but the contract has not yet expired.
              </p>
              <p style={{ marginBottom: 0 }}>
                <strong>Auto-renew:</strong> Indicates whether the contract
                terms include automatic renewal.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
