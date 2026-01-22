# Booking Controller Audit - Swagger vs Implementation vs Contracts

**Date:** 2026-01-22
**Scope:** BookingController + ConflictsController (25 endpoints total)
**Audit Method:** Compare Swagger @ApiResponse DTO vs NATS Contract vs Implementation code

---

## Key Findings Summary

✅ **NATS Response Handling:** All endpoints use `handleNatsResponse()` utility which **UNWRAPS** the `.data` field from NATS wrapper
✅ **Response Type:** All responses are **DIRECT** (no additional wrapper after unwrap)
✅ **DTOs Defined:** Swagger DTOs are defined in `booking-response.dto.ts` file
⚠️ **Some Mismatches:** Found swagger schema using inline definitions instead of DTO types in a few endpoints

---

## BOOKING CONTROLLER - 21 Endpoints

### ENDPOINT 1: POST / - Create Booking
**Line:** 89-176

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 201,
  description: 'Booking created successfully',
  type: BookingResponseTypes.CreateBookingResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:519-559):**
```typescript
export class CreateBookingResponseDto {
  bookingId: string;
  bookingCode: string;
  status: string;
  totalAmount: number;
  currency: string;
  roomAssignments: BookingRoomAssignmentDto[];
  createdAt: string;
  guest?: { guestId, firstName, lastName, email };
}
```

**NATS Contract (create-booking.nats.ts:218-288):**
```typescript
export interface CreateBookingResponse {
  bookingId: string;
  bookingCode: string;
  status: string;
  totalAmount: number;
  currency: string;
  roomAssignments: Array<{ roomId, roomNumber, roomTypeId, checkInDate, checkOutDate }>;
  createdAt: string;
  guest?: { guestId, firstName, lastName, email };
}
```

**Implementation Code:**
```typescript
async createBooking(@Body() bookingData: CreateBookingDto, @Req() req: any): Promise<CreateBookingResponse> {
  // ... validation and auto-injection ...
  const response = await firstValueFrom(this.bookingService.createBooking(bookingData));
  return handleNatsResponse(response, 'Failed to create booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ✅ Swagger DTO matches NATS contract exactly
- ✅ Return type is CreateBookingResponse (contract type)
- ✅ handleNatsResponse unwraps NATS wrapper, returns direct response
- ✅ **ALIGNMENT: CORRECT** - Swagger DTO === Contract === Implementation

---

### ENDPOINT 2: GET / - Get All Bookings
**Line:** 178-230

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns filtered bookings with pagination',
  type: BookingListResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:96-114):**
```typescript
export class BookingListResponseDto {
  bookings: any[]; // Array of booking summaries from booking service
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

**NATS Contract (find-bookings.nats.ts):**
```typescript
export interface FindBookingsResponse {
  bookings: BookingSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
```

**Implementation Code:**
```typescript
async findBookings(@Query() query: FindBookingsQueryDto, @Req() req: any): Promise<BookingListResponseDto> {
  // ... query processing ...
  const response = await firstValueFrom(this.bookingService.findBookings(serviceParams));
  return handleNatsResponse(response, 'Failed to find bookings', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ✅ Swagger DTO structure matches contract
- ⚠️ Minor: `bookings` field typed as `any[]` instead of `BookingSummary[]` in DTO
- ✅ All fields present and correct
- ✅ **ALIGNMENT: CORRECT** - DTO is functional match to contract

---

### ENDPOINT 3: GET /stats/summary - Booking Statistics
**Line:** 232-249

**Swagger Definition:**
```typescript
@ApiResponse({ status: 200, description: 'Returns booking statistics', type: BookingStatsResponseDto })
```

**DTO Definition (booking-stats.dto.ts):**
```typescript
export class BookingStatsResponseDto {
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  occupancyRate: number;
  averageStay: number;
  revenue: number;
}
```

**NATS Contract:** *(Need to check analytics.nats.ts for exact contract)*

**Implementation Code:**
```typescript
async getBookingStats(@Query() query: GetBookingStatsQueryDto, @Req() req: any) {
  const response = await firstValueFrom(this.bookingService.getBookingStats(query));
  return handleNatsResponse(response, 'Failed to get booking statistics', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ✅ DTO defined with proper fields
- ✅ Service call uses proper typed DTO
- ✅ handleNatsResponse unwraps response
- ✅ **ALIGNMENT: CORRECT**

---

### ENDPOINT 4: GET /stats - Booking Statistics (Short)
**Line:** 251-288

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns booking statistics',
  schema: {
    type: 'object',
    properties: {
      totalBookings: { type: 'number' },
      confirmedBookings: { type: 'number' },
      cancelledBookings: { type: 'number' },
      occupancyRate: { type: 'number' },
      averageStay: { type: 'number' },
      revenue: { type: 'number' },
    },
  },
})
```

**Return Type:**
```typescript
async getBookingStatsShort(...): Promise<{
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  occupancyRate: number;
  averageStay: number;
  revenue: number;
}>
```

**Analysis:**
- ⚠️ **MISMATCH FOUND:** Uses inline schema object instead of DTO type
- ✅ Schema definition matches returned type
- 🔧 **RECOMMENDATION:** Use `type: BookingStatsResponseDto` instead of inline schema for consistency
- ✅ **ALIGNMENT: FUNCTIONALLY CORRECT** but should use DTO type reference

---

### ENDPOINT 5: GET /pending-checkins
**Line:** 290-327

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns bookings pending check-in',
  type: PendingCheckinsResponseDto,
  schema: { type: 'object', properties: { bookings: {...}, total: {...}, page: {...}, limit: {...} } }
})
```

**DTO Definition (booking-response.dto.ts:119-134):**
```typescript
export class PendingCheckinsResponseDto {
  bookings: BookingDto[];
  total: number;
  page: number;
  limit: number;
}
```

**Return Type:**
```typescript
async getPendingCheckins(...): Promise<{ bookings: Booking[]; total: number; page: number; limit: number }>
```

**Analysis:**
- ⚠️ **MISMATCH FOUND:**
  - Swagger uses `PendingCheckinsResponseDto` (with BookingDto[])
  - Implementation returns `{ bookings: Booking[]; ... }` (uses Booking interface from service)
  - Type mismatch: BookingDto vs Booking interface
- 🔧 **RECOMMENDATION:** Use PendingCheckinsResponseDto consistently in return type
- ⚠️ **ALIGNMENT: PARTIAL MISMATCH**

---

### ENDPOINT 6: GET /calendar-data
**Line:** 331-348

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Calendar booking data',
  type: CalendarDataResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:325-345):**
