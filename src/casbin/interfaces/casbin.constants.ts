/**
 * Constants for Casbin resources and actions
 */

export enum CasbinResource {
  // Platform management
  PLATFORM = 'platform',
  TENANT = 'tenant',
  TENANT_SUBSCRIPTION = 'tenant_subscription',
  PLATFORM_CONFIG = 'platform_config',
  SYSTEM_MONITORING = 'system_monitoring',
  CROSS_TENANT_ANALYTICS = 'cross_tenant_analytics',
  PLATFORM_BILLING = 'platform_billing',
  TENANT_ONBOARDING = 'tenant_onboarding',
  TENANT_HIERARCHY = 'tenant_hierarchy',
  SYSTEM_LOGS = 'system_logs',
  PLATFORM_USERS = 'platform_users',
  
  // User management
  USER = 'user',
  STAFF = 'staff',
  ROLE = 'role',
  PERMISSION = 'permission',
  POLICY = 'policy',
  AUTH = 'auth',
  
  // Hotel management
  HOTEL = 'hotel',
  HOTEL_CHAIN = 'hotel_chain',
  ROOM = 'room',
  ROOM_TYPE = 'room_type',
  
  // Booking management
  BOOKING = 'booking',
  RESERVATION = 'reservation',
  
  // Service management
  SERVICE = 'service',
  SERVICE_CATEGORY = 'service_category',
  
  // Customer management
  CUSTOMER = 'customer',
  CUSTOMER_GROUP = 'customer_group',
  
  // Finance management
  INVOICE = 'invoice',
  PAYMENT = 'payment',
  REPORT = 'report',
  ADDITIONAL_SERVICE = 'additional_service',

  // Housekeeping management
  AMENITY_DEFINITION = 'amenity_definition',
  CLEANING_TASK = 'cleaning_task',
  HOUSEKEEPING_STAFF = 'housekeeping_staff',
  HOUSEKEEPING_MANAGER = 'housekeeping_manager',
  HOUSEKEEPING = 'housekeeping',
  
  // Notification management
  NOTIFICATION = 'notification',
}

export enum CasbinAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  APPROVE = 'approve',
  REJECT = 'reject',
  CANCEL = 'cancel',
  ASSIGN = 'assign',
  UNASSIGN = 'unassign',
  EXPORT = 'export',
  IMPORT = 'import',
  CHECK_IN = 'check_in',
  CHECK_OUT = 'check_out',
  LOGIN = 'login',
  // Personal operations
  PROFILE = 'profile',
  PUBLIC_READ = 'public_read',
}
