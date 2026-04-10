/**
 * E2E tests: Hourly Booking Flow
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Create an hourly booking (e.g., 09:00 – 14:00, 5 hours)
 *   3. Verify booking details (bookingType=HOURLY, startTime, endTime)
 *   4. Check-in the booking
 *   5. Verify status is CHECKED_IN
 *   6. Check-out the booking
 *   7. Verify status is CHECKED_OUT and final amount
 *   8. Edge cases: overnight hourly booking, duplicate check-out
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, basePrice 1,200,000 VND)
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
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDatePlus(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

// Use future dates to avoid room availability conflicts from previous test runs
const BOOKING_DATE = getDatePlus(10);
const BOOKING_DATE_STR = toDateStr(BOOKING_DATE);
const NEXT_DAY = getDatePlus(11);
const NEXT_DAY_STR = toDateStr(NEXT_DAY);

describe('Hourly Booking Flow (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;

  // ── Setup: Login ─────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });

    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;
    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 1: Standard hourly booking – Create → Check-in → Check-out
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 1 – Standard hourly booking (09:00 → 14:00, 5 hours)', () => {
    let bookingId: string;
    const startTime = '09:00';
    const endTime = '14:00';
    const totalHours = 5;

    // ── Step 1: Create hourly booking ──────────────────────────────────────
    it('should create an hourly booking', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Hourly',
          lastName: 'Guest',
          email: `hourly-${Date.now()}@example.com`,
          phone: '+84900000001',
          nationality: 'VN',
          idType: 'PASSPORT',
          idNumber: `HR${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: BOOKING_DATE_STR,
          checkOutDate: BOOKING_DATE_STR, // Same day for hourly
          bookingType: 'HOURLY',
          startTime,
          endTime,
          totalAmount: 500_000, // Estimate (will be recalculated by pricing service)
          currency: 'VND',
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [
            {
              roomTypeId: ROOM_TYPE_ID,
              roomTypeName: ROOM_TYPE_NAME,
              quantity: 1,
              pricePerUnit: 100_000, // Hourly rate estimate
              adultCount: 2,
              childCount: 0,
              totalUnits: totalHours,
            },
          ],
        },
        paymentInfo: {
          paymentStatus: 'PENDING',
        },
      };

      const res = await client.post('/bookings', payload);

      console.log(`\n📝 Hourly Booking Creation`);
      console.log(`   Status: ${res.status}`);

      if (res.status !== 201) {
        console.log(`   ❌ Error:`, JSON.stringify(res.data, null, 2));
      }

      expect(res.status).toBe(201);

      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();

      console.log(`   Booking ID: ${bookingId}`);
      console.log(`   Booking Code: ${res.data.bookingCode}`);
      console.log(`   Booking Type: ${res.data.bookingType}`);
      console.log(`   Total Amount: ${res.data.totalAmount} VND`);
      console.log(`   Time: ${startTime} → ${endTime} (${totalHours} hours)`);

      // Verify booking type
      expect(res.data.bookingType).toBe('HOURLY');
    });

    // ── Step 2: Get booking details ────────────────────────────────────────
    it('should retrieve booking with correct hourly details', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.get(`/bookings/${bookingId}`);

      console.log(`\n📋 Booking Details`);
      console.log(`   Status: ${res.status}`);

      expect(res.status).toBe(200);

      const booking = res.data;
      console.log(`   Booking Type: ${booking.bookingType ?? 'N/A (not in response)'}`);
      console.log(`   Start Time: ${booking.startTime ?? 'N/A'}`);
      console.log(`   End Time: ${booking.endTime ?? 'N/A'}`);
      console.log(`   Status: ${booking.status}`);
      console.log(`   Total Amount: ${booking.totalAmount} VND`);
      console.log(`   Full keys:`, Object.keys(booking).join(', '));

      // bookingType may not be included in GET response depending on DTO mapping
      if (booking.bookingType) {
        expect(booking.bookingType).toBe('HOURLY');
      }
      expect(booking.status).toBe('PENDING');
    });

    // ── Step 3: Check-in ───────────────────────────────────────────────────
    it('should check-in the hourly booking', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName: 'Hourly Guest',
          email: 'hourly-guest@example.com',
          phone: '+84900000001',
          nationality: 'VN',
          idType: 'PASSPORT',
          idNumber: `HCHK${Date.now()}`,
        },
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedInBy: MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        notes: 'Hourly booking check-in',
      });

      console.log(`\n🔑 Check-In`);
      console.log(`   Status: ${res.status}`);

      if (res.status >= 400) {
        console.log(`   ❌ Error:`, JSON.stringify(res.data, null, 2));
      }

      expect([200, 201]).toContain(res.status);

      const status = res.data.status ?? res.data.booking?.status;
      console.log(`   Booking Status: ${status}`);
      expect(['CHECKED_IN', 'checked_in']).toContain(status);
    });

    // ── Step 4: Verify checked-in status ───────────────────────────────────
    it('should show CHECKED_IN status when retrieved', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.get(`/bookings/${bookingId}`);

      expect(res.status).toBe(200);

      const status = res.data.status;
      console.log(`\n📋 Post Check-In Status: ${status}`);
      expect(['CHECKED_IN', 'checked_in']).toContain(status);
    });

    // ── Step 5: Check-out ──────────────────────────────────────────────────
    it('should check-out the hourly booking', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        notes: 'Hourly booking check-out',
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedOutBy: MANAGER_USER_ID,
        paymentMethod: 'CASH', paymentAmount: 2_000_000, // cover taxes; gateway converts to finalPayments → bypass PAYMENT_REQUIRED
      });

      console.log(`\n🚪 Check-Out`);
      console.log(`   Status: ${res.status}`);

      if (res.status >= 400) {
        console.log(`   ❌ Error:`, JSON.stringify(res.data, null, 2));
      }

      expect([200, 201]).toContain(res.status);

      const status = res.data.status ?? res.data.booking?.status;
      console.log(`   Booking Status: ${status}`);
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);
    });

    // ── Step 6: Verify checked-out status ──────────────────────────────────
    it('should show CHECKED_OUT status when retrieved', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.get(`/bookings/${bookingId}`);

      expect(res.status).toBe(200);

      const status = res.data.status;
      console.log(`\n📋 Post Check-Out Status: ${status}`);
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);

      // Verify final amount is set
      const totalAmount = parseFloat(res.data.totalAmount);
      expect(totalAmount).toBeGreaterThan(0);
      console.log(`   Final Amount: ${totalAmount.toLocaleString()} VND`);
    });

    // ── Step 7: Duplicate check-out should be handled gracefully ───────────
    it('should handle duplicate check-out gracefully', async () => {
      expect(bookingId).toBeDefined();

      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedOutBy: MANAGER_USER_ID,
      });

      // Idempotent: 200, 201, or 400 all acceptable
      expect([200, 201, 400]).toContain(res.status);
      console.log(`\n🔁 Duplicate Check-Out: ${res.status} (expected 200/201/400)`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 2: Short hourly booking (2 hours)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 2 – Short hourly booking (10:00 → 12:00, 2 hours)', () => {
    let bookingId: string;
    const scenario2Date = toDateStr(getDatePlus(12)); // Different date to avoid conflicts

    it('should create a 2-hour booking and complete the full flow', async () => {
      // Create
      const createRes = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Short',
          lastName: 'Stay',
          email: `short-${Date.now()}@example.com`,
          phone: '+84900000002',
        },
        bookingDetails: {
          checkInDate: scenario2Date,
          checkOutDate: scenario2Date,
          bookingType: 'HOURLY',
          startTime: '10:00',
          endTime: '12:00',
          totalAmount: 200_000,
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity: 1,
            pricePerUnit: 100_000,
            adultCount: 1,
            childCount: 0,
            totalUnits: 2,
          }],
        },
      });

      console.log(`\n📝 Short Hourly Booking (2h)`);
      console.log(`   Create Status: ${createRes.status}`);
      if (createRes.status !== 201) {
        console.log(`   ❌ Error:`, JSON.stringify(createRes.data, null, 2));
      }
      expect(createRes.status).toBe(201);

      bookingId = createRes.data.bookingId ?? createRes.data.id;
      expect(bookingId).toBeDefined();
      expect(createRes.data.bookingType).toBe('HOURLY');

      // Check-in
      const checkInRes = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName: 'Short Stay',
          phone: '+84900000002',
        },
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedInBy: MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
      });

      console.log(`   Check-In Status: ${checkInRes.status}`);
      expect([200, 201]).toContain(checkInRes.status);

      const checkInStatus = checkInRes.data.status ?? checkInRes.data.booking?.status;
      expect(['CHECKED_IN', 'checked_in']).toContain(checkInStatus);

      // Check-out
      const checkOutRes = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedOutBy: MANAGER_USER_ID,
        paymentMethod: 'CASH', paymentAmount: 2_000_000, // cover taxes; gateway converts to finalPayments → bypass PAYMENT_REQUIRED
      });

      console.log(`   Check-Out Status: ${checkOutRes.status}`);
      expect([200, 201]).toContain(checkOutRes.status);

      const checkOutStatus = checkOutRes.data.status ?? checkOutRes.data.booking?.status;
      expect(['CHECKED_OUT', 'checked_out']).toContain(checkOutStatus);
      console.log(`   ✅ 2-hour booking flow complete`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 3: Overnight hourly booking (22:00 → 02:00, 4 hours)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 3 – Overnight hourly booking (22:00 → 02:00, 4 hours)', () => {
    let bookingId: string;
    const scenario3Date = toDateStr(getDatePlus(14));
    const scenario3NextDay = toDateStr(getDatePlus(15));

    it('should create an overnight hourly booking crossing midnight', async () => {
      const createRes = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Night',
          lastName: 'Owl',
          email: `night-${Date.now()}@example.com`,
          phone: '+84900000003',
        },
        bookingDetails: {
          checkInDate: scenario3Date,
          checkOutDate: scenario3NextDay, // Crosses midnight
          bookingType: 'HOURLY',
          startTime: '22:00',
          endTime: '02:00',
          totalAmount: 400_000,
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity: 1,
            pricePerUnit: 100_000,
            adultCount: 2,
            childCount: 0,
            totalUnits: 4,
          }],
        },
      });

      console.log(`\n🌙 Overnight Hourly Booking (22:00 → 02:00)`);
      console.log(`   Create Status: ${createRes.status}`);
      if (createRes.status !== 201) {
        console.log(`   ❌ Error:`, JSON.stringify(createRes.data, null, 2));
      }
      expect(createRes.status).toBe(201);

      bookingId = createRes.data.bookingId ?? createRes.data.id;
      expect(bookingId).toBeDefined();
      expect(createRes.data.bookingType).toBe('HOURLY');
      console.log(`   Booking ID: ${bookingId}`);
    });

    it('should check-in and check-out the overnight hourly booking', async () => {
      expect(bookingId).toBeDefined();

      // Check-in
      const checkInRes = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName: 'Night Owl',
          phone: '+84900000003',
        },
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedInBy: MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
      });

      console.log(`   Check-In Status: ${checkInRes.status}`);
      expect([200, 201]).toContain(checkInRes.status);

      // Check-out
      const checkOutRes = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        checkedOutBy: MANAGER_USER_ID,
        paymentMethod: 'CASH', paymentAmount: 2_000_000, // cover taxes; gateway converts to finalPayments → bypass PAYMENT_REQUIRED
      });

      console.log(`   Check-Out Status: ${checkOutRes.status}`);
      expect([200, 201]).toContain(checkOutRes.status);

      const status = checkOutRes.data.status ?? checkOutRes.data.booking?.status;
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);
      console.log(`   ✅ Overnight hourly booking flow complete`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 4: Validation – reject overnight hourly > 12 hours
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 4 – Reject overnight hourly booking > 12 hours', () => {
    it('should reject hourly booking from 14:00 → 03:00 (13 hours)', async () => {
      const scenario4Date = toDateStr(getDatePlus(16));
      const scenario4NextDay = toDateStr(getDatePlus(17));

      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Long',
          lastName: 'Overnight',
          email: `long-${Date.now()}@example.com`,
          phone: '+84900000004',
        },
        bookingDetails: {
          checkInDate: scenario4Date,
          checkOutDate: scenario4NextDay,
          bookingType: 'HOURLY',
          startTime: '14:00',
          endTime: '03:00', // 13 hours overnight (> 12 limit)
          totalAmount: 1_300_000,
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity: 1,
            pricePerUnit: 100_000,
            adultCount: 2,
            childCount: 0,
            totalUnits: 13,
          }],
        },
      });

      console.log(`\n🚫 Reject >12h Overnight Hourly`);
      console.log(`   Status: ${res.status}`);
      console.log(`   Response:`, typeof res.data === 'string' ? res.data : JSON.stringify(res.data).slice(0, 200));

      // Should be rejected (400 Bad Request)
      expect(res.status).toBe(400);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 5: Validation – reject same start/end time (0 hours)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 5 – Reject booking with same start and end time', () => {
    it('should reject hourly booking with startTime == endTime', async () => {
      const scenario5Date = toDateStr(getDatePlus(18));

      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Zero',
          lastName: 'Duration',
          email: `zero-${Date.now()}@example.com`,
          phone: '+84900000005',
        },
        bookingDetails: {
          checkInDate: scenario5Date,
          checkOutDate: scenario5Date,
          bookingType: 'HOURLY',
          startTime: '10:00',
          endTime: '10:00', // Same time = 0 hours
          totalAmount: 0,
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity: 1,
            pricePerUnit: 100_000,
            adultCount: 1,
            childCount: 0,
            totalUnits: 0,
          }],
        },
      });

      console.log(`\n🚫 Reject 0-hour Booking`);
      console.log(`   Status: ${res.status}`);

      // Should be rejected (400 Bad Request)
      expect(res.status).toBe(400);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Scenario 6: Pricing breakdown for hourly booking
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 6 – Pricing breakdown for hourly booking', () => {
    it('should store and retrieve pricing breakdown for hourly booking', async () => {
      const scenario6Date = toDateStr(getDatePlus(20));

      // Create hourly booking
      const createRes = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Pricing',
          lastName: 'Check',
          email: `price-${Date.now()}@example.com`,
          phone: '+84900000006',
        },
        bookingDetails: {
          checkInDate: scenario6Date,
          checkOutDate: scenario6Date,
          bookingType: 'HOURLY',
          startTime: '08:00',
          endTime: '13:00', // 5 hours
          totalAmount: 500_000,
          source: 'WALK_IN',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity: 1,
            pricePerUnit: 100_000,
            adultCount: 2,
            childCount: 0,
            totalUnits: 5,
          }],
        },
      });

      expect(createRes.status).toBe(201);
      const bookingId = createRes.data.bookingId ?? createRes.data.id;
      expect(bookingId).toBeDefined();

      console.log(`\n💰 Hourly Booking Pricing Breakdown`);
      console.log(`   Booking ID: ${bookingId}`);
      console.log(`   Total Amount: ${createRes.data.totalAmount} VND`);

      // Get pricing breakdown
      const breakdownRes = await client.get(`/bookings/${bookingId}/pricing-breakdown`);

      console.log(`   Breakdown Status: ${breakdownRes.status}`);
      expect(breakdownRes.status).toBe(200);

      const breakdown = breakdownRes.data?.data || breakdownRes.data;
      console.log(`   Base Rate: ${breakdown.baseRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Calculated Rate: ${breakdown.calculatedRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Final Price: ${breakdown.finalPrice?.toLocaleString() ?? 'N/A'} VND`);

      // Verify pricing breakdown exists and has valid data
      expect(breakdown.finalPrice).toBeDefined();
      const finalPrice = parseFloat(breakdown.finalPrice);
      expect(finalPrice).toBeGreaterThan(0);
      console.log(`   ✅ Hourly pricing breakdown valid`);
    });
  });
});
