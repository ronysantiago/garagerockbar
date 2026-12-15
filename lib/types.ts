export type PaymentMethod = "usdt" | "bs";
export type OrderStatus = "pending" | "confirmed" | "rejected";
export type EventStatus = "draft" | "published";

export type PaymentMethods = {
  usdt?: { address?: string; network?: string };
  bs?: {
    bank?: string;
    account_type?: string;
    account_number?: string;
    rif?: string;
    holder?: string;
    phone?: string;
  };
};

export type EventRecord = {
  id: string;
  slug: string;
  title: string;
  description: string;
  lineup?: string;
  flyer_url: string | null;
  date: string;
  time: string;
  price_usd: number;
  capacity: number;
  bcv_rate: number;
  payment_methods: PaymentMethods;
  status: EventStatus;
  created_at: string;
  remaining_capacity?: number;
};

export type PublicTicket = { attendee_name: string; code: string; checked_in?: boolean };

export type OrderRecord = {
  id: string;
  public_code: string;
  event_id: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  quantity: number;
  total_usd: number;
  total_bs: number;
  bcv_rate_used: number;
  payment_method: PaymentMethod;
  reference: string;
  receipt_url: string | null;
  status: OrderStatus;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  events?: { title: string; slug: string; date: string } | null;
  tickets?: { attendee_name: string }[];
};

export type AttendeeRow = {
  id: string;
  attendee_name: string;
  code: string;
  checked_in: boolean;
  checked_in_at: string | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  payment_method: PaymentMethod;
  total_usd: number;
  total_bs: number;
};
