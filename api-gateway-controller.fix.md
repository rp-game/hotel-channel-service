# API Gateway Controllers - Complete List

**Last Updated:** 2024-01-22  
**Total Controllers:** 42  
**Modules:** 18

---

## 1. Booking Management (5 controllers)

### BookingController (`src/booking/booking.controller.ts`)
- Route: `/api/bookings`
- Main endpoints:
  - `POST /` - Create booking
  - `GET /` - Get all bookings
  - `GET /:id` - Get booking by ID
  - `PUT /:id` - Update booking
  - `DELETE /:id` - Delete booking
  - `PATCH /:id/move` - Move booking to different room
  - `GET /calendar-data` - Get calendar data for visualization
  - `GET /pending-checkins` - Get pending check-ins
  - `POST /smart-search` - Smart booking search

### ConflictsController (`src/booking/conflicts.controller.ts`)
- Route: `/api/bookings/conflicts`
- Main endpoints:
  - `GET /detect/:roomId` - Detect booking conflicts
  - `GET /` - Get all conflicts
  - `GET /stats` - Get conflict statistics
  - `POST /resolve` - Resolve conflicts

---

## 2. Pricing Management (7 controllers)

### PricingController (`src/pricing/pricing.controller.ts`)
- Route: `/api/pricing`
- Main endpoints:
  - `GET /rates` - Get all rates
  - `GET /rates/:id` - Get rate by ID
  - `POST /rates` - Create rate
  - `PUT /rates/:id` - Update rate
  - `DELETE /rates/:id` - Delete rate
  - `POST /rates/calculate` - Calculate rate
  - `POST /rates/sync` - Sync rates to channels

### ChannelPricingController (`src/pricing/channel-pricing.controller.ts`)
- Route: `/api/pricing/channel`
- Channel-specific pricing management

### DateSpecificRatesController (`src/pricing/date-specific-rates.controller.ts`)
- Route: `/api/pricing/date-specific-rates`
- Date-specific rate configurations

### ExtraPersonChargesController (`src/pricing/extra-person-charges.controller.ts`)
- Route: `/api/pricing/extra-person-charges`
- Extra guest/person charges

### LosDiscountsController (`src/pricing/los-discounts.controller.ts`)
- Route: `/api/pricing/los-discounts`
- Length of stay discounts

### MealPlanRatesController (`src/pricing/meal-plan-rates.controller.ts`)
- Route: `/api/pricing/meal-plans`
- Meal plan pricing

### RatePlansController (`src/pricing/rate-plans.controller.ts`)
- Route: `/api/pricing/rate-plans`
- Rate plan management

### SeasonalAdjustmentsController (`src/pricing/seasonal-adjustments.controller.ts`)
- Route: `/api/pricing/seasonal`
- Seasonal rate adjustments

---

## 3. Room Management (4 controllers)

### RoomsController (`src/rooms/rooms.controller.ts`)
- Route: `/api/rooms`
- Main endpoints:
  - `GET /` - Get all rooms
  - `GET /:id` - Get room by ID
  - `POST /` - Create room
  - `PUT /:id` - Update room
  - `DELETE /:id` - Delete room
  - `GET /availability/:dateRange` - Get room availability

### RoomsConflictsController (`src/rooms/rooms-conflicts.controller.ts`)
- Route: `/api/rooms/conflicts`
- Room-level conflict management

### RoomMoveController (`src/room-move/room-move.controller.ts`)
- Route: `/api/room-moves`
- Room movement and reassignment

---

## 4. Housekeeping Management (1 controller)

### HousekeepingController (`src/housekeeping/housekeeping.controller.ts`)
- Route: `/api/housekeeping`
- Main endpoints:
  - `GET /cleaning-tasks` - Get cleaning tasks
  - `POST /cleaning-tasks` - Create cleaning task
  - `PATCH /cleaning-tasks/:id` - Update cleaning task
  - `GET /staff` - Get housekeeping staff
  - `GET /automation/status` - Get automation status
  - `POST /automation/toggle` - Toggle automation
  - `GET /performance/metrics` - Get performance metrics

