export interface ServiceItem {
  name: string;
  price?: string | null;
  duration?: string | null;
  description?: string | null;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Agent {
  id: string;
  slug: string;
  status: string;
  vertical: string;
  business_name: string;
  source_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  hours_of_operation: string | null;
  services_offered: { items?: ServiceItem[] } | ServiceItem[];
  faqs: { items?: FaqItem[] } | FaqItem[];
  sales_hook: string | null;
  booking_url: string | null;
  twilio_number: string | null;
  notification_email: string | null;
  system_prompt: string;
  policies: string | null;
  created_at: string;
  updated_at: string;
  require_service_selection?: boolean;
}

export type LeadStatus = "new" | "needs_followup" | "booked" | "closed";
export type LeadUrgency = "high" | "normal" | "low";
export type LeadIntent =
  | "booking_request"
  | "pricing_policy"
  | "consultation"
  | "urgent_issue"
  | "general_faq";

export interface TranscriptMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface Lead {
  id: string;
  agent_id: string;
  visitor_name: string;
  visitor_phone: string | null;
  visitor_email: string | null;
  source: string;
  intent_category: LeadIntent;
  urgency: LeadUrgency;
  status: LeadStatus;
  service_interest: string | null;
  location_preference: string | null;
  preferred_window: string | null;
  booked_via_link: boolean;
  ai_summary: string;
  followup_guide: string;
  transcript: TranscriptMessage[];
  staff_notes: string | null;
  contacted_at: string | null;
  created_at: string;
  updated_at: string;
  estimated_value?: number | null;
}
