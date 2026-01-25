# ENDPOINT #2: GET /bookings - Find bookings with filters

**Status:** 🔍 AUDITING IN PROGRESS
**Date:** 2026-01-25
**Priority:** 🟡 MEDIUM (Query endpoint, but heavily used)

---

## 📍 ENDPOINT INFORMATION

**HTTP Method:** GET
**Path:** `/bookings`
**Controller:** `booking.controller.ts:177-229`
**Service Method:** `bookingService.findBookings()`
**NATS Pattern:** `booking.find_all`
**Handler:** `booking-service`

---

## 🔍 5-LAYER DEEP VERIFICATION

### **LAYER 1: DATABASE ENTITY** ✅

**Location:** `/booking-service/src/common/entities/booking.entity.ts`

**Total Fields:** 47 fields (already verified in ENDPOINT #1)

**Queryable Fields (for filtering):**
```typescript
// Identifiers & References:
id, bookingCode, tenantId, hotelId, guestId

// Room Assignment:
roomTypeId, roomId, roomNumber, assignmentStatus

// Booking Info:
status, source, bookingType

// Time Fields:
checkInDate, checkOutDate, startTime, endTime
createdAt, updatedAt

// Payment:
totalAmount, paidAmount, paymentStatus, additionalCharges

// Guest Data:
adultCount, childCount, guestCount

// Metadata:
createdBy, updatedBy, specialRequests, notes

// OTA:
otaBookingId, otaBookingReference

// Corporate:
corporateId, groupId
```

---

### **LAYER 2: CONTRACT DEFINITION** ⚠️

**Location:** `/contracts/src/booking/nats/find-bookings.nats.ts`

#### **FindBookingsNatsRequest (Input)**

**Query Parameters (18):**
```typescript
export interface FindBookingsNatsRequest {
  // Required filters:
  tenantId: string;                 // ✅ Match entity
  hotelId: string;                  // ✅ Match entity

  // Status filters:
  status?: string;                  // ✅ Match entity
  source?: string;                  // ✅ Match entity
  paymentStatus?: string;           // ✅ Match entity

  // Guest filters:
  guestId?: string;                 // ✅ Match entity
  customerId?: string;              // ⚠️ Mapped to guestId
  guestName?: string;               // ⚠️ Search field (not in entity)
  bookingReference?: string;        // ⚠️ Maps to bookingCode

  // Date range filters:
  checkInDateStart?: string;        // ✅ Range query on checkInDate
  checkInDateEnd?: string;          // ✅ Range query on checkInDate
  checkOutDateStart?: string;       // ✅ Range query on checkOutDate
  checkOutDateEnd?: string;         // ✅ Range query on checkOutDate

  // Room filter:
  roomTypeId?: string;              // ✅ Match entity

  // Pagination:
  page?: number;                    // ✅ Standard pagination
  limit?: number;                   // ✅ Standard pagination

  // Sorting:
  sortBy?: string;                  // ✅ Sort field
  sortOrder?: 'ASC' | 'DESC';       // ✅ Sort direction
}
```

**Missing filter parameters:**
- ❌ `assignmentStatus` - CRITICAL for filtering assigned/unassigned bookings
- ❌ `bookingType` - OVERNIGHT vs HOURLY
- ❌ `roomId` - Filter by assigned room
- ❌ `adultCount`, `childCount` - Filter by guest counts
- ❌ `corporateId`, `groupId` - Corporate/group bookings

---

#### **BookingSummary (Response Item)**

**Current Structure (20 fields):**
```typescript
export interface BookingSummary {
  // Identifiers:
  id: string;                       // ✅ Match entity
  bookingCode: string;              // ✅ Match entity

  // Status:
  status: string;                   // ✅ Match entity
  source: string;                   // ✅ Match entity
  paymentStatus: string;            // ✅ Match entity

  // Dates:
  checkInDate: string;              // ✅ Match entity
  checkOutDate: string;             // ✅ Match entity

  // Amounts:
  totalAmount: number;              // ✅ Match entity
  paidAmount: number;               // ✅ Match entity

  // Guest:
  guestName: string;                // ⚠️ Derived from Guest relation
  guestEmail?: string;              // ⚠️ Derived from Guest relation
  guestPhone?: string;              // ⚠️ Derived from Guest relation

  // Counts:
  roomCount: number;                // ⚠️ Derived (always 1 for single booking)
  adultCount: number;               // ✅ Match entity
  childCount: number;               // ✅ Match entity

  // Metadata:
  createdAt: string;                // ✅ Match entity
  createdBy?: string;               // ✅ Match entity

  // Rooms:
  rooms?: Array<{                   // ⚠️ Nested room info
    id: string;
    roomNumber: string;
    roomTypeName: string;
  }>;
}
```

**Missing critical fields (13):**
```typescript
// ❌ Missing identifiers:
tenantId: string;                   // Multi-tenant isolation
hotelId: string;                    // Property reference
guestId: string;                    // Guest reference

// ❌ Missing room info:
roomTypeId: string;                 // Room type reference
roomId: string | null;              // Assigned room
roomNumber: string | null;          // Room number (top-level)
assignmentStatus: string;           // 🔴 CRITICAL - ASSIGNED, PENDING, UNASSIGNED

// ❌ Missing booking info:
bookingType: string;                // OVERNIGHT vs HOURLY
startTime?: string;                 // Hourly booking start time
endTime?: string;                   // Hourly booking end time

// ❌ Missing metadata:
updatedAt: string;                  // Last update timestamp
updatedBy?: string;                 // Who updated
specialRequests?: string;           // Guest special requests
```

---

### **LAYER 3: API GATEWAY QUERY DTO** ⚠️

**Location:** `/api-gateway/src/booking/dto/booking-query.dto.ts`

**FindBookingsQueryDto (14 fields):**
```typescript
export class FindBookingsQueryDto {
  tenantId?: string;                // ✅ Match contract
  hotelId?: string;                 // ✅ Match contract
  status?: string;                  // ✅ Match contract
  page?: number;                    // ✅ Match contract
  limit?: number;                   // ✅ Match contract
  customerId?: string;              // ✅ Match contract
  guestId?: string;                 // ✅ Match contract
  guestName?: string;               // ✅ Match contract
  bookingReference?: string;        // ✅ Match contract
  checkInDate?: string;             // ⚠️ Single date, not range
  sortBy?: string;                  // ✅ Match contract
  sortOrder?: string;               // ✅ Match contract
}
```

**Missing from DTO but in Controller @ApiQuery:**
```typescript
// Controller has these in @ApiQuery but DTO doesn't:
source?: string;                    // ❌ Missing in DTO
paymentStatus?: string;             // ❌ Missing in DTO
checkInDateStart?: string;          // ❌ Missing in DTO
checkInDateEnd?: string;            // ❌ Missing in DTO
checkOutDateStart?: string;         // ❌ Missing in DTO
checkOutDateEnd?: string;           // ❌ Missing in DTO
```

**Missing from DTO (should be added):**
```typescript
assignmentStatus?: string;          // ❌ Critical filter
bookingType?: string;               // ❌ OVERNIGHT vs HOURLY
roomId?: string;                    // ❌ Filter by room
roomTypeId?: string;                // ❌ Filter by room type
```

---

## 🔴 CRITICAL FINDINGS

### **Issue #1: Query DTO Missing 6+ Filter Parameters**

**Controller declares but DTO doesn't have:**
- ❌ `source` - Booking source filter (WEB, OTA, PHONE)
- ❌ `paymentStatus` - Payment status filter
- ❌ `checkInDateStart` - Check-in range start
- ❌ `checkInDateEnd` - Check-in range end
- ❌ `checkOutDateStart` - Check-out range start
- ❌ `checkOutDateEnd` - Check-out range end

**Impact:** 🔴 **HIGH** - Swagger shows these as query params but DTO validation will reject them!

---

### **Issue #2: Missing Critical Filters**

**Not in controller, DTO, or contract:**
- ❌ `assignmentStatus` - CRITICAL for filtering unassigned bookings
- ❌ `bookingType` - Filter OVERNIGHT vs HOURLY bookings
- ❌ `roomId` - Filter by specific room
- ❌ Already in contract: `roomTypeId` - but missing from controller/DTO

**Impact:** 🔴 **HIGH** - Cannot filter unassigned bookings in UI!

---

### **Issue #3: BookingSummary Missing 13 Fields**

**Response incomplete:**
```
Missing identifiers: tenantId, hotelId, guestId
Missing room info: roomTypeId, roomId, roomNumber, assignmentStatus
Missing booking info: bookingType, startTime, endTime
Missing metadata: updatedAt, updatedBy, specialRequests
```

**Impact:** 🟡 **MEDIUM** - UI may need additional API calls to get full data

---

### **Issue #4: Controller vs DTO Mismatch**

**Controller @ApiQuery has 18 params**
**FindBookingsQueryDto has 12 params**

**Mismatch:** 6 params undocumented in DTO

**Impact:** 🔴 **HIGH** - Swagger accurate but validation broken!

---

## 📊 AUDIT SUMMARY

| Layer | Status | Issues Found |
|-------|--------|--------------|
| **Entity** | ✅ Complete | 47 fields verified |
| **Contract Request** | ⚠️ Partial | Missing 4 critical filters |
| **Contract Response** | ❌ Incomplete | Missing 13 entity fields |
| **Controller @ApiQuery** | ⚠️ Partial | 6 params not in DTO |
| **Query DTO** | ❌ Incomplete | Missing 6 documented params |

---

## 🛠️ PHƯƠNG ÁN FIX

### **Option A: MINIMAL FIX (Recommended)**

**Add missing fields to FindBookingsQueryDto only**

```typescript
export class FindBookingsQueryDto {
  // Existing fields...
  tenantId?: string;
  hotelId?: string;
  status?: string;
  // ... (keep all existing)

  // ADD THESE 10 FIELDS:
  @ApiPropertyOptional({ description: 'Booking source filter' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ description: 'Payment status filter' })
  @IsOptional()
  @IsEnum(['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'])
  paymentStatus?: string;

  @ApiPropertyOptional({ description: 'Check-in date range start' })
  @IsOptional()
  @IsDateString()
  checkInDateStart?: string;

  @ApiPropertyOptional({ description: 'Check-in date range end' })
  @IsOptional()
  @IsDateString()
  checkInDateEnd?: string;

  @ApiPropertyOptional({ description: 'Check-out date range start' })
  @IsOptional()
  @IsDateString()
  checkOutDateStart?: string;

  @ApiPropertyOptional({ description: 'Check-out date range end' })
  @IsOptional()
  @IsDateString()
  checkOutDateEnd?: string;

  @ApiPropertyOptional({ description: 'Room assignment status filter' })
  @IsOptional()
  @IsEnum(['ASSIGNED', 'PENDING', 'UNASSIGNED'])
  assignmentStatus?: string;

  @ApiPropertyOptional({ description: 'Booking type filter' })
  @IsOptional()
  @IsEnum(['OVERNIGHT', 'HOURLY'])
  bookingType?: string;

  @ApiPropertyOptional({ description: 'Filter by room ID' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiPropertyOptional({ description: 'Filter by room type ID' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;
}
```

**Impact:** Low - Fixes controller/DTO mismatch, adds critical filters

---

### **Option B: COMPREHENSIVE FIX**

**Option A + Update Contract Request + Update BookingSummary**

**1. Update FindBookingsNatsRequest:**
```typescript
export interface FindBookingsNatsRequest {
  // Existing fields... +

  // ADD THESE:
  assignmentStatus?: string;        // ⬅️ CRITICAL filter
  bookingType?: string;             // ⬅️ OVERNIGHT/HOURLY filter
  roomId?: string;                  // ⬅️ Room filter
}
```

**2. Update BookingSummary:**
```typescript
export interface BookingSummary {
  // Existing fields... +

  // ADD THESE 13 FIELDS:
  tenantId: string;
  hotelId: string;
  guestId: string;
  roomTypeId: string;
  roomId: string | null;
  roomNumber: string | null;
  assignmentStatus: string;         // 🔴 CRITICAL
  bookingType: string;
  startTime?: string;
  endTime?: string;
  updatedAt: string;
  updatedBy?: string;
  specialRequests?: string;
}
```

**Impact:** Medium - Complete entity coverage in response

---

### **Option C: FULL FIX (Complete entity in summary)**

**Option B + Return all 47 entity fields in BookingSummary**

**Impact:** High - Breaking change, too much data for list endpoint

---

## 💡 RECOMMENDATION

**Recommended:** **Option B (Comprehensive Fix)**

**Reasoning:**
1. ✅ Fixes controller/DTO mismatch (critical bug)
2. ✅ Adds missing critical filters (assignmentStatus!)
3. ✅ Completes response data (13 missing fields)
4. ✅ Backward compatible (all new fields optional)
5. ✅ Enables proper UI filtering and display
6. ✅ No breaking changes

**Option A** fixes immediate validation bug but leaves response incomplete.
**Option C** is overkill for a list endpoint.

---

## ❓ QUESTIONS FOR USER

1. **Query DTO fix:** Should we add all 10 missing filter fields? (CRITICAL for validation)
2. **Response completeness:** Should we add 13 missing fields to BookingSummary?
3. **Priority filters:** Is `assignmentStatus` filter critical for your UI?
4. **Room filters:** Do you need to filter by `roomId` and `roomTypeId`?

---

## ⏭️ NEXT ENDPOINT PREVIEW

**ENDPOINT #3:** GET /bookings/stats/summary - Get booking statistics summary

**Location:** `booking.controller.ts:231-268`
**NATS Pattern:** TBD
**Expected Issues:**
- Statistics calculation fields may not match entity
- Date range handling needs verification
- Aggregation fields may be incomplete

**Priority:** 🟢 LOW (Statistics endpoint, less critical)

---

## 🎯 ACTION REQUIRED

**Please choose:**

1. ✅ **Approve Option B** (comprehensive fix - 10 DTO fields + 13 response fields + 3 contract filters)?
2. ⚠️ **Choose Option A** (minimal fix - 10 DTO fields only)?
3. 🔍 **Need clarification** on which filters/fields are most important?

**Tôi sẽ pause ở đây và chờ bạn quyết định!** ⏸️
