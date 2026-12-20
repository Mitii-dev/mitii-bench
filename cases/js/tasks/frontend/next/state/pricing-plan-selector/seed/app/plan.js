export const PLANS = [
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: 10,
    yearlyPrice: 100,
    features: {
      storage: "10 GB",
      teamMembers: 1,
      projects: 3,
      premiumSupport: false,
    },
    limitations: ["Limited storage", "No premium support"],
  },
  {
    id: "pro",
    name: "Pro",
    monthlyPrice: 20,
    yearlyPrice: 200,
    features: {
      storage: "100 GB",
      teamMembers: 10,
      projects: 25,
      premiumSupport: true,
    },
    limitations: ["Limited to 10 team members"],
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 30,
    yearlyPrice: 300,
    features: {
      storage: "1 TB",
      teamMembers: 100,
      projects: "Unlimited",
      premiumSupport: true,
    },
    limitations: [],
  },
];

export const FEATURES = [
  { id: "storage", label: "Storage Capacity" },
  { id: "teamMembers", label: "Team Members" },
  { id: "projects", label: "Projects" },
  { id: "premiumSupport", label: "Premium Support" },
];

export const CURRENCY = "USD";
