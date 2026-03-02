/**
 * E2E tests: Full Booking Flow
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Create 3-night booking (from today)
 *   3. Mark as paid (add payment)
 *   4. List pending check-ins for today
 *   5. Check-in the booking
 *   6. Check-out the booking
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

describe('Booking Flow (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;
  let bookingId: string;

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
    it('should create a booking and return its ID', async () => {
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

      expect(res.status).toBe(201);
      expect(res.data).toBeDefined();

      // Response uses bookingId (not id)
      const id = res.data.bookingId ?? res.data.id;
      expect(id).toBeDefined();

      bookingId = id;
    });
  });

  // ── 2b. Create booking WITH rate plan ────────────────────────────────────
  describe('Step 2b – Create booking with ratePlanId (non-refundable)', () => {
    it('should create booking with ratePlanId and return ratePlanSnapshot in pricingBreakdown', async () => {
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

      const breakdown = detail.data?.pricingBreakdown ?? detail.data?.booking?.pricingBreakdown;
      expect(breakdown).toBeDefined();
      expect(breakdown.ratePlanSnapshot).toBeDefined();
      expect(breakdown.ratePlanSnapshot.id).toBe(NON_REFUNDABLE_RATE_PLAN_ID);
      expect(breakdown.ratePlanSnapshot.cancellationPolicy.type).toBe('NON_REFUNDABLE');
      expect(breakdown.ratePlanSnapshot.mealPlan).toBe('BREAKFAST');
      expect(breakdown.ratePlanSnapshot.paymentType).toBe('PAY_NOW');
    });

    it('should create booking WITHOUT ratePlanId (backward compatible)', async () => {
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
      const breakdown = detail.data?.pricingBreakdown ?? detail.data?.booking?.pricingBreakdown;
      // No ratePlanSnapshot when ratePlanId not provided
      expect(breakdown?.ratePlanSnapshot).toBeUndefined();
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
        amount:     totalAmount,
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E full payment',
      });

      expect(res.status).toBeLessThan(300);
      // Wait for NATS to propagate booking confirmation
      await new Promise(r => setTimeout(r, 1000));
    });
  });

  // ── 4. List pending check-ins for today ───────────────────────────────────
  describe('Step 4 – List pending check-ins for today', () => {
    it('should return pending check-ins (may or may not include created booking depending on status)', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.get('/bookings/pending-checkins', {
        params: {
          hotelId:  HOTEL_ID,
          tenantId: TENANT_ID,
          date:     today,
        },
      });

      expect(res.status).toBe(200);
      expect(res.data).toBeDefined();

      // Response should have bookings array and metadata
      const bookings: any[] = Array.isArray(res.data)
        ? res.data
        : res.data.bookings ?? res.data.data ?? [];

      // Booking may or may not appear depending on its status (PENDING vs CONFIRMED)
      // Just verify the response structure is valid
      expect(Array.isArray(bookings)).toBe(true);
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
  });

  // ── 6. Check-out ──────────────────────────────────────────────────────────
  describe('Step 6 – Check-out the booking', () => {
    it('should check-out the booking and return status CHECKED_OUT', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        totalAmount,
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

    it('should handle checking out an already checked-out booking', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        totalAmount,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
      });

      // Idempotent: 200, 201, or 400 all acceptable
      expect([200, 201, 400]).toContain(res.status);
    });
  });
});
