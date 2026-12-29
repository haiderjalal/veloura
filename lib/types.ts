export type Category = 'massage' | 'medical_spa' | 'skin' | 'thermal' | 'wellness';

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_pkr: number;
  studio_id: string;
  category: Category;
  studios?: { name: string; address: string | null } | null;
}

export type BookingStatus =
  | 'requested' | 'awaiting_payment' | 'payment_review'
  | 'confirmed' | 'cancelled' | 'completed' | 'rejected';

export interface Booking {
  id: string;
  status: BookingStatus;
  total_pkr: number;
  created_at: string;
  customer_note: string | null;
  wellness_services?: { name: string } | null;
  studios?: { name: string; address: string | null } | null;
  availability_slots?: { starts_at: string } | null;
}

export interface Staff {
  id: string;
  display_name: string;
  professional_bio: string | null;
  active: boolean;
  staff_services: { service_id: string }[];
}

export interface Studio {
  id: string;
  name: string;
  address: string | null;
  description: string | null;
  verified: boolean;
}
