# API Gateway NATS Contracts Documentation

## Overview

This document provides comprehensive documentation of all NATS message patterns used in the API Gateway service. The API Gateway acts as an HTTP-to-NATS bridge, translating REST API calls to NATS messages for microservice communication.

## NATS Response Pattern

All NATS responses use the standardized `NatsResponse<T>` wrapper:

```typescript
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}
```

## Service Contracts

### 1. User Service Contracts

Location: `/src/users/users.service.ts`

#### User Management

##### `user.findAll`
- **Purpose**: Retrieve paginated list of users
- **Input Type**: `{ tenantId?: string; page?: number; limit?: number }`
- **Output Type**: `NatsResponse<{ users: any[]; total: number; page: number; limit: number }>`
- **Handler**: user-service `@MessagePattern('user.findAll')`

##### `user.findOne` 
- **Purpose**: Retrieve single user by ID
- **Input Type**: `{ id: string }`
- **Output Type**: `NatsResponse<{ user: any }>`
- **Handler**: user-service `@MessagePattern('user.findOne')`

##### `user.create`
- **Purpose**: Create new user
- **Input Type**: `any` (CreateUserDto)
- **Output Type**: `NatsResponse<{ user: any }>`
- **Handler**: user-service `@MessagePattern('user.create')`

##### `user.update`
- **Purpose**: Update existing user
- **Input Type**: `{ id: string; updateUserDto: any }`
- **Output Type**: `NatsResponse<{ user: any }>`
- **Handler**: user-service `@MessagePattern('user.update')`

##### `user.remove`
- **Purpose**: Remove user by ID
- **Input Type**: `{ id: string }`
- **Output Type**: `NatsResponse<{ success: boolean; message: string }>`
- **Handler**: user-service `@MessagePattern('user.remove')`

##### `user.activate`
- **Purpose**: Activate user account
- **Input Type**: `{ id: string }`
- **Output Type**: `NatsResponse<{ user: any; message: string }>`
- **Handler**: user-service `@MessagePattern('user.activate')`

##### `user.deactivate`
- **Purpose**: Deactivate user account
- **Input Type**: `{ id: string }`
- **Output Type**: `NatsResponse<{ user: any; message: string }>`
- **Handler**: user-service `@MessagePattern('user.deactivate')`

#### Staff Management

##### `user.staff.findAll`
- **Purpose**: Retrieve staff members with filtering
- **Input Type**: `{ hotelId?: string; roles?: string[]; staffStatus?: string }`
- **Output Type**: `NatsResponse<{ staff: any[]; total: number }>`
- **Handler**: user-service `@MessagePattern('user.staff.findAll')`

##### `user.staff.findOne`
- **Purpose**: Retrieve single staff member by ID
- **Input Type**: `{ id: string }`
- **Output Type**: `NatsResponse<{ staff: any }>`
- **Handler**: user-service `@MessagePattern('user.staff.findOne')`
- **Note**: ⚠️ Handler expects `{ staffId: string }`

##### `user.staff.create`
- **Purpose**: Create new staff member
- **Input Type**: `any` (CreateStaffDto)
- **Output Type**: `NatsResponse<{ staff: any; message: string }>`
- **Handler**: user-service `@MessagePattern('user.staff.create')`

##### `user.staff.updateStatus`
- **Purpose**: Update staff member status
- **Input Type**: `{ id: string; status: string }`
- **Output Type**: `NatsResponse<{ staff: any; message: string }>`
- **Handler**: user-service `@MessagePattern('user.staff.updateStatus')`

##### `user.staff.assignHotel`
- **Purpose**: Assign staff member to hotel
- **Input Type**: `{ id: string; hotelId: string }`
- **Output Type**: `NatsResponse<{ staff: any; message: string }>`
- **Handler**: user-service `@MessagePattern('user.staff.assignHotel')`

#### User Analytics

##### `user.stats`
- **Purpose**: Get user statistics
- **Input Type**: `{ tenantId?: string; hotelId?: string }`
- **Output Type**: `NatsResponse<{ totalUsers: number; activeUsers: number; staffCount: number }>`
- **Handler**: user-service `@MessagePattern('user.stats')`

