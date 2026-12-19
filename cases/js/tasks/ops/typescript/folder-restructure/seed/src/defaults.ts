export type AppDefaults = {
  service: string;
  version: string;
  currency: string;
};

export function loadDefaults(): AppDefaults {
  return { service: "inventory", version: "1.0.0", currency: "USD" };
}