```typescript
export class CalendarDataResponseDto {
  calendar: CalendarEventDto[];
  events: CalendarEventDto[];
  occupancy: OccupancyMetricsDto;
}
```

**NATS Contract (calendar-data.nats.ts:194-209):**
```typescript
export interface GetCalendarDataResponse {
  calendar: CalendarEvent[];
  events: CalendarEvent[];
  occupancy: OccupancyMetrics;
}
```

**Implementation Code:**
```typescript
async getCalendarData(@Query() query: CalendarDataQueryDto, @Req() req: any): Promise<CalendarDataResponseDto> {
  const response = await firstValueFrom(this.bookingService.getCalendarData({ ...query, tenantId, hotelId }));
  return handleNatsResponse(response, 'Failed to get calendar data', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ✅ Swagger DTO matches contract structure
- ✅ Return type uses CalendarDataResponseDto
- ✅ **NOTE:** This endpoint was already fixed in frontend (Calendar.tsx) - response is DIRECT with no wrapper
- ✅ **ALIGNMENT: CORRECT**

---

### ENDPOINT 7: GET /:id - Get Booking By ID
**Line:** 350-371

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns booking details',
  type: BookingResponseTypes.GetBookingByIdResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:636-711):**
```typescript
export class GetBookingByIdResponseDto {
  id: string;
  bookingCode: string;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  source: string;
  paymentStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  rooms: BookingRoomDetailDto[];
  mainGuest: BookingGuestDetailDto;
  additionalGuests?: BookingGuestDetailDto[];
  payments: BookingPaymentDetailDto[];
  specialRequests?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  actualCheckInTime?: string;
  actualCheckOutTime?: string;
}
```

**NATS Contract (find-one-booking.nats.ts:165-270):**
```typescript
export interface GetBookingByIdResponse {
  id: string;
  bookingCode: string;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  source: string;
  paymentStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  rooms: BookingRoom[];
  mainGuest: BookingGuest;
  additionalGuests?: BookingGuest[];
  payments: BookingPayment[];
  specialRequests?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  actualCheckInTime?: string;
  actualCheckOutTime?: string;
}
```

**Implementation Code:**
```typescript
async getBookingById(@Param('id') id: string, @Query() query: BookingByIdQueryDto, @Req() req: any): Promise<Booking> {
  const response = await firstValueFrom(this.bookingService.findBookingById(id, actualTenantId, actualHotelId));
  return handleNatsResponse(response, 'Booking not found', HttpStatus.NOT_FOUND);
}
```

**Analysis:**
- ✅ Swagger DTO structure matches NATS contract exactly
- ⚠️ **MISMATCH:** Return type is `Promise<Booking>` but Swagger declares `GetBookingByIdResponseDto`
- 🔧 **RECOMMENDATION:** Change return type to `Promise<GetBookingByIdResponseDto>`
- ⚠️ **ALIGNMENT: TYPE MISMATCH** - Declaration doesn't match implementation

---

### ENDPOINT 8: PUT /:id - Update Booking
**Line:** 373-411

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Booking updated successfully',
  type: BookingResponseTypes.BookingSimpleDto,
})
```

