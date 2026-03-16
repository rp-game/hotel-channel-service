// ============================================================================
// YAML Template Interfaces — snake_case matching the YAML structure
// ============================================================================

// --- Hotel Template ---

export interface OnboardingHotelYaml {
  version: string;
  hotel: HotelYaml;
  room_types: RoomTypeYaml[];
  pricing: PricingYaml;
  housekeeping?: HousekeepingYaml;
  loyalty_program?: LoyaltyProgramYaml;
  customer_segments?: CustomerSegmentYaml[];
  staff?: StaffYaml[];
  website?: WebsiteYaml;
}

// --- Chain Template ---

export interface OnboardingChainYaml {
  version: string;
  chain: ChainYaml;
  loyalty_program?: LoyaltyProgramYaml;
  customer_segments?: CustomerSegmentYaml[];
  staff?: StaffYaml[];
  sub_hotels: SubHotelYaml[];
}

export interface ChainYaml {
  name: string;
  slug: string;
  description?: string;
  contact_email: string;
  contact_phone?: string;
  address?: string;
  city?: string;
  country?: string;
  operation_settings?: Record<string, any>;
  tenant_settings?: Record<string, any>;
}

export interface SubHotelYaml {
  hotel: HotelYaml;
  room_types: RoomTypeYaml[];
  pricing: PricingYaml;
  housekeeping?: HousekeepingYaml;
  staff?: StaffYaml[];
  website?: WebsiteYaml;
}

// --- Shared Sections ---

export interface HotelYaml {
  name: string;
  type?: string;
  slug: string;
  description?: string;
  chain_id?: string;
  address: string;
  city: string;
  country: string;
  postal_code?: string;
  latitude?: number;
  longitude?: number;
  contact_email: string;
  contact_phone?: string;
  stars?: number;
  phone?: string;
  email?: string;
  website?: string;
  status?: string;
  amenities?: string[];
  operation_settings?: Record<string, any>;
  policies?: Record<string, any>;
  tenant_settings?: Record<string, any>;
}

export interface RoomTypeYaml {
  name: string;
  description?: string;
  base_price: number;
  capacity: number;
  number_of_beds?: number;
  images?: string[];
  amenities?: string[];
  features?: Record<string, any>;
  rooms: RoomYaml[];
}

export interface RoomYaml {
  room_number: string;
  floor: number;
}

export interface PricingYaml {
  rate_plans: RatePlanYaml[];
  seasonal_rates?: SeasonalRateYaml[];
}

export interface RatePlanYaml {
  name: string;
  description?: string;
  type: string;
  is_active?: boolean;
  parent_rate_plan?: string;
  derivation_type?: string;
  derivation_value?: number;
  cancellation_policy?: Record<string, any>;
  meal_plan?: string;
  payment_type?: string;
  deposit_percent?: number;
}

export interface SeasonalRateYaml {
  season_name: string;
  room_type: string;
  start_date: string;
  end_date: string;
  adjustment_type: string;
  adjustment_value: number;
  description?: string;
  is_active?: boolean;
}

export interface HousekeepingYaml {
  amenities: HousekeepingAmenityYaml[];
}

export interface HousekeepingAmenityYaml {
  name: string;
  category?: string;
  description?: string;
  cost?: number;
  estimated_time?: number;
  is_available?: boolean;
}

export interface LoyaltyProgramYaml {
  name: string;
  description?: string;
  is_active?: boolean;
  tier_basis?: string;
  points_validity_period?: number;
  earning_rules?: Record<string, any>;
  redemption_rules?: Record<string, any>;
  tiers?: LoyaltyTierYaml[];
}

export interface LoyaltyTierYaml {
  name: string;
  description?: string;
  min_points: number;
  max_points?: number | null;
  points_multiplier?: number;
  tier_order: number;
  color?: string;
  icon?: string;
  benefits?: Record<string, any>;
}

export interface StaffYaml {
  first_name: string;
  last_name: string;
  email: string;
  employee_id?: string;
  position?: string;
  staff_status?: string;
  roles: string[];
  phone?: string;
  department?: string;
}

export interface CustomerSegmentYaml {
  name: string;
  description?: string;
  type: string;   // RFM | BEHAVIORAL | DEMOGRAPHIC | GEOGRAPHIC | VALUE_BASED | LIFECYCLE | CUSTOM
  status?: string; // ACTIVE | INACTIVE | ARCHIVED
  auto_update?: boolean;
  update_frequency?: string;
  criteria?: Record<string, any>;
  rfm_rules?: Record<string, any>;
  behavioral_rules?: Record<string, any>;
  demographic_rules?: Record<string, any>;
  value_rules?: Record<string, any>;
}

export interface WebsiteYaml {
  settings?: WebsiteSettingsYaml;
  pages?: WebsitePageYaml[];
  gallery?: WebsiteGalleryYaml[];
}

export interface WebsiteSettingsYaml {
  theme?: Record<string, any>;
  menus?: WebsiteMenuYaml[];
}

export interface WebsiteMenuYaml {
  id: string;
  label: string;
  items: Record<string, any>[];
}

export interface WebsitePageYaml {
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  excerpt?: Record<string, string>;
  status?: string;
  metadata?: Record<string, any>;
}

export interface WebsiteGalleryYaml {
  url: string;
  alt_text?: Record<string, string>;
  collection?: string;
}

// ============================================================================
// Execution Context — accumulates IDs and maps as steps execute
// ============================================================================

export interface OnboardingContext {
  tenantId: string;
  hotelId: string;
  tenantSlug: string;
  hotelCode?: number;
  chainTenantId?: string;
  roomTypeMap: Map<string, string>;   // room type name → UUID
  ratePlanMap: Map<string, string>;   // rate plan name → UUID
  generatedPasswords: Array<{ email: string; tempPassword: string }>;
  created: Array<{ step: string; entityType: string; id: string; name: string }>;
  errors: Array<{ step: string; message: string; details?: any }>;
  warnings: string[];
}

// ============================================================================
// API Response
// ============================================================================

export interface OnboardingResult {
  success: boolean;
  templateType: 'hotel' | 'chain';
  dryRun: boolean;
  created: Array<{
    step: string;
    entityType: string;
    id: string;
    name: string;
  }>;
  errors: Array<{
    step: string;
    message: string;
    details?: any;
  }>;
  warnings: string[];
  generatedPasswords?: Array<{
    email: string;
    tempPassword: string;
  }>;
}
