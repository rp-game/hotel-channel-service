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
  HOTEL_SETTINGS = 'hotel_settings',
  ROOM = 'room',
  ROOM_TYPE = 'room_type',
  
  // Booking management
  BOOKING = 'booking',
  RESERVATION = 'reservation',
  
  // Service management
  SERVICE = 'service',
  SERVICE_CATEGORY = 'service_category',
  ADDITIONAL_SERVICE = 'additional_service',
  
  // Customer management
  CUSTOMER = 'customer',
  CUSTOMER_GROUP = 'customer_group',
  LOYALTY_PROGRAM = 'loyalty_program',
  
  // Finance management
  INVOICE = 'invoice',
  PAYMENT = 'payment',
  CASHIER_SHIFT = 'cashier_shift',
  PAYMENT_GATEWAY = 'payment_gateway',
  PRICING = 'pricing',
  PROMOTION = 'promotion',
  VOUCHER = 'voucher',
  REPORT = 'report',

  // Analytics
  ANALYTICS = 'analytics',

  // Menu visibility (separate from API resource permissions)
  MENU = 'menu',

  // Guest services
  AMENITY_REQUEST = 'amenity_request',
  GUEST_SERVICES = 'guest_services',

  // Housekeeping management
  AMENITY_DEFINITION = 'amenity_definition',
  CLEANING_TASK = 'cleaning_task',
  HOUSEKEEPING_STAFF = 'housekeeping_staff',
  HOUSEKEEPING_MANAGER = 'housekeeping_manager',
  HOUSEKEEPING = 'housekeeping',
  
  // Notification management
  NOTIFICATION = 'notification',
  NOTIFICATION_CONFIG = 'notification_config',
  NOTIFICATION_ADDON = 'notification_addon',
  NOTIFICATION_TEMPLATES = 'notification_templates',

  // CRM resources
  CRM_CUSTOMER = 'crm.customer',
  CRM_ANALYTICS = 'crm.customer_analytics',
  CRM_SEGMENTS = 'crm.customer_segments',
  CRM_MARKETING = 'crm.marketing',
  CRM_FEEDBACK = 'crm.feedback',
  CRM_LOYALTY_ANALYTICS = 'crm.loyalty_analytics',
  CRM_LOYALTY_CAMPAIGNS = 'crm.loyalty_campaigns',
  CRM_POINTS_EXPIRATION = 'crm.points_expiration',

  // Room management resources
  ROOMS_STATUS = 'rooms.status',
  ROOMS_BOOKING_CONFLICT = 'rooms.booking_conflict',
  ROOMS_SMART_BOOKING = 'rooms.smart_booking',
  ROOMS_HOUSEKEEPING_SCHEDULER = 'rooms.housekeeping_scheduler',
  ROOMS_CHECKIN_INTERFACE = 'rooms.checkin_interface',
  ROOMS_TIMELINE_SETTINGS = 'rooms.timeline_settings',
  ROOMS_ANALYTICS = 'rooms.analytics',

  // Pricing resources
  PRICING_ROOM_RATES = 'pricing.room_rates',

  // Guest Services resources
  GUEST_SERVICES_FEASIBILITY = 'guest_services.feasibility_assessment',
  GUEST_SERVICES_QUALITY = 'guest_services.quality_check',
  GUEST_SERVICES_GUEST_APPROVAL = 'guest_services.guest_approval',
  GUEST_SERVICES_COORDINATION = 'guest_services.department_coordination',
  GUEST_SERVICES_PREFERENCES = 'guest_services.customer_preferences',

  // Group Booking resources
  GROUP_BLOCK = 'group_block',

  // Travel Agent resources
  TRAVEL_AGENT = 'travel_agent',
  COMMISSION = 'commission',

  // Sales resources
  CORPORATE_ACCOUNT = 'corporate_account',
  CORPORATE_AR = 'corporate_ar',
  SALES_ACTIVITY = 'sales_activity',
  SALES_TARGET = 'sales_target',
  SALES_DASHBOARD = 'sales_dashboard',
  SALES_LEAD = 'sales_lead',
  SALES_COMMISSION = 'sales_commission',
  ALLOTMENT = 'allotment',

  // Channel Management resources
  CHANNEL_MANAGEMENT = 'channel_management',

  // E-Invoice resources
  EINVOICE = 'einvoice',
  EINVOICE_CONFIG = 'einvoice_config',

  // Audit resources
  AUDIT_LOG = 'audit_log',

  // Stock & Materials resources
  STOCK_ITEM = 'stock.item',
  STOCK_SUPPLIER = 'stock.supplier',
  STOCK_RECEIPT = 'stock.receipt',
  STOCK_ISSUE = 'stock.issue',
  STOCK_ADJUSTMENT = 'stock.adjustment',
  STOCK_SUPPLY_KIT = 'stock.supply_kit',
  STOCK_REPORT = 'stock.report',
  STOCK_ALERT = 'stock.alert',
  STOCK_WAREHOUSE = 'stock.warehouse',
  STOCK_TRANSFER = 'stock.transfer',
  STOCK_OVERRIDE = 'stock.override',
  STOCK_INTER_HOTEL_TRANSFER = 'stock.inter_hotel_transfer',
  STOCK_REQUISITION = 'stock.requisition',
  STOCK_CHAIN_DASHBOARD = 'stock.chain_dashboard',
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
  // Guest Services actions
  ASSESS_FEASIBILITY = 'assess_feasibility',
  PERFORM_QUALITY_CHECK = 'perform_quality_check',
  REQUEST_GUEST_APPROVAL = 'request_guest_approval',
  COORDINATE_DEPARTMENTS = 'coordinate_departments',
  VIEW_PREFERENCES = 'view_preferences',
  // Channel Management actions
  EXECUTE = 'execute',
  // Stock override action
  AUTHORIZE = 'authorize',
}