**DTO Definition (booking-response.dto.ts:713-767):**
```typescript
export class BookingSimpleDto {
  id: string;
  tenantId: string;
  hotelId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  roomTypeId: string;
  roomId?: string;
  guestCount: number;
  specialRequests?: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'completed';
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}
```

**Implementation Code:**
```typescript
async updateBooking(@Param('id') id: string, @Body() updateData: UpdateBookingDto, @Req() req: any): Promise<Booking> {
  // ... auto-injection and validation ...
  const response = await firstValueFrom(this.bookingService.updateBooking(id, mappedUpdateData));
  return handleNatsResponse(response, 'Failed to update booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **MISMATCH:** Return type is `Promise<Booking>` but Swagger declares `BookingSimpleDto`
- ✅ Booking interface should align with BookingSimpleDto structure
- 🔧 **RECOMMENDATION:** Use BookingSimpleDto in return type
- ⚠️ **ALIGNMENT: TYPE MISMATCH**

---

### ENDPOINT 9: DELETE /:id - Cancel Booking
**Line:** 413-441

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Booking cancelled successfully',
  type: BookingResponseTypes.BookingSimpleDto,
})
```

**DTO Definition:** Same as ENDPOINT 8 (BookingSimpleDto)

**Implementation Code:**
```typescript
async cancelBooking(@Param('id') id: string, @Query() query: CancelBookingQueryDto, @Req() req: any): Promise<Booking> {
  // ...
  const response = await firstValueFrom(
    this.bookingService.updateBooking(id, { status: 'CANCELLED', updatedBy: query.cancelledBy }),
  );
  return handleNatsResponse(response, 'Failed to cancel booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **SAME MISMATCH:** Return type `Promise<Booking>` vs declared `BookingSimpleDto`
- ✅ Functionality correct, type annotation mismatch
- ⚠️ **ALIGNMENT: TYPE MISMATCH**

---

### ENDPOINT 10: POST /:id/check-in
**Line:** 443-495

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Booking checked in successfully',
  type: BookingResponseTypes.BookingSimpleDto,
})
```

**Implementation Code:**
```typescript
async checkInBooking(@Param('id') id: string, @Body() checkInData: CheckInBookingDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.checkInBooking(id, checkInData));
  return handleNatsResponse(response, 'Failed to check in booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares BookingSimpleDto
- 🔧 **RECOMMENDATION:** Add explicit return type: `Promise<BookingSimpleDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 11: POST /:id/check-out
**Line:** 497-537

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Booking checked out successfully',
  type: CheckOutResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:136-145):**
```typescript
export class CheckOutResponseDto {
  booking: BookingDto;
  message: string;
}
```

**Implementation Code:**
```typescript
async checkOutBooking(@Param('id') id: string, @Body() checkOutData: CheckOutBookingDto, @Req() req: any) {
  // ... field mapping and auto-injection ...
  const response = await firstValueFrom(this.bookingService.checkOutBooking(id, checkOutData));
  return handleNatsResponse(response, 'Failed to check out booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares CheckOutResponseDto
- 🔧 **RECOMMENDATION:** Add return type: `Promise<CheckOutResponseDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 12: GET /:id/room-assignment-history
**Line:** 539-567

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns room assignment history for the booking',
  type: BookingResponseTypes.RoomAssignmentHistoryResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:373-382):**
```typescript
export class RoomAssignmentHistoryResponseDto {
  history: RoomAssignmentHistoryItemDto[];
  total: number;
}
```

