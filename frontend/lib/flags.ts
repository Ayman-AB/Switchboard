export type FlagStatus = "ON" | "OFF" | "MAINTENANCE";
export type Environment = "dev" | "prod";

export type Flag = {
  name: string;
  key: string;
  status: FlagStatus;
  rollout: number;
  changed: string;
};

export const initialFlags: Flag[] = [
  { name: "New checkout", key: "new-checkout", status: "ON", rollout: 25, changed: "8 min ago" },
  { name: "Order tracking map", key: "order-tracking-map", status: "ON", rollout: 100, changed: "2 hours ago" },
  { name: "Referral program", key: "referral-program", status: "OFF", rollout: 0, changed: "Yesterday" },
  { name: "Checkout service", key: "checkout-service", status: "MAINTENANCE", rollout: 0, changed: "Yesterday" },
  { name: "Annual plans", key: "annual-plans", status: "ON", rollout: 50, changed: "3 days ago" },
];

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");