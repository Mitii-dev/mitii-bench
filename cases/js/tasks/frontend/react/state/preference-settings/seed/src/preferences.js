export const initialPreferences = [
  {
    title: "Product Updates",
    category: "Product",
    description: "New features, improvements, and product announcements.",
    email: true,
    push: true,
    sms: false,
  },
  {
    title: "Security Alerts",
    category: "Security",
    description: "Login alerts, suspicious activity, and security updates.",
    email: true,
    push: true,
    sms: true,
  },
  {
    title: "Billing & Payments",
    category: "Account",
    description: "Payment confirmations, invoices, and billing reminders.",
    email: true,
    push: false,
    sms: true,
  },
  {
    title: "Weekly Reports",
    category: "Reports",
    description: "Weekly activity reports and account summaries.",
    email: true,
    push: false,
    sms: false,
  },
  {
    title: "Tips & Recommendations",
    category: "Engagement",
    description: "Helpful tips, personalized suggestions, and guides.",
    email: false,
    push: true,
    sms: false,
  },
  {
    title: "System Maintenance",
    category: "System",
    description: "Scheduled maintenance and service availability updates.",
    email: true,
    push: true,
    sms: false,
  },
];

export const channels = ["email", "push", "sms"];
