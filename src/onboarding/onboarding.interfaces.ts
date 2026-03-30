// ============================================================================
// YAML Template Interfaces — snake_case matching the YAML structure
// ============================================================================

// --- Hotel Template ---

export interface OnboardingHotelYaml {
  version: string;
  default_password?: string; // "random" or a fixed password
  hotel: HotelYaml;
  room_types: RoomTypeYaml[];
  pricing: PricingYaml;
  housekeeping?: HousekeepingYaml;
  loyalty_program?: LoyaltyProgramYaml;
  customer_segments?: CustomerSegmentYaml[];
  einvoice_settings?: EInvoiceSettingsYaml;
  payment_methods?: PaymentMethodYaml[];
  corporate_accounts?: CorporateAccountYaml[];
  warehouses?: WarehouseYaml[];
  stock_items?: StockItemYaml[];
  promotions?: PromotionYaml[];
  guest_services?: GuestServiceYaml[];
  notification_templates?: NotificationTemplateYaml[];
  staff?: StaffYaml[];
  website?: WebsiteYaml;
}

// --- Chain Template ---

export interface OnboardingChainYaml {
  version: string;
  default_password?: string; // "random" or a fixed password
  chain: ChainYaml;
  loyalty_program?: LoyaltyProgramYaml;
  customer_segments?: CustomerSegmentYaml[];
  corporate_accounts?: CorporateAccountYaml[];
  promotions?: PromotionYaml[];
  chain_warehouses?: WarehouseYaml[];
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
  einvoice_settings?: EInvoiceSettingsYaml;
  payment_methods?: PaymentMethodYaml[];
  warehouses?: WarehouseYaml[];
  stock_items?: StockItemYaml[];
  guest_services?: GuestServiceYaml[];
  notification_templates?: NotificationTemplateYaml[];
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
  room_type_base_rates?: RoomTypeBaseRateYaml[];
  hourly_pricing_rules?: HourlyPricingRuleYaml[];
  los_discounts?: LosDiscountYaml[];
  meal_plan_rates?: MealPlanRateYaml[];
  extra_person_charges?: ExtraPersonChargeYaml[];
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

export interface RoomTypeBaseRateYaml {
  room_type: string;
  base_rate: number;
  weekday_rate?: number;
  weekend_rate?: number;
  hourly_rate?: number;
  use_weekday_weekend?: boolean;
  currency?: string;
}

export interface HourlyPricingRuleYaml {
  room_type: string;
  min_hours: number;
  max_hours: number;
  pricing_strategy: string;
  fallback_hourly_rate?: number;
  enable_dynamic_adjustments?: boolean;
  currency?: string;
  priority?: number;
  description?: string;
  hourly_blocks: HourlyBlockYaml[];
  peak_periods?: HourlyPeakPeriodYaml[];
}

export interface HourlyBlockYaml {
  block_name: string;
  from_hour: number;
  to_hour: number;
  rate_per_hour: number;
  is_flat?: boolean;
  flat_amount?: number;
}

export interface HourlyPeakPeriodYaml {
  period_name: string;
  start_time: string;
  end_time: string;
  days_of_week: number[];
  adjustment_type: string;
  multiplier?: number;
  fixed_adjustment?: number;
  priority?: number;
}

export interface LosDiscountYaml {
  room_type?: string;
  min_nights: number;
  max_nights?: number;
  discount_type: string;
  discount_value: number;
  description?: string;
  currency?: string;
  is_active?: boolean;
}

export interface MealPlanRateYaml {
  room_type: string;
  meal_plan_type: string;
  description?: string;
  additional_charge: number;
  currency?: string;
  is_active?: boolean;
}

export interface ExtraPersonChargeYaml {
  room_type: string;
  standard_occupancy: number;
  max_occupancy: number;
  extra_adult_charge: number;
  extra_child_charge?: number;
  child_max_age?: number;
  currency?: string;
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
  password?: string; // "random" or a fixed password; falls back to default_password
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

// --- New Sections (7–13) ---

export interface EInvoiceSettingsYaml {
  provider_type: string; // HILO | VIETTEL | VNPT | MISA
  api_url: string;
  username?: string;
  password?: string;
  api_key?: string;
  serial_cert?: string;
  tax_code: string;
  company_name: string;
  company_address: string;
  pattern: string;
  serial: string;
  default_currency?: string;
  default_vat_rate?: number;
  is_active?: boolean;
}

export interface PaymentMethodYaml {
  name: string;
  description?: string;
  is_active?: boolean;
}

export interface CorporateAccountYaml {
  account_code: string;
  company_name: string;
  industry?: string;
  tax_code?: string;
  address?: string;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
  payment_method?: string;
  payment_term_days?: number;
  credit_limit?: number;
  contract_number?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  projected_room_nights?: number;
  status?: string;
  contract_status?: string;
  renewal_reminder_days?: number;
  notes?: string;
}

export interface WarehouseYaml {
  name: string;
  description?: string;
  is_default?: boolean;
  scope?: 'HOTEL' | 'CHAIN';
  location?: string;
}

export interface WarehouseAllocationYaml {
  warehouse_name: string;
  initial_stock: number;
  unit_price?: number;
}

export interface StockItemYaml {
  code?: string;
  name: string;
  category: string; // AMENITY | F_AND_B | HOUSEKEEPING | MAINTENANCE | LINEN | OTHER
  sub_category?: string;
  unit: string; // piece | bottle | kg | liter | pack | roll | set
  selling_price?: number;
  reorder_level?: number;
  is_active?: boolean;
  is_minibar_item?: boolean;
  is_per_guest_amenity?: boolean;
  has_expiry?: boolean;
  image_url?: string;
  notes?: string;
  warehouse_allocations?: WarehouseAllocationYaml[];
}

export interface PromotionYaml {
  name: string;
  code: string;
  description?: string;
  start_date: string;
  end_date: string;
  discount_type: string; // PERCENTAGE | FIXED | FREE_NIGHT
  discount_value: number;
  free_night_stay_required?: number;
  free_night_count?: number;
  applicable_room_types?: string[];
  applicable_channels?: string[];
  minimum_stay?: number;
  maximum_stay?: number;
  minimum_advance_booking_days?: number;
  maximum_advance_booking_days?: number;
  blackout_dates?: string[];
  usage_limit?: number;
  max_usage_per_customer?: number;
  flash_sale_start_time?: string;
  flash_sale_end_time?: string;
  is_active?: boolean;
}

export interface GuestServiceYaml {
  name: string;
  description?: string;
  service_type: string; // SPA | RESTAURANT | ROOM_SERVICE | LAUNDRY | TRANSPORTATION | TOUR | CONCIERGE | FITNESS | BUSINESS_CENTER | OTHER
  status?: string; // ACTIVE | INACTIVE | MAINTENANCE
  price?: number;
  currency?: string;
  duration_minutes?: number;
  max_capacity?: number;
  requires_booking?: boolean;
  advance_booking_hours?: number;
  operating_hours?: string;
  location?: string;
  contact_info?: string;
  amenities?: string[];
  special_requirements?: string;
}

export interface NotificationTemplateYaml {
  name: string;
  channel: string; // in_app | push | sms | email | websocket
  provider: string; // email | sms | zalo
  provider_template_id: string;
  description?: string;
  variables?: string[];
  is_active?: boolean;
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
  warehouseMap: Map<string, string>;  // warehouse name → UUID
  generatedPasswords: Array<{ email: string; tempPassword: string }>;
  created: Array<{ step: string; entityType: string; id: string; name: string; details?: Record<string, any> }>;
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
    details?: Record<string, any>;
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