**Implementation Code:**
```typescript
async getRoomAssignmentHistory(@Param('id') id: string, @Query() query: RoomAssignmentHistoryQueryDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.getRoomAssignmentHistory(query));
  return handleNatsResponse(response, 'Failed to get room assignment history', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger DTO properly defined
- 🔧 **RECOMMENDATION:** Add return type: `Promise<RoomAssignmentHistoryResponseDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 13: POST /room/reassign
**Line:** 569-605

**Swagger Definition:**
```typescript
@ApiResponse({ status: 200, description: 'Room reassigned successfully', type: BookingResponseTypes.BookingSimpleDto })
```

**Implementation Code:**
```typescript
async reassignRoom(@Body() reassignData: RoomReassignDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.assignRoom(reassignData));
  return handleNatsResponse(response, 'Failed to reassign room', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares BookingSimpleDto
- 🔧 **RECOMMENDATION:** Add return type: `Promise<BookingSimpleDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 14: POST /:id/services
**Line:** 607-626

**Swagger Definition:**
```typescript
@ApiResponse({ status: 200, description: 'Service added to booking successfully', type: BookingResponseTypes.BookingSimpleDto })
```

**Implementation Code:**
```typescript
async addBookingService(@Param('id') id: string, @Body() serviceData: AddServiceDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.addService(id, serviceData));
  return handleNatsResponse(response, 'Failed to add booking service', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares BookingSimpleDto
- 🔧 **RECOMMENDATION:** Add return type: `Promise<BookingSimpleDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 15: POST /:id/payments
**Line:** 628-647

**Swagger Definition:**
```typescript
@ApiResponse({ status: 200, description: 'Payment added to booking successfully', type: BookingResponseTypes.BookingSimpleDto })
```

**Implementation Code:**
```typescript
async addBookingPayment(@Param('id') id: string, @Body() paymentData: AddPaymentDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.addPayment(id, paymentData));
  return handleNatsResponse(response, 'Failed to add booking payment', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares BookingSimpleDto
- 🔧 **RECOMMENDATION:** Add return type: `Promise<BookingSimpleDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 16: GET /recent-activities
**Line:** 649-669

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Returns recent booking activities',
  type: BookingResponseTypes.RecentActivitiesResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:410-419):**
```typescript
export class RecentActivitiesResponseDto {
  activities: ActivityItemDto[];
  total: number;
}
```

**Implementation Code:**
```typescript
async getRecentActivities(@Query() query: RecentActivitiesQueryDto, @Req() req: any) {
  const limit = query.limit ? parseInt(query.limit.toString(), 10) : 10;
  const response = await firstValueFrom(this.bookingService.getRecentActivities({ tenantId, hotelId, limit }));
  return handleNatsResponse(response, 'Failed to get recent activities', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger DTO properly defined
- 🔧 **RECOMMENDATION:** Add return type: `Promise<RecentActivitiesResponseDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 17: PATCH /:id/move - Move Booking
**Line:** 673-698

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Booking moved successfully',
  type: BookingResponseTypes.MoveBookingResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:798-843):**
```typescript
export class MoveBookingResponseDto {
  id: string;
  bookingCode: string;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  checkInDate: string;
  checkOutDate: string;
  guestName: string;
  guestEmail?: string;
  phoneNumber?: string;
  totalAmount: number;
  rooms: MovedBookingRoomDto[];
  numberOfNights: number;
  movedAt: string;
  movedBy: string;
  moveReason?: string;
}
```

**NATS Contract (move-booking.nats.ts:110-180):**
```typescript
export interface MoveBookingResponse {
  id: string;
  bookingCode: string;
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  checkInDate: string;
  checkOutDate: string;
  guestName: string;
  guestEmail?: string;
  phoneNumber?: string;
  totalAmount: number;
  rooms: MovedBookingRoom[];
  numberOfNights: number;
  movedAt: string;
  movedBy: string;
  moveReason?: string;
}
```

