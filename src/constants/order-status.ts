export const ORDER_TYPES = ["topup", "joki", "account_purchase"] as const;

export const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "in_progress",
  "delivered",
  "completed",
  "failed",
  "cancelled",
  "refunded",
  "disputed",
  "expired",
] as const;

export type OrderType = (typeof ORDER_TYPES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
