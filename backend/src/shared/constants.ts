export const CUSTOMER_ROLE = "Customer";
export const DELIVERY_ROLE = "Delivery";

export const RECORD_STATUSES = ["pending", "process", "reject", "confirm", "return"] as const;
export const REQUEST_STATUSES = ["pending", "reviewing", "reject", "accept"] as const;
export const DELIVERY_STATUSES = ["waiting", "assigned", "picked_up", "on_the_way", "delivered", "failed", "return"] as const;
export const ORDER_SOURCES = ["other", "customer_request"] as const;
export const PAYMENT_METHODS = ["cash", "card", "waafi", "evc", "somtel", "somnet", "other"] as const;
export const DELIVERY_METHODS = ["home", "pickup", "contact"] as const;

export const IMAGE_SOURCES = ["seen", "owned"] as const;
