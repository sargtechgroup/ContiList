export interface User {
  id: number;
  uuid: string;
  name: string;
  email: string;
  role: 'customer' | 'pro' | 'admin';
  phone: string;
  location: string;
  avatar_color: string;
  email_verified?: boolean;
  isMainAdmin?: boolean;
  created_at: string;
  proProfile?: ProProfile | null;
}

export interface ProProfile {
  id: number;
  user_id: number;
  business_name: string;
  tagline: string;
  bio: string;
  website?: string;
  location: string;
  service_radius_miles: number;
  categories: string[];
  services: string[];
  starting_price: string;
  years_experience: number;
  crew_size?: string;
  emergency_service?: boolean;
  free_estimates?: boolean;
  license_number?: string;
  insurance_provider?: string;
  insurance_policy?: string;
  business_registration?: string;
  vetting_doc_url?: string;
  id_doc_url?: string;
  insurance_doc_url?: string;
  id_verified_at?: string;
  verification_status?: 'pending' | 'verified' | 'rejected';
  vetting_notes?: string;
  response_time: string;
  verified: boolean;
  top_pro: boolean;
  priority_plan?: boolean;
  priority_since?: string;
  membership_tier?: 'free' | 'priority' | 'growth' | 'agency';
  auto_refill_enabled?: boolean;
  auto_refill_threshold?: number;
  auto_refill_pack?: string;
  annual_badge_expires?: string;
  suspended?: boolean;
  suspension_reason?: string;
  credits: number;
  hires_count: number;
  rating: number;
  reviews_count: number;
  highlights: string[];
  owner_name?: string;
  owner_email?: string;
  user_uuid?: string;
  avatar_color?: string;
  owner_phone?: string;
  reviews?: Review[];
  photos?: ProPhoto[];
}

export interface ProPhoto {
  id: number;
  pro_id: number;
  image_url: string;
  title: string;
  caption: string;
  category_tag: string;
  created_at: string;
}

export interface ServiceQuestion {
  key: string;
  label: string;
  options: string[];
}

export interface ServiceItem {
  id: number;
  category_id: number;
  category_slug?: string;
  category_name?: string;
  slug: string;
  name: string;
  popular: boolean;
  avg_price: string;
  credit_cost: number;
  questions: ServiceQuestion[];
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  icon: string;
  description: string;
  image_url: string;
  featured: boolean;
  proCount: number;
  services: ServiceItem[];
}

export interface Quote {
  id: number;
  request_id: number;
  pro_id: number;
  price_estimate: string;
  message: string;
  status: 'sent' | 'accepted' | 'declined';
  decline_reason?: string;
  counter_price?: string;
  created_at: string;
  business_name?: string;
  rating?: number;
  reviews_count?: number;
  pro_location?: string;
  response_time?: string;
  verified?: number | boolean;
  top_pro?: number | boolean;
  pro_owner_name?: string;
  pro_color?: string;
  request_title?: string;
  service_name?: string;
  request_location?: string;
  request_budget?: string;
  request_status?: string;
  customer_name?: string;
  escrow_id?: number;
  escrow_amount?: number;
  escrow_fee?: number;
  escrow_payout?: number;
  escrow_status?: 'held_in_escrow' | 'released' | 'refunded';
  escrow_ref?: string;
  pro_deals?: Array<{
    id: number;
    title: string;
    discount_badge: string;
    original_price: number;
    deal_price: number;
  }>;
}

export interface RequestPhoto {
  id: number;
  request_id: number;
  image_url: string;
  caption: string;
  created_at: string;
}

export interface ServiceRequest {
  id: number;
  customer_id: number;
  service_slug: string;
  service_name: string;
  category_slug: string;
  title: string;
  description: string;
  company_name?: string;
  location: string;
  budget: string;
  timeline: string;
  answers: Record<string, string>;
  photos?: RequestPhoto[];
  credit_cost: number;
  is_urgent?: boolean;
  exclusive_available?: boolean;
  exclusive_credit_cost?: number;
  exclusive_cost_usd?: number;
  is_exclusive_owner?: boolean;
  status: 'open' | 'quoted' | 'hired' | 'completed' | 'cancelled';
  hired_pro_id?: number | null;
  created_at: string;
  quotes?: Quote[];
  // Lead fields
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_color?: string;
  credit_cost_usd?: number;
  quotes_count?: number;
  max_quotes?: number;
  spots_left?: number;
  priority_locked?: boolean;
  early_access_secs_left?: number;
  already_quoted?: boolean;
  my_quote_id?: number | null;
}

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  popular: boolean;
}

export interface CreditTransaction {
  id: number;
  pro_id: number;
  credits_delta: number;
  amount_usd: number;
  description: string;
  created_at: string;
}

export interface ProFinancialLedgerItem {
  id: number;
  request_id: number;
  created_at: string;
  request_title: string;
  service_name: string;
  request_location: string;
  customer_name: string;
  status: 'sent' | 'accepted' | 'declined';
  request_status: string;
  price_estimate: string;
  parsed_amount: number;
  final_amount: number | null;
  credit_cost: number;
  lead_cost_usd: number;
  net_profit_usd: number;
  decline_reason: string;
  counter_price: string;
}

export interface ProFinancialMonthly {
  month: string;
  acceptedCount: number;
  declinedCount: number;
  pendingCount: number;
  revenue: number;
  declinedValue: number;
  leadSpend: number;
  netProfit: number;
}

export interface DealItem {
  id: number;
  pro_id: number;
  category_slug: string;
  title: string;
  description: string;
  discount_badge: string;
  original_price: number;
  deal_price: number;
  location: string;
  expires_at: string;
  image_url: string;
  featured: boolean;
  claims_count: number;
  active?: boolean;
  pro_rating?: number;
  pro_reviews_count?: number;
  pro_verified?: boolean;
  created_at: string;
}

export interface ProFinancialsResponse {
  summary: {
    acceptedRevenue: number;
    completedRevenue: number;
    inProgressRevenue: number;
    pendingValue: number;
    declinedValue: number;
    acceptedCount: number;
    pendingCount: number;
    declinedCount: number;
    totalQuotes: number;
    winRatePct: number;
    totalLeadSpendUsd: number;
    dealSpendUsd?: number;
    dealCreditsUsed?: number;
    prioritySpendUsd?: number;
    totalSiteSpendUsd?: number;
    totalCreditsUsed: number;
    totalLeadCreditsUsed?: number;
    totalCreditsPurchasedUsd: number;
    currentCredits: number;
    currentCreditsValueUsd: number;
    netProfitUsd: number;
    avgJobValue: number;
    costPerHire: number;
    roiMultiple: number;
    pricePerCreditUsd: number;
  };
  monthly: ProFinancialMonthly[];
  ledger: ProFinancialLedgerItem[];
  transactions?: CreditTransaction[];
}

export interface Review {
  id: number;
  pro_id: number;
  customer_id: number;
  rating: number;
  title: string;
  comment: string;
  service_name: string;
  created_at: string;
  customer_name: string;
  customer_color: string;
  pro_name?: string;
}

export interface Conversation {
  quote_id: number;
  price_estimate: string;
  quote_status: string;
  request_id: number;
  request_title: string;
  service_name: string;
  request_status: string;
  pro_id?: number;
  counterpart_name: string;
  counterpart_color: string;
  last_message: string;
  last_message_at: string;
}

export interface Message {
  id: number;
  quote_id: number;
  sender_user_id: number;
  body: string;
  created_at: string;
  sender_name: string;
  sender_role: 'customer' | 'pro';
  sender_color: string;
}