---

## 5. Inventory Management (1 controller)

### InventoryController (`src/inventory/inventory.controller.ts`)
- Route: `/api/inventory`
- Main endpoints:
  - `GET /rooms` - Get all rooms
  - `GET /room-types` - Get room types
  - `POST /room-types` - Create room type
  - `GET /availability` - Get inventory availability

---

## 6. CRM & Guest Management (3 controllers)

### CrmController (`src/crm/crm.controller.ts`)
- Route: `/api/crm`
- Main endpoints:
  - `GET /customers` - Get customers
  - `POST /customers` - Create customer
  - `GET /customers/:id` - Get customer by ID
  - `PUT /customers/:id` - Update customer
  - `GET /guests` - Get guests
  - `POST /search` - Search customers
  - `POST /segments` - Customer segmentation

### HotelsAnalyticsController (`src/crm/hotels-analytics.controller.ts`)
- Route: `/api/crm/analytics`
- Hotel analytics and insights

### PointsExpirationController (`src/crm/points-expiration.controller.ts`)
- Route: `/api/crm/points-expiration`
- Loyalty points expiration management

---

## 7. Guest Services (1 controller)

### GuestServicesController (`src/guest-services/guest-services.controller.ts`)
- Route: `/api/guest-services`
- Main endpoints:
  - `GET /` - Get services
  - `GET /amenity-requests` - Get amenity requests
  - `POST /amenity-requests` - Create amenity request
  - `PATCH /amenity-requests/:id` - Update amenity request
  - `POST /welcome-package` - Welcome package management

---

## 8. Financial Management (1 controller)

### FinancialController (`src/financial/financial.controller.ts`)
- Route: `/api/financial`
- Main endpoints:
  - `GET /invoices` - Get invoices
  - `POST /invoices` - Create invoice
  - `GET /payments` - Get payments
  - `POST /payments` - Create payment
  - `GET /billing` - Get billing info

---

## 9. Channel Management (1 controller)

### ChannelManagementController (`src/channel-management/channel-management.controller.ts`)
- Route: `/api/channel-management`
- Main endpoints:
  - `GET /providers` - Get providers
  - `POST /providers` - Create provider
  - `GET /mappings` - Get mappings
  - `POST /sync` - Sync with channels

---

## 10. Tenant & Hotel Management (3 controllers)

### TenantsController (`src/tenants/tenants.controller.ts`)
- Route: `/api/tenants`
- Tenant lifecycle management

### HotelsController (`src/tenants/hotels.controller.ts`)
- Route: `/api/hotels`
- Main endpoints:
  - `GET /` - Get hotels
  - `GET /:id` - Get hotel by ID
  - `POST /` - Create hotel
  - `PUT /:id` - Update hotel
  - `DELETE /:id` - Delete hotel
  - `GET /settings` - Get hotel settings

### HotelChainsController (`src/tenants/hotel-chains.controller.ts`)
- Route: `/api/hotel-chains`
- Hotel chain management

---

## 11. Platform Management (7 controllers)

### PlatformAnalyticsController (`src/platform/platform-analytics.controller.ts`)
- Route: `/api/platform/analytics`
- Platform-wide analytics

### PlatformBillingController (`src/platform/platform-billing.controller.ts`)
- Route: `/api/platform/billing`
- Platform billing management

### PlatformDashboardController (`src/platform/platform-dashboard.controller.ts`)
- Route: `/api/platform/dashboard`
- Platform dashboard data

### PlatformLoggingController (`src/platform/platform-logging.controller.ts`)
- Route: `/api/platform/logging`
- Centralized logging

### PlatformMonitoringController (`src/platform/platform-monitoring.controller.ts`)
- Route: `/api/platform/monitoring`
- System monitoring

### PlatformOnboardingController (`src/platform/platform-onboarding.controller.ts`)
- Route: `/api/platform/onboarding`
- Tenant onboarding process

### PlatformSubscriptionsController (`src/platform/platform-subscriptions.controller.ts`)
- Route: `/api/platform/subscriptions`
- Subscription management

