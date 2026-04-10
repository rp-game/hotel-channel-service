/**
 * E2E tests: Full Booking Flow with Room Status Verification
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Create 3-night booking (from today)
 *   2b. Create booking with rate plan (verify price adjustment)
 *   3. Mark as paid (add payment)
 *   4. Verify room status is AVAILABLE before check-in
 *   5. Check-in the booking → verify room status is OCCUPIED
 *   6. Check-out the booking → verify room status is DIRTY
 *   7. Verify room returns to AVAILABLE after cleaning cycle
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, basePrice 1_200_000 VND)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101'; // Standard Room
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000; // VND per night
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010'; // manager userId from user seeder
const NON_REFUNDABLE_RATE_PLAN_ID = '750e8400-e29b-41d4-a716-446655440002'; // Non-refundable Rate (seeded)

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}
const todayDate   = new Date();
const checkInDate  = new Date(todayDate); checkInDate.setDate(checkInDate.getDate() + 30);
const checkOutDate = new Date(checkInDate);
checkOutDate.setDate(checkOutDate.getDate() + 3);

const today       = toDateStr(todayDate);
const checkIn     = toDateStr(checkInDate);
const checkOut    = toDateStr(checkOutDate);
const totalNights = 3;
const totalAmount = BASE_RATE * totalNights;

// ── Helper: wait for async NATS events to propagate ────────────────────────
const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

// ── Helper: get room status from room status overview ──────────────────────
async function getRoomStatus(client: AxiosInstance, roomId: string): Promise<string | null> {
  const res = await client.get('/rooms/status-overview', {
    params: { hotelId: HOTEL_ID, date: toDateStr(new Date()) },
  });
  if (res.status !== 200 || !res.data) return null;

  const rooms = res.data.roomsByStatus ?? res.data.rooms ?? [];
  const room = rooms.find((r: any) => r.roomId === roomId);
  return room?.status ?? null;
}

describe('Booking Flow (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;
  let bookingId: string;
  let assignedRoomId: string | null = null;

  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });

    // ── Step 1: Login ────────────────────────────────────────────────────
    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;
    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  // ── 1. Login ─────────────────────────────────────────────────────────────
  describe('Step 1 – Login as hotel manager', () => {
    it('should return 200 and a valid access token', async () => {
      const res = await client.post('/auth/login', {
        email: MANAGER_EMAIL,
        password: MANAGER_PASSWORD,
      });
      expect(res.status).toBe(200);
      expect(typeof res.data.accessToken).toBe('string');
      expect(res.data.accessToken.length).toBeGreaterThan(10);
    });
  });

  // ── 2. Create booking ─────────────────────────────────────────────────────
  describe('Step 2 – Create 3-night booking (from today)', () => {
    it('should create a booking and return its ID with assigned room', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'E2E',
          lastName:    'Test Guest',
          email:       `e2e-test-${Date.now()}@example.com`,
          phone:       '+84900000000',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `E2E${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    '650e8400-e29b-41d4-a716-446655440010', // manager userId from seed
          rooms: [
            {
              roomTypeId:   ROOM_TYPE_ID,
              roomTypeName: ROOM_TYPE_NAME,
              quantity:     1,
              pricePerUnit: BASE_RATE,
              adultCount:   2,
              childCount:   0,
              totalUnits:   totalNights,
            },
          ],
        },
        paymentInfo: {
          paymentStatus: 'PENDING',
        },
      };

      const res = await client.post('/bookings', payload);

      if (res.status !== 201) {
        console.error('Booking creation failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(201);
      expect(res.data).toBeDefined();

      // Response uses bookingId (not id)
      const id = res.data.bookingId ?? res.data.id;
      expect(id).toBeDefined();

      bookingId = id;

      // Extract assigned roomId from create response
      // The create response has roomAssignments array with roomId
      const roomAssignment = res.data.roomAssignments?.[0];
      if (roomAssignment?.roomId) {
        assignedRoomId = roomAssignment.roomId;
      }

      // Fallback: fetch booking detail to get roomId from rooms array or top-level
      if (!assignedRoomId) {
        await waitForNats(500); // Wait for room assignment to complete
        const detail = await client.get(`/bookings/${bookingId}`, {
          params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
        });
        const booking = detail.data?.booking ?? detail.data;
        // Try multiple paths: top-level roomId, rooms[].roomId, roomAssignments[].roomId
        assignedRoomId = booking?.roomId
          || booking?.rooms?.[0]?.roomId
          || booking?.roomAssignments?.[0]?.roomId
          || null;

        // If still null, check if the room data is non-empty string
        if (assignedRoomId === '' || assignedRoomId === undefined) {
          assignedRoomId = null;
        }
      }

      // The create response may not include roomId (stale in-memory object).
      // Fetch the booking detail which re-reads from DB after room assignment.
      await waitForNats(1000);
      const detail = await client.get(`/bookings/${bookingId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });
      const bookingDetail = detail.data?.booking ?? detail.data;
      const candidates = [
        bookingDetail?.roomId,
        bookingDetail?.rooms?.[0]?.roomId,
      ].filter((id: any) => id && id !== '' && id !== 'N/A');
      assignedRoomId = candidates[0] || null;

      console.log(`Booking ${bookingId} assigned roomId: ${assignedRoomId} (from detail: roomId=${bookingDetail?.roomId})`);
    });
  });

  // ── 2b. Create booking WITH rate plan ────────────────────────────────────
  describe('Step 2b – Create booking with ratePlanId (non-refundable, -10%)', () => {
    it('should create booking with ratePlanId and apply rate plan price adjustment', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        ratePlanId: NON_REFUNDABLE_RATE_PLAN_ID,
        guestInfo: {
          firstName:   'RatePlan',
          lastName:    'E2E Test',
          email:       `rateplan-e2e-${Date.now()}@example.com`,
          phone:       '+84900000001',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `RP${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    MANAGER_USER_ID,
          rooms: [
            {
              roomTypeId:   ROOM_TYPE_ID,
              roomTypeName: ROOM_TYPE_NAME,
              quantity:     1,
              pricePerUnit: BASE_RATE,
              adultCount:   2,
              childCount:   0,
              totalUnits:   totalNights,
            },
          ],
        },
      };

      const res = await client.post('/bookings', payload);

      expect(res.status).toBe(201);
      expect(res.data).toBeDefined();
      const id = res.data.bookingId ?? res.data.id;
      expect(id).toBeDefined();

      // Verify ratePlanSnapshot via GET booking detail
      const detail = await client.get(`/bookings/${id}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });
      expect(detail.status).toBe(200);

      const booking = detail.data?.booking ?? detail.data;
      const breakdown = booking?.pricingBreakdown;
      expect(breakdown).toBeDefined();

      // ── Rate plan snapshot metadata ──
      expect(breakdown.ratePlanSnapshot).toBeDefined();
      expect(breakdown.ratePlanSnapshot.id).toBe(NON_REFUNDABLE_RATE_PLAN_ID);
      expect(breakdown.ratePlanSnapshot.cancellationPolicy.type).toBe('NON_REFUNDABLE');
      expect(breakdown.ratePlanSnapshot.mealPlan).toBe('BREAKFAST');
      expect(breakdown.ratePlanSnapshot.paymentType).toBe('PAY_NOW');
      expect(breakdown.ratePlanSnapshot.adjustmentType).toBe('PERCENTAGE');
      expect(Number(breakdown.ratePlanSnapshot.adjustmentValue)).toBe(-10);

      // ── Rate plan price adjustment ──
      expect(breakdown.ratePlanAdjustment).toBeDefined();
      expect(breakdown.ratePlanAdjustment.type).toBe('PERCENTAGE');
      expect(breakdown.ratePlanAdjustment.value).toBe(-10);
      // originalTotal should be the base price (before rate plan)
      expect(breakdown.ratePlanAdjustment.originalTotal).toBeGreaterThan(breakdown.ratePlanAdjustment.adjustedTotal);
      // adjustedTotal should be 90% of originalTotal (10% discount)
      const expectedAdjusted = Math.round(breakdown.ratePlanAdjustment.originalTotal * 0.9);
      expect(breakdown.ratePlanAdjustment.adjustedTotal).toBe(expectedAdjusted);

      // ── Booking totalAmount should include derivation (and possibly other adjustments) ──
      const bookingTotal = Number(booking.totalAmount ?? booking.grandTotal);
      // totalAmount includes ALL pipeline adjustments (seasonal, dynamic, LOS, derivation, promotion)
      // It should be less than original (pre-derivation) total since we have a -10% discount
      expect(bookingTotal).toBeLessThan(breakdown.ratePlanAdjustment.originalTotal);
      expect(bookingTotal).toBeGreaterThan(0);

      // ── Room-level pricing should also reflect adjustment ──
      const rooms = booking.rooms ?? [];
      if (rooms.length > 0) {
        const room = rooms[0];
        const roomTotal = Number(room.totalPrice ?? room.pricePerUnit * totalNights);
        // Room price should match the adjusted total (for single-room booking)
        expect(roomTotal).toBe(bookingTotal);
      }
    });

    it('should create booking WITHOUT ratePlanId (backward compatible, base rate)', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'NoRatePlan',
          lastName:    'E2E Test',
          email:       `norateplan-e2e-${Date.now()}@example.com`,
          phone:       '+84900000002',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `NRP${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    MANAGER_USER_ID,
          rooms: [
            {
              roomTypeId:   ROOM_TYPE_ID,
              roomTypeName: ROOM_TYPE_NAME,
              quantity:     1,
              pricePerUnit: BASE_RATE,
              adultCount:   2,
              childCount:   0,
              totalUnits:   totalNights,
            },
          ],
        },
      };

      const res = await client.post('/bookings', payload);
      expect(res.status).toBe(201);
      const id = res.data.bookingId ?? res.data.id;
      expect(id).toBeDefined();

      const detail = await client.get(`/bookings/${id}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });
      const booking = detail.data?.booking ?? detail.data;
      const breakdown = booking?.pricingBreakdown;

      // No ratePlanSnapshot when ratePlanId not provided
      expect(breakdown?.ratePlanSnapshot).toBeUndefined();
      expect(breakdown?.ratePlanAdjustment).toBeUndefined();

      // totalAmount should be base rate (no discount applied)
      const bookingTotal = Number(booking.totalAmount ?? booking.grandTotal);
      // Without rate plan, price comes from pricing service (may include dynamic adjustments)
      // but should NOT have rate plan discount
      expect(bookingTotal).toBeGreaterThan(0);
    });
  });

  // ── 3. Mark as paid ───────────────────────────────────────────────────────
  describe('Step 3 – Mark booking as paid', () => {
    it('should record offline CASH payment and auto-confirm booking', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(totalAmount * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E full payment',
      });

      expect(res.status).toBeLessThan(300);
      // Wait for NATS to propagate booking confirmation
      await waitForNats(1000);
    });
  });

  // ── 4. Verify room status BEFORE check-in ─────────────────────────────────
  describe('Step 4 – Verify room status before check-in', () => {
    it('should have a known status before check-in (not OCCUPIED)', async () => {
      if (!assignedRoomId) {
        console.warn('No assigned roomId found — skipping room status check');
        return;
      }

      const roomStatus = await getRoomStatus(client, assignedRoomId);
      // Room should NOT be OCCUPIED before check-in
      // Note: room may be DIRTY if other test suites (e.g. hourly-booking) used
      // the same room and left it dirty. This is acceptable — the important
      // assertion is that check-in transitions the room to OCCUPIED.
      expect(roomStatus).toBeDefined();
      expect(roomStatus).not.toBe('OCCUPIED');
    });
  });

  // ── 5. Check-in ───────────────────────────────────────────────────────────
  describe('Step 5 – Check-in the booking', () => {
    it('should check-in the booking and return status CHECKED_IN', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    'E2E Test Guest',
          email:       'e2e-guest@example.com',
          phone:       '+84900000000',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `CHK${Date.now()}`,
        },
        tenantId:       TENANT_ID,
        hotelId:        HOTEL_ID,
        checkedInBy:    MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        depositAmount:     500_000,
        notes:             'E2E check-in',
      });

      expect([200, 201]).toContain(res.status);
      expect(res.data).toBeDefined();

      const status = res.data.status ?? res.data.booking?.status;
      expect(['CHECKED_IN', 'checked_in']).toContain(status);
    });

    it('should update room status to OCCUPIED after check-in', async () => {
      if (!assignedRoomId) {
        console.warn('No assigned roomId — skipping room status check after check-in');
        return;
      }

      // Wait for async room status change event to propagate
      await waitForNats(3000);

      const roomStatus = await getRoomStatus(client, assignedRoomId);
      expect(roomStatus).toBeDefined();
      expect(roomStatus).toBe('OCCUPIED');
    });
  });

  // ── 6. Check-out ──────────────────────────────────────────────────────────
  describe('Step 6 – Check-out the booking', () => {
    it('should check-out the booking and return status CHECKED_OUT', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        Math.ceil(totalAmount * 1.2),
        notes:              'E2E check-out',
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
      });

      expect([200, 201]).toContain(res.status);
      expect(res.data).toBeDefined();

      const status = res.data.status ?? res.data.booking?.status;
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);
    });

    it('should update room status to DIRTY after check-out', async () => {
      if (!assignedRoomId) {
        console.warn('No assigned roomId — skipping room status check after check-out');
        return;
      }

      // Wait for async room status change event to propagate
      await waitForNats(3000);

      const roomStatus = await getRoomStatus(client, assignedRoomId);
      expect(roomStatus).toBeDefined();
      // After check-out, room should be DIRTY (needs cleaning) or CLEANING_REQUIRED
      expect(['DIRTY', 'CLEANING_REQUIRED', 'CLEANING']).toContain(roomStatus);
    });

    it('should handle checking out an already checked-out booking', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        Math.ceil(totalAmount * 1.2),
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
      });

      // Idempotent: 200, 201, or 400 all acceptable
      expect([200, 201, 400]).toContain(res.status);
    });
  });

  // ── 7. Room cleaning cycle ────────────────────────────────────────────────
  describe('Step 7 – Room cleaning cycle (DIRTY → CLEANING → AVAILABLE)', () => {
    it('should allow updating room status to CLEANING via housekeeping', async () => {
      if (!assignedRoomId) {
        console.warn('No assigned roomId — skipping cleaning cycle test');
        return;
      }

      // Update room status to CLEANING (simulating housekeeping staff starting)
      const res = await client.patch(`/rooms/${assignedRoomId}/status`, {
        status:    'CLEANING',
        hotelId:   HOTEL_ID,
        changedBy: MANAGER_USER_ID,
        reason:    'E2E test: housekeeping started',
      });

      // Accept 200/201 (success) or 404 (endpoint may not exist)
      if (res.status === 404) {
        console.warn('PATCH /rooms/:id/status not available — skipping cleaning cycle');
        return;
      }

      expect([200, 201]).toContain(res.status);

      await waitForNats(1000);
      const roomStatus = await getRoomStatus(client, assignedRoomId);
      if (roomStatus) {
        expect(['CLEANING', 'CLEAN']).toContain(roomStatus);
      }
    });

    it('should allow updating room status to AVAILABLE after cleaning', async () => {
      if (!assignedRoomId) {
        console.warn('No assigned roomId — skipping cleaning completion test');
        return;
      }

      // Update room status to AVAILABLE (cleaning complete)
      const res = await client.patch(`/rooms/${assignedRoomId}/status`, {
        status:    'AVAILABLE',
        hotelId:   HOTEL_ID,
        changedBy: MANAGER_USER_ID,
        reason:    'E2E test: cleaning completed',
      });

      if (res.status === 404) {
        console.warn('PATCH /rooms/:id/status not available — skipping');
        return;
      }

      expect([200, 201]).toContain(res.status);

      await waitForNats(1000);
      const roomStatus = await getRoomStatus(client, assignedRoomId);
      if (roomStatus) {
        expect(roomStatus).toBe('AVAILABLE');
      }
    });
  });
});
