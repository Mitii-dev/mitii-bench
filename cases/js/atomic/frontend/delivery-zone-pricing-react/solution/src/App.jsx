import { useMemo, useState } from "react";

const DELIVERY_ZONES = [
  {
    name: "Central",
    fee: 25,
    polygon: [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ],
  },
  {
    name: "North",
    fee: 30,
    polygon: [
      [-5, 3],
      [5, 3],
      [5, 10],
      [-5, 10],
    ],
  },
  {
    name: "South",
    fee: 28,
    polygon: [
      [-5, -10],
      [5, -10],
      [5, -3],
      [-5, -3],
    ],
  },
  {
    name: "East",
    fee: 32,
    polygon: [
      [3, -3],
      [10, -3],
      [10, 3],
      [3, 3],
    ],
  },
  {
    name: "West",
    fee: 30,
    polygon: [
      [-10, -3],
      [-3, -3],
      [-3, 3],
      [-10, 3],
    ],
  },
];

const DISTANCE_BANDS = [
  { max: 2, label: "0–2 km", fee: 0 },
  { max: 5, label: "Over 2–5 km", fee: 15 },
  { max: 8, label: "Over 5–8 km", fee: 30 },
  { max: 10, label: "Over 8–10 km", fee: 50 },
];

function pointOnSegment(point, start, end) {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;

  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);

  if (Math.abs(cross) > 1e-9) {
    return false;
  }

  const dot = (x - x1) * (x2 - x1) + (y - y1) * (y2 - y1);
  const lengthSquared = (x2 - x1) ** 2 + (y2 - y1) ** 2;

  return dot >= -1e-9 && dot <= lengthSquared + 1e-9;
}

function pointInPolygon(point, polygon) {
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const current = polygon[i];
    const previous = polygon[j];

    if (pointOnSegment(point, previous, current)) {
      return true;
    }

    const intersects =
      current[1] > point[1] !== previous[1] > point[1] &&
      point[0] <
        ((previous[0] - current[0]) * (point[1] - current[1])) /
          (previous[1] - current[1]) +
          current[0];

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

export function calculateDeliveryQuote({
  x,
  y,
  orderValue,
  peak = false,
  heavy = false,
}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return {
      serviceable: false,
      reason: "Enter valid east/west and north/south coordinates.",
    };
  }

  if (!Number.isFinite(orderValue) || orderValue < 0) {
    return {
      serviceable: false,
      reason: "Enter a valid order value of $0 or more.",
    };
  }

  const zone = DELIVERY_ZONES.find((item) =>
    pointInPolygon([x, y], item.polygon),
  );

  if (!zone) {
    return {
      serviceable: false,
      reason: "Location is outside all delivery-zone polygons.",
    };
  }

  const distance = Math.hypot(x, y);

  if (distance > 10) {
    return {
      serviceable: false,
      reason: "Location exceeds the maximum delivery distance of 10 km.",
      zone: zone.name,
      distance,
    };
  }

  const distanceBand = DISTANCE_BANDS.find((band) => distance <= band.max);

  const orderDiscount =
    orderValue >= 1000 ? zone.fee : orderValue >= 500 ? 5 : 0;

  const peakSurcharge = peak ? 12 : 0;
  const heavySurcharge = heavy ? 20 : 0;

  const total = Math.max(
    0,
    zone.fee +
      distanceBand.fee -
      orderDiscount +
      peakSurcharge +
      heavySurcharge,
  );

  return {
    serviceable: true,
    zone: zone.name,
    distance: Math.round(distance * 100) / 100,
    distanceBand: distanceBand.label,
    zoneFee: zone.fee,
    distanceFee: distanceBand.fee,
    orderDiscount,
    peakSurcharge,
    heavySurcharge,
    total: Math.round(total * 100) / 100,
  };
}

function formatMoney(value) {
  return `$${value.toFixed(2)}`;
}