##### `user.search`
- **Purpose**: Search users with query string
- **Input Type**: `{ query: string; tenantId?: string; role?: string; limit?: number }`
- **Output Type**: `NatsResponse<{ users: any[]; total: number }>`
- **Handler**: user-service `@MessagePattern('user.search')`

#### Role Management

##### `user.roles.assign`
- **Purpose**: Assign roles to user
- **Input Type**: `{ userId: string; roles: string[] }`
- **Output Type**: `NatsResponse<{ user: any; assignedRoles: string[] }>`
- **Handler**: user-service `@MessagePattern('user.roles.assign')`

### 2. Booking Service Contracts

Location: `/src/booking/booking.service.ts`

#### Booking Management

##### `booking.create`
- **Purpose**: Create new booking
- **Input Type**: `any` (CreateBookingDto)
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.create')`

##### `booking.find_all`
- **Purpose**: Retrieve paginated bookings list
- **Input Type**: `any` (FindBookingsDto)
- **Output Type**: `NatsResponse<{ bookings: any[]; total: number; page: number; limit: number }>`
- **Handler**: booking-service `@MessagePattern('booking.find_all')`

##### `booking.find_one`
- **Purpose**: Retrieve single booking by ID
- **Input Type**: `{ id: string; tenantId?: string; hotelId?: string }`
- **Output Type**: `NatsResponse<{ booking: any }>`
- **Handler**: booking-service `@MessagePattern('booking.find_one')`

##### `booking.update`
- **Purpose**: Update existing booking
- **Input Type**: `{ id: string; updateBookingDto: any; updatedBy: string }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.update')`

##### `booking.cancel`
- **Purpose**: Cancel booking
- **Input Type**: `{ id: string; tenantId?: string; hotelId?: string; cancelledBy?: string }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.cancel')`

##### `booking.delete`
- **Purpose**: Delete booking
- **Input Type**: `{ id: string; tenantId?: string; hotelId?: string }`
- **Output Type**: `NatsResponse<{ success: boolean; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.delete')`

##### `booking.confirm`
- **Purpose**: Confirm booking
- **Input Type**: `{ id: string; tenantId?: string; hotelId?: string; confirmedBy?: string }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.confirm')`

#### Booking Operations

##### `booking.check_in`
- **Purpose**: Check in booking
- **Input Type**: `{ id: string; checkInBookingDto: any }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.check_in')`

##### `booking.check_out`
- **Purpose**: Check out booking
- **Input Type**: `{ id: string; checkOutBookingDto: any; checkedOutBy: string }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: booking-service `@MessagePattern('booking.check_out')`
- **Note**: ⚠️ Parameter structure mismatch with handler

##### `booking.modify`
- **Purpose**: Modify booking details
- **Input Type**: `{ id: string; modificationData: any }`
- **Output Type**: `NatsResponse<{ booking: any; message: string }>`
- **Handler**: ❌ **MISSING HANDLER** - booking-service needs `@MessagePattern('booking.modify')`

### 3. Report Service Contracts

Location: `/src/report/report.service.ts`

**Note**: Report service already fully standardized with proper type templates.

#### Revenue Reports

##### `report.revenue`
- **Purpose**: Generate revenue reports
- **Input Type**: `RevenueReportRequestDto`
- **Output Type**: `NatsResponse<RevenueReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.revenue')`

##### `report.occupancy`
- **Purpose**: Generate occupancy reports
- **Input Type**: `OccupancyReportRequestDto`
- **Output Type**: `NatsResponse<OccupancyReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.occupancy')`

##### `report.dashboard`
- **Purpose**: Get dashboard data
- **Input Type**: `DashboardDataRequestDto`
- **Output Type**: `NatsResponse<DashboardDataResponseDto>`
- **Handler**: report-service `@MessagePattern('report.dashboard')`

##### `report.guest-analytics`
- **Purpose**: Generate guest analytics reports
- **Input Type**: `GuestAnalyticsRequestDto`
- **Output Type**: `NatsResponse<GuestAnalyticsResponseDto>`
- **Handler**: report-service `@MessagePattern('report.guest-analytics')`

##### `report.financial`
- **Purpose**: Generate financial reports
- **Input Type**: `FinancialReportRequestDto`
- **Output Type**: `NatsResponse<FinancialReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.financial')`

