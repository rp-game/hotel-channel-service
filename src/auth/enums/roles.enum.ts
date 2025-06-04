/**
 * Enum representing user roles in the SaziHotel system
 * Đồng bộ với UserRole enum trong user-service
 */
export enum Role {
  // Platform level roles
  SYSTEM_ADMIN = 'system_admin',
  PLATFORM_SUPPORT = 'platform_support',
  
  // Hotel chain level roles
  CHAIN_OWNER = 'chain_owner',
  CHAIN_MANAGER = 'chain_manager',
  
  // Individual hotel level roles
  HOTEL_MANAGER = 'hotel_manager',
  FRONT_DESK = 'front_desk',
  NIGHT_SHIFT = 'night_shift',
  HOUSEKEEPING_MANAGER = 'housekeeping_manager',
  HOUSEKEEPING_STAFF = 'housekeeping_staff',
  ACCOUNTING = 'accounting',
  CRM_MANAGER = 'crm_manager',
  SERVICE_STAFF = 'service_staff',
}