export function App() {
  const [xInput, setXInput] = useState("1");
  const [yInput, setYInput] = useState("1");
  const [orderInput, setOrderInput] = useState("300");
  const [peak, setPeak] = useState(false);
  const [heavy, setHeavy] = useState(false);

  const quote = useMemo(() => {
    if (
      xInput.trim() === "" ||
      yInput.trim() === "" ||
      orderInput.trim() === ""
    ) {
      return {
        serviceable: false,
        reason: "Enter valid coordinates and an order value.",
      };
    }

    return calculateDeliveryQuote({
      x: Number(xInput),
      y: Number(yInput),
      orderValue: Number(orderInput),
      peak,
      heavy,
    });
  }, [xInput, yInput, orderInput, peak, heavy]);

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>DELIVERY OPERATIONS</p>
        <h1 style={styles.title}>Delivery Zone Pricing Engine</h1>
        <p style={styles.subtitle}>
          Calculate delivery fees from service zones, distance, order value, and
          surcharges.
        </p>
      </header>

      <div style={styles.layout}>
        <section style={styles.panel} aria-label="Delivery inputs">
          <h2 style={styles.sectionTitle}>Delivery details</h2>

          <div style={styles.inputGrid}>
            <label style={styles.label}>
              East / west coordinate (km)
              <input
                type="number"
                step="0.1"
                value={xInput}
                onChange={(event) => setXInput(event.target.value)}
                style={styles.input}
              />
            </label>

            <label style={styles.label}>
              North / south coordinate (km)
              <input
                type="number"
                step="0.1"
                value={yInput}
                onChange={(event) => setYInput(event.target.value)}
                style={styles.input}
              />
            </label>

            <label style={styles.label}>
              Order value ($)
              <input
                type="number"
                min="0"
                step="0.01"
                value={orderInput}
                onChange={(event) => setOrderInput(event.target.value)}
                style={styles.input}
              />
            </label>
          </div>

          <h3 style={styles.subheading}>Additional charges</h3>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={peak}
              onChange={(event) => setPeak(event.target.checked)}
            />
            <span>Peak-hour surcharge</span>
            <strong>+$12.00</strong>
          </label>

          <label style={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={heavy}
              onChange={(event) => setHeavy(event.target.checked)}
            />
            <span>Heavy-order surcharge</span>
            <strong>+$20.00</strong>
          </label>

          <div style={styles.ruleNote}>
            <strong>Pricing rules</strong>
            <p>Order value $500+: $5 off the zone fee.</p>
            <p>Order value $1,000+: zone fee waived.</p>
            <p>Maximum delivery distance: 10 km.</p>
          </div>
        </section>

        <section style={styles.quotePanel} aria-label="Delivery quote">
          <div style={styles.quoteHeader}>
            <div>
              <p style={styles.eyebrow}>CALCULATION RESULT</p>
              <h2 style={styles.sectionTitle}>Delivery quote</h2>
            </div>
            <span
              style={{
                ...styles.status,
                ...(quote.serviceable ? styles.available : styles.unavailable),
              }}
              role="status"
            >
              {quote.serviceable ? "Service available" : "Delivery unavailable"}
            </span>
          </div>

          {quote.serviceable ? (
            <>
              <div style={styles.zoneSummary}>
                <span style={styles.muted}>Selected delivery zone</span>
                <strong style={styles.zoneName}>{quote.zone}</strong>
                <span style={styles.muted}>
                  {quote.distance.toFixed(2)} km from dispatch hub
                </span>
              </div>

              <dl style={styles.breakdown}>
                <div style={styles.breakdownRow}>
                  <dt>Zone base fee</dt>
                  <dd>{formatMoney(quote.zoneFee)}</dd>
                </div>
                <div style={styles.breakdownRow}>
                  <dt>Distance band</dt>
                  <dd>{quote.distanceBand}</dd>
                </div>
                <div style={styles.breakdownRow}>
                  <dt>Distance fee</dt>
                  <dd>{formatMoney(quote.distanceFee)}</dd>
                </div>
                <div style={styles.breakdownRow}>
                  <dt>Order-value discount</dt>
                  <dd style={styles.discount}>
                    −{formatMoney(quote.orderDiscount)}
                  </dd>
                </div>
                <div style={styles.breakdownRow}>
                  <dt>Peak-hour surcharge</dt>
                  <dd>{formatMoney(quote.peakSurcharge)}</dd>
                </div>
                <div style={styles.breakdownRow}>
                  <dt>Heavy-order surcharge</dt>
                  <dd>{formatMoney(quote.heavySurcharge)}</dd>
                </div>
              </dl>

              <div style={styles.totalRow}>
                <span>Total delivery fee</span>
                <strong>{formatMoney(quote.total)}</strong>
              </div>
            </>
          ) : (
            <div style={styles.errorPanel}>
              <strong>Unable to calculate delivery fee</strong>
              <p>{quote.reason}</p>
            </div>
          )}
        </section>
      </div>

      <section style={styles.zonePanel} aria-label="Delivery zones">
        <h2 style={styles.sectionTitle}>Delivery zones</h2>
        <div style={styles.zoneGrid}>
          {DELIVERY_ZONES.map((zone) => (
            <div key={zone.name} style={styles.zoneCard}>
              <strong>{zone.name}</strong>
              <span>{formatMoney(zone.fee)} base fee</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "32px",
    background: "#f3f5f8",
    color: "#172536",
    fontFamily: "Inter, system-ui, sans-serif",
    boxSizing: "border-box",
  },
  header: {
    maxWidth: "1050px",
    margin: "0 auto 26px",
  },
  eyebrow: {
    margin: "0 0 8px",
    color: "#647d95",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.5px",
  },
  title: {
    margin: 0,
    fontSize: "clamp(25px, 4vw, 34px)",
    letterSpacing: "-0.8px",
  },
  subtitle: {
    color: "#65758a",
    fontSize: "14px",
    lineHeight: 1.6,
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    gap: "18px",
    maxWidth: "1050px",
    margin: "0 auto",
    alignItems: "start",
  },
  panel: {
    padding: "22px",
    background: "#fff",
    border: "1px solid #e0e6ed",
    borderRadius: "13px",
  },
  quotePanel: {
    padding: "22px",
    background: "#fff",
    border: "1px solid #e0e6ed",
    borderRadius: "13px",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "18px",
    fontWeight: 700,
  },
  inputGrid: {
    display: "grid",
    gap: "16px",
    marginTop: "20px",
  },
  label: {
    display: "grid",
    gap: "7px",
    color: "#46576b",
    fontSize: "12px",
    fontWeight: 600,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #d5dee8",
    borderRadius: "8px",
    color: "#1e3044",
    fontSize: "14px",
  },
  subheading: {
    margin: "25px 0 12px",
    fontSize: "13px",
  },
  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 0",
    borderBottom: "1px solid #edf0f4",
    fontSize: "12px",
    color: "#46576b",
  },
  ruleNote: {
    marginTop: "20px",
    padding: "14px",
    background: "#f5f7fa",
    borderRadius: "8px",
    fontSize: "11px",
    color: "#617287",
    lineHeight: 1.5,
  },
  quoteHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  status: {
    padding: "7px 9px",
    borderRadius: "20px",
    fontSize: "10px",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  available: {
    background: "#e6f5ed",
    color: "#23734b",
  },
  unavailable: {
    background: "#fff0ed",
    color: "#b34436",
  },
  zoneSummary: {
    display: "grid",
    gap: "6px",
    marginTop: "22px",
    padding: "16px",
    background: "#f5f7fa",
    borderRadius: "9px",
  },
  muted: {
    color: "#718196",
    fontSize: "11px",
  },
  zoneName: {
    fontSize: "22px",
  },
  breakdown: {
    margin: "18px 0 0",
  },
  breakdownRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    padding: "12px 0",
    borderBottom: "1px solid #edf0f4",
    fontSize: "12px",
  },
  discount: {
    color: "#218354",
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginTop: "18px",
    padding: "16px",
    borderRadius: "9px",
    background: "#182d42",
    color: "#fff",
    fontSize: "13px",
  },
  errorPanel: {
    marginTop: "22px",
    padding: "18px",
    borderRadius: "9px",
    background: "#fff3f0",
    color: "#a23d32",
    fontSize: "13px",
    lineHeight: 1.6,
  },
  zonePanel: {
    maxWidth: "1050px",
    margin: "18px auto 0",
    padding: "20px",
    background: "#fff",
    border: "1px solid #e0e6ed",
    borderRadius: "13px",
  },
  zoneGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "10px",
    marginTop: "15px",
  },
  zoneCard: {
    display: "grid",
    gap: "5px",
    padding: "13px",
    background: "#f5f7fa",
    borderRadius: "8px",
    fontSize: "12px",
  },
};