##### `report.performance`
- **Purpose**: Generate performance reports
- **Input Type**: `PerformanceReportRequestDto`
- **Output Type**: `NatsResponse<PerformanceReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.performance')`

##### `report.export`
- **Purpose**: Export reports to various formats
- **Input Type**: `ExportReportRequestDto`
- **Output Type**: `NatsResponse<ExportReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.export')`

##### `report.comparative`
- **Purpose**: Generate comparative reports
- **Input Type**: `ComparativeReportRequestDto`
- **Output Type**: `NatsResponse<ComparativeReportResponseDto>`
- **Handler**: report-service `@MessagePattern('report.comparative')`

### 4. Services Requiring Complete Standardization

#### 4.1 Housekeeping Service (`/src/housekeeping/housekeeping.service.ts`)
**Status**: ❌ **0% Standardized** (0/30+ calls)

**Critical NATS Calls Requiring Templates:**
```typescript
// Task Management
this.housekeepingClient.send('housekeeping.cleaning-tasks.create', createCleaningTaskDto)
this.housekeepingClient.send('housekeeping.cleaning-tasks.findAll', { tenantId, hotelId, ...filters })
this.housekeepingClient.send('housekeeping.cleaning-tasks.findOne', { id, tenantId, hotelId })

// Automation
this.housekeepingClient.send('housekeeping.automation.checkout', { tenantId, hotelId, bookingId })
this.housekeepingClient.send('housekeeping.automation.checkin', automationData)

// Staff Management
this.housekeepingClient.send('housekeeping.staff.findAll', staffFilters)
```

#### 4.2 Guest Services (`/src/guest-services/guest-services.service.ts`)
**Status**: ❌ **0% Standardized** (0/50+ calls)

**Critical NATS Calls Requiring Templates:**
```typescript
// Amenity Requests
this.bookingClient.send('amenity_requests.find_all', query)
this.bookingClient.send('amenity_requests.create', createDto)

// Customer Preferences
this.crmClient.send('customer_preferences.find_by_customer', { customerId, tenantId, hotelId })

// Service Bookings
this.bookingClient.send('service_bookings.find_all', queryDto)
```

#### 4.3 CRM Service (`/src/crm/crm.controller.ts`)
**Status**: ❌ **0% Standardized** (0/100+ calls)

**Critical Issue**: Uses generic pattern preventing type safety:
```typescript
// Current problematic pattern:
const result = await firstValueFrom(this.client.send(pattern, data));
```

#### 4.4 Staff Mobile Clients (`/src/staff-mobile/clients/`)
**Status**: ❌ **0% Standardized** (0/40+ calls)

**Files Requiring Complete Overhaul:**
- `housekeeping-service.client.ts`
- `booking-service.client.ts` 
- `user-service.client.ts`

#### 4.5 Payment Service (`/src/payment/payment.service.ts`)
**Status**: ❌ **0% Standardized** (0/18 calls)

**Critical NATS Calls:**
```typescript
this.paymentClient.send('invoice.create', invoiceData)
this.paymentClient.send('transaction.findAll', params)
```

#### 4.6 Tenant/Hotel Management Services
**Status**: ❌ **0% Standardized** (0/44+ calls)

**Files:**
- `tenants.service.ts` (7 calls)
- `hotels.service.ts` (12 calls)
- `hotel-chains.service.ts` (25+ calls)

#### 4.7 Additional Services Requiring Standardization

- **Authentication Service** (`/src/auth/auth.service.ts`) - 8+ calls
- **Financial Service** (`/src/financial/financial.service.ts`) - 20+ calls
- **Inventory Service** (`/src/inventory/inventory.service.ts`) - 12 calls
- **Pricing Service** (`/src/pricing/pricing.service.ts`) - 6+ calls
- **Room Move Service** (`/src/room-move/room-move.service.ts`) - 9 calls
- **Platform Services** (multiple files in `/src/platform/`) - 12+ calls
- **Timeline Service** (`/src/timeline/timeline.service.ts`) - 3 calls

## Known Issues and Fixes Required

### Critical Issues