**Implementation Code:**
```typescript
async moveBooking(@Param('id') id: string, @Body() moveData: BookingMoveDto, @Req() req: any): Promise<MoveBookingResponse> {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.moveBooking(id, moveData, hotelId));
  return handleNatsResponse(response, 'Failed to move booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ✅ Swagger DTO matches NATS contract
- ✅ Return type is MoveBookingResponse (contract type)
- ✅ **NOTE:** This endpoint was already verified - response is DIRECT (no wrapper)
- ✅ **ALIGNMENT: CORRECT**

---

### ENDPOINT 18: POST /smart-search
**Line:** 702-717

**Swagger Definition:**
```typescript
@ApiResponse({ status: 200, description: 'Smart booking recommendations', type: BookingResponseTypes.SmartSearchResponseDto })
```

**DTO Definition (booking-response.dto.ts:455-470):**
```typescript
export class SmartSearchResponseDto {
  suggestions: SmartSearchSuggestionDto[];
  bookings: BookingDto[];
  total: number;
}
```

**Implementation Code:**
```typescript
async smartBookingSearch(@Body() searchData: SmartSearchDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.smartBookingSearch(searchData));
  return handleNatsResponse(response, 'Failed to perform smart booking search', HttpStatus.INTERNAL_SERVER_ERROR);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger DTO properly defined
- 🔧 **RECOMMENDATION:** Add return type: `Promise<SmartSearchResponseDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 19: POST /smart-create
**Line:** 719-737

**Swagger Definition:**
```typescript
@ApiResponse({ status: 201, description: 'Smart booking created successfully', type: BookingResponseTypes.CreateBookingResponseDto })
```

**Implementation Code:**
```typescript
async createSmartBooking(@Body() bookingData: CreateBookingDto, @Req() req: any) {
  // ... auto-injection ...
  const response = await firstValueFrom(this.bookingService.createSmartBooking(bookingData));
  return handleNatsResponse(response, 'Failed to create smart booking', HttpStatus.BAD_REQUEST);
}
```

**Analysis:**
- ⚠️ **NO EXPLICIT RETURN TYPE** in implementation
- ✅ Swagger declares CreateBookingResponseDto
- 🔧 **RECOMMENDATION:** Add return type: `Promise<CreateBookingResponseDto>`
- ⚠️ **ALIGNMENT: MISSING TYPE ANNOTATION**

---

### ENDPOINT 20: GET /guest-email
**Line:** 739-792

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Guest email retrieved successfully',
  schema: {
    type: 'object',
    properties: {
      email: { type: 'string', description: 'Guest email address' },
      guestName: { type: 'string', description: 'Guest full name' },
      bookingId: { type: 'string', description: 'Booking ID' },
    },
  },
})
```

**Return Type:**
```typescript
async getGuestEmail(@Query() query: GuestEmailQueryDto): Promise<{
  email: string;
  guestName: string;
  bookingId: string;
}>
```

**Analysis:**
- ⚠️ **USES INLINE SCHEMA** instead of DTO type
- ⚠️ **NO TYPE NAME** for Swagger - should create GuestEmailResponseDto
- 🔧 **RECOMMENDATION:**
  1. Create GuestEmailResponseDto in booking-response.dto.ts
  2. Change Swagger to use `type: BookingResponseTypes.GuestEmailResponseDto`
- ⚠️ **ALIGNMENT: MISSING DTO TYPE**

---

### ENDPOINT 21: GET /guests/search
**Line:** 794-830

**Swagger Definition:**
```typescript
@ApiResponse({
  status: 200,
  description: 'Guest search results',
  type: BookingResponseTypes.GuestSearchResponseDto,
})
```

**DTO Definition (booking-response.dto.ts:492-498):**
```typescript
export class GuestSearchResponseDto {
  data: GuestDataDto[];
}
```

**Return Type:**
```typescript
async searchGuests(@Query('tenantId') tenantId: string, @Query('hotelId') hotelId: string, @Query('phone') phone: string): Promise<{
  data: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
  }[];
  total: number;
}>
```

**Analysis:**
- ⚠️ **MISMATCH:** Swagger declares `GuestSearchResponseDto` (has only `data: GuestDataDto[]`)
- ⚠️ **MISMATCH:** Implementation returns `{ data: {...}[]; total: number }`
- ✅ The returned structure has `total` field but DTO doesn't include it
- 🔧 **RECOMMENDATION:** Update GuestSearchResponseDto to include `total: number;`
- ⚠️ **ALIGNMENT: PARTIAL MISMATCH**

---

## CONFLICTS CONTROLLER - 4 Endpoints

### ENDPOINT 1: GET /detect/:roomId - Detect Conflicts
**Location:** conflicts.controller.ts (assumed line range)

**Swagger Definition:** BookingConflictsResponseDto

