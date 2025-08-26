export const NATS_SERVICE = 'NATS_SERVICE';
export const BOOKING_SERVICE = 'BOOKING_SERVICE';
export const CRM_SERVICE = 'CRM_SERVICE';

// Service Configuration
export const SERVICES = {
  INVENTORY: {
    NAME: 'INVENTORY_SERVICE',
    BASE_URL: process.env.INVENTORY_SERVICE_URL || 'http://sazi-inventory-service:3000',
    ENDPOINTS: {
      ROOMS: '/rooms',
      ROOM_AVAILABILITY: '/room-availability',
      ROOM_TYPES: '/room-types',
    },
  },
  BOOKING: {
    NAME: 'BOOKING_SERVICE',
    BASE_URL: process.env.BOOKING_SERVICE_URL || 'http://sazi-booking-service:3000',
    ENDPOINTS: {
      BOOKINGS: '/bookings',
      CHECK_IN: '/check-in',
      CHECK_OUT: '/check-out',
    },
  },
  PAYMENT: {
    NAME: 'PAYMENT_SERVICE',
    BASE_URL: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005',
    ENDPOINTS: {
      PAYMENTS: '/payments',
      INVOICES: '/invoices',
      TRANSACTIONS: '/transactions',
    },
  },
  USER: {
    NAME: 'USER_SERVICE',
    BASE_URL: process.env.USER_SERVICE_URL || 'http://localhost:3002',
    ENDPOINTS: {
      USERS: '/users',
      TENANTS: '/tenants',
      AUTH: '/auth',
    },
  },
  AUTH: {
    NAME: 'AUTH_SERVICE',
    BASE_URL: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    ENDPOINTS: {
      LOGIN: '/auth/login',
      REFRESH: '/auth/refresh',
      VALIDATE: '/auth/validate-permission',
    },
  },
  CRM: {
    NAME: 'CRM_SERVICE',
    BASE_URL: process.env.CRM_SERVICE_URL || 'http://localhost:3006',
    ENDPOINTS: {
      CUSTOMERS: '/customers',
      INTERACTIONS: '/interactions',
      LOYALTY: '/loyalty',
    },
  },
  PRICING: {
    NAME: 'PRICING_SERVICE',
    BASE_URL: process.env.PRICING_SERVICE_URL || 'http://sazi-pricing-service:3000',
    ENDPOINTS: {
      RATES: '/rates',
      PROMOTIONS: '/promotions',
      ANALYTICS: '/analytics',
    },
  },
  HOUSEKEEPING: {
    NAME: 'HOUSEKEEPING_SERVICE',
    BASE_URL: process.env.HOUSEKEEPING_SERVICE_URL || 'http://localhost:3008',
    ENDPOINTS: {
      TASKS: '/tasks',
      AMENITIES: '/amenities',
      STAFF: '/staff',
    },
  },
  REPORT: {
    NAME: 'REPORT_SERVICE',
    BASE_URL: process.env.REPORT_SERVICE_URL || 'http://localhost:3009',
    ENDPOINTS: {
      REPORTS: '/reports',
      ANALYTICS: '/analytics',
    },
  },
} as const;

// HTTP Client Configuration
export const HTTP_CONFIG = {
  timeout: parseInt(process.env.HTTP_TIMEOUT || '5000'),
  maxRedirects: parseInt(process.env.HTTP_MAX_REDIRECTS || '5'),
  retries: parseInt(process.env.HTTP_RETRIES || '3'),
  retryDelay: parseInt(process.env.HTTP_RETRY_DELAY || '1000'),
};

// Service URLs for HttpModule configuration
export const getServiceUrls = () => ({
  inventoryServiceUrl: SERVICES.INVENTORY.BASE_URL,
  bookingServiceUrl: SERVICES.BOOKING.BASE_URL,
  paymentServiceUrl: SERVICES.PAYMENT.BASE_URL,
  userServiceUrl: SERVICES.USER.BASE_URL,
  authServiceUrl: SERVICES.AUTH.BASE_URL,
  crmServiceUrl: SERVICES.CRM.BASE_URL,
  pricingServiceUrl: SERVICES.PRICING.BASE_URL,
  housekeepingServiceUrl: SERVICES.HOUSEKEEPING.BASE_URL,
  reportServiceUrl: SERVICES.REPORT.BASE_URL,
});