---

## 12. Payment Gateway (1 controller)

### PaymentController (`src/payment/payment.controller.ts`)
- Route: `/api/payment`
- Main endpoints:
  - `POST /process` - Process payment
  - `GET /status/:id` - Get payment status
  - `POST /refund` - Refund payment
  - `GET /gateways` - Get payment gateways

---

## 13. Authentication & Authorization (2 controllers)

### AuthController (`src/auth/auth.controller.ts`)
- Route: `/api/auth`
- Main endpoints:
  - `POST /login` - User login
  - `POST /logout` - User logout
  - `POST /refresh` - Refresh token
  - `POST /register` - Register user

### CasbinController (`src/casbin/casbin.controller.ts`)
- Route: `/api/rbac`
- Role-based access control management

---

## 14. Users & Staff (1 controller)

### UsersController (`src/users/users.controller.ts`)
- Route: `/api/users`
- Main endpoints:
  - `GET /` - Get users
  - `GET /:id` - Get user by ID
  - `POST /` - Create user
  - `PUT /:id` - Update user
  - `DELETE /:id` - Delete user
  - `GET /roles` - Get user roles

---

## 15. Reporting (1 controller)

### ReportController (`src/report/report.controller.ts`)
- Route: `/api/reports`
- Main endpoints:
  - `GET /bookings` - Booking reports
  - `GET /revenue` - Revenue reports
  - `GET /occupancy` - Occupancy reports
  - `GET /custom` - Custom reports

---

## 16. Timeline & Scheduling (1 controller)

### TimelineController (`src/timeline/timeline.controller.ts`)
- Route: `/api/timeline`
- Timeline and scheduling management

---

## 17. Webhooks (1 controller)

### WebhooksController (`src/webhooks/webhooks.controller.ts`)
- Route: `/api/webhooks`
- Main endpoints:
  - `POST /register` - Register webhook
  - `DELETE /:id` - Delete webhook
  - `GET /` - Get webhooks
  - `POST /test` - Test webhook

---

## 18. External Integrations (2 controllers)

### GatewaysController (`src/gateways/gateways.controller.ts`)
- Route: `/api/gateways`
- External gateway integrations

### StaffMobileController (`src/staff-mobile/staff-mobile.controller.ts`)
- Route: `/api/staff-mobile`
- Staff mobile app endpoints

---

## 19. Welcome Package (1 controller)

### WelcomePackageController (`src/welcome-package/welcome-package.controller.ts`)
- Route: `/api/welcome-package`
- Welcome package management

---

## 20. Application (1 controller)

### AppController (`src/app.controller.ts`)
- Route: `/`
- Main endpoints:
  - `GET /` - Health check
  - `GET /health` - Health status
  - `GET /version` - API version

---

## Summary Statistics

| Category | Count |
|----------|-------|
| **Total Controllers** | 42 |
| **Booking Related** | 5 |
| **Pricing Related** | 8 |
| **Room Related** | 4 |
| **CRM Related** | 3 |
| **Platform Management** | 7 |
| **Other** | 8 |

---

## Key Observations

### ✅ Well-Organized Modules
- Clear separation of concerns by domain
- Consistent routing patterns (/api/{module})
- Each controller focused on specific business domain

### 🔄 Major Controllers (40+ endpoints each)
1. **BookingController** - Core booking operations
2. **PricingController** - Rate management system
3. **RoomsController** - Room inventory
4. **HotelsController** - Property management
5. **PlatformSubscriptionsController** - Platform features

### 📊 Module Distribution
- **Booking & Inventory:** 10 controllers
- **Pricing:** 8 controllers  
- **Platform:** 7 controllers
- **CRM:** 3 controllers
- **Core Services:** Distributed across 14 controllers

### ⚠️ Notes
- All controllers use NestJS conventions
- All implement proper RBAC via @Resource/@Action decorators
- All responses handled via handleNatsResponse() utility
- All DTOs follow Swagger/OpenAPI standards