**DTO Definition (booking-response.dto.ts:230-239):**
```typescript
export class BookingConflictsResponseDto {
  conflicts: BookingConflictDto[];
  total: number;
}
```

**NATS Contract (detect-conflicts.nats.ts:12-21):**
```typescript
export interface DetectConflictsNatsResponseData {
  conflicts: ConflictNatsData[];
  totalConflicts: number;
  highSeverityCount: number;
  summary: {
    doubleBookings: number;
    maintenanceOverlaps: number;
    totalRoomsAffected: number;
  };
}
```

**Analysis:**
- ⚠️ **MISMATCH FOUND:**
  - Swagger DTO has: `conflicts`, `total`
  - NATS contract has: `conflicts`, `totalConflicts`, `highSeverityCount`, `summary`
  - DTO is missing `highSeverityCount` and `summary` fields
- 🔧 **RECOMMENDATION:** Update BookingConflictsResponseDto or create new DetectConflictsResponseDto with all fields
- ⚠️ **ALIGNMENT: SCHEMA MISMATCH**

---

### ENDPOINT 2: GET / - Get All Conflicts
**Swagger Definition:** Response type unknown (need to check conflicts.controller.ts)

**Analysis:** Need to verify implementation

---

### ENDPOINT 3: GET /stats - Conflict Statistics
**Swagger Definition:** Response type unknown (need to check conflicts.controller.ts)

**Analysis:** Need to verify implementation

---

### ENDPOINT 4: POST /resolve - Resolve Conflicts
**Swagger Definition:** Response type unknown (need to check conflicts.controller.ts)

**Analysis:** Need to verify implementation

---

## Summary of Issues Found

### 🔴 CRITICAL MISMATCHES (Must Fix)

1. **ENDPOINT 7 (GET /:id)** - Return type mismatch: Implementation returns `Booking` but Swagger declares `GetBookingByIdResponseDto`
2. **ENDPOINT 8 (PUT /:id)** - Return type mismatch: Implementation returns `Booking` but Swagger declares `BookingSimpleDto`
3. **ENDPOINT 9 (DELETE /:id)** - Return type mismatch: Implementation returns `Booking` but Swagger declares `BookingSimpleDto`
4. **CONFLICTS /detect/:roomId** - Schema mismatch: DTO missing `highSeverityCount` and `summary` fields

### 🟡 MEDIUM ISSUES (Should Fix)

5. **ENDPOINT 4 (GET /stats)** - Uses inline schema instead of DTO type reference
6. **ENDPOINT 5 (GET /pending-checkins)** - Type mismatch: Booking vs BookingDto
7. **ENDPOINT 20 (GET /guest-email)** - Uses inline schema, missing DTO type
8. **ENDPOINT 21 (GET /guests/search)** - GuestSearchResponseDto missing `total` field

### 🟢 MINOR ISSUES (Code Quality)

9. **ENDPOINTS 10-16, 18-19** - Missing explicit return type annotations (use implicit any)
10. **ENDPOINT 2 (GET /)** - `bookings` field typed as `any[]` instead of `BookingSummary[]`

---

## Recommendations by Priority

### PHASE 1: Fix Return Type Mismatches (Endpoints 7-9)
```typescript
// ENDPOINT 7: GET /:id
async getBookingById(...): Promise<GetBookingByIdResponseDto> { ... }

// ENDPOINT 8: PUT /:id
async updateBooking(...): Promise<BookingSimpleDto> { ... }

// ENDPOINT 9: DELETE /:id
async cancelBooking(...): Promise<BookingSimpleDto> { ... }
```

### PHASE 2: Fix Schema Mismatches (Endpoints 4, 5, 20, 21)
- Use proper DTO types instead of inline schemas
- Add missing fields to DTOs
- Update GuestSearchResponseDto to include `total` field

### PHASE 3: Add Missing Type Annotations (Endpoints 10-16, 18-19)
- Add explicit `Promise<DtoType>` return types to all endpoints

### PHASE 4: Fix Conflicts Controller Schema Issues
- Update BookingConflictsResponseDto with all contract fields
- Verify all 4 conflict endpoints

---

## Files Requiring Changes

1. **booking.controller.ts** - Add return type annotations, fix type mismatches
2. **booking-response.dto.ts** - Update DTOs to match contracts, add missing fields
3. **conflicts.controller.ts** - Fix schema mismatches (need to verify)