1. **booking.modify Handler Missing**
   - Location: booking-service needs `@MessagePattern('booking.modify')` handler
   - Impact: API calls will fail with "No handlers for message" error

2. **booking.check_out Parameter Mismatch**
   - Issue: API Gateway passes separate `checkedOutBy` parameter
   - Handler expects it within `checkOutBookingDto`
   - Fix Required: Align parameter structure

### Minor Issues

3. **user.staff.findOne Parameter Mismatch**
   - Issue: API Gateway uses `{ id: string }`  
   - Handler expects `{ staffId: string }`
   - Fix Required: Update API Gateway parameter name

## Standardization Progress

### ✅ Fully Standardized Services (3/15)
- **Users Service**: 100% complete (15/15 NATS calls)
- **Report Service**: 100% complete (8/8 NATS calls)
- **Booking Service**: 40% complete (16/40+ NATS calls) - **Partially Standardized**

### ❌ Services Requiring Standardization (12/15)
- **Housekeeping Service**: 0% complete (0/30+ NATS calls)
- **Guest Services**: 0% complete (0/50+ NATS calls)
- **CRM Service**: 0% complete (0/100+ NATS calls)
- **Staff Mobile Clients**: 0% complete (0/40+ NATS calls)
- **Payment Service**: 0% complete (0/18 NATS calls)
- **Tenants/Hotels Services**: 0% complete (0/44+ NATS calls)
- **Inventory Service**: 0% complete (0/12 NATS calls)
- **Room Move Service**: 0% complete (0/9 NATS calls)
- **Platform Services**: 0% complete (0/12+ NATS calls)
- **Financial/Billing Services**: 0% complete (0/20+ NATS calls)
- **Auth Service**: 0% complete (0/8+ NATS calls)
- **Timeline Service**: 0% complete (0/3 NATS calls)

### Overall Statistics
- **Total NATS Calls Identified**: ~280 calls
- **Standardized**: ~45 calls (16%)
- **Missing Templates**: ~235 calls (84%)
- **Services Fully Compliant**: 3 out of 15 (20%)

## Type Safety Benefits

The NATS standardization provides:

- **Compile-time Type Checking**: Input/output types verified at build time
- **IntelliSense Support**: Full autocomplete for NATS message structures  
- **Documentation**: Self-documenting contracts through TypeScript types
- **Refactoring Safety**: Changes to types are caught across service boundaries
- **Consistency**: Standardized error handling and response structures

## Priority Action Plan

### Phase 1: High-Impact Services (Week 1)
1. **Housekeeping Service** - 30+ calls (critical for operations)
2. **Guest Services** - 50+ calls (high customer impact)  
3. **Staff Mobile Clients** - 40+ calls (mobile app dependency)

### Phase 2: Infrastructure Services (Week 2)
4. **CRM Service** - 100+ calls (refactor generic patterns)
5. **Payment Service** - 18 calls (financial operations)
6. **Tenant/Hotel Management** - 44+ calls (platform core)

### Phase 3: Remaining Services (Week 3)
7. **Platform Services** - 12+ calls
8. **Inventory Service** - 12 calls
9. **Room Move Service** - 9 calls
10. **Financial/Billing** - 20+ calls
11. **Auth Service** - 8+ calls
12. **Timeline Service** - 3 calls

### Implementation Checklist per Service

- [ ] Add NatsResponse<T> interface if missing
- [ ] Convert all `send()` calls to `send<OutputType, InputType>()`
- [ ] Verify input types match handler @Payload parameters
- [ ] Verify output types match handler return types  
- [ ] Remove unnecessary Promise return type declarations
- [ ] Test build compilation
- [ ] Update contract documentation
- [ ] Cross-verify with source service handlers

### Success Metrics

- **Target**: 100% of ~280 NATS calls standardized
- **Current**: 16% standardized (~45 calls)
- **Remaining**: 84% to complete (~235 calls)
- **Timeline**: 3-week sprint to achieve 100% compliance

---

**Generated**: 2025-08-25  
**Last Updated**: 2025-08-25  
**Status**: Phase 1 - Comprehensive Audit Complete  
**Current Progress**: 16% standardized (45/280 calls)  
**Next Phase**: Begin high-impact service standardization