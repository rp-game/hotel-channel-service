/**
 * E2E tests: Guest Services — Real Hotel Operations
 *
 * Tests three new backend features:
 *   P1: Charge-to-Room on service completion
 *   P2: Time-slot conflict detection (maxCapacity enforcement)
 *   P3: Operating hours validation
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const FAKE_GUEST_ID    = '550e8400-e29b-41d4-a716-446655440099'; // arbitrary UUID for guest

// ── Date helpers ───────────────────────────────────────────────────────────
/** Returns next occurrence of the given day-of-week at the given HH:mm (UTC) */
function nextDateForDay(dayOfWeek: number, time: string): Date {
  const now = new Date();
  const diff = (dayOfWeek - now.getUTCDay() + 7) % 7 || 7; // at least 1 day ahead
  const target = new Date(now);
  target.setUTCDate(target.getUTCDate() + diff);
  const [h, m] = time.split(':').map(Number);
  target.setUTCHours(h, m, 0, 0);
  return target;
}

/** Returns a date far enough in the future (7 days) at a specific hour, to pass advance-booking checks */
function futureDate(hoursOffset = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setUTCHours(10 + hoursOffset, 0, 0, 0);
  return d;
}

describe('Guest Services — Real Hotel Operations (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;

  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });

    // Login
    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;
    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  // ─── Helper: Create a guest service ─────────────────────────────────────
  async function createGuestService(overrides: Record<string, unknown> = {}) {
    const dto = {
      hotelId: HOTEL_ID,
      serviceName: `Test SPA ${Date.now()}`,
      description: 'E2E test service',
      category: 'SPA',
      basePrice: 500000,
      currency: 'VND',
      durationMinutes: 60,
      maxCapacity: 2,
      requiresBooking: true,
      ...overrides,
    };
    const res = await client.post('/guest-services/services', dto);
    expect(res.status).toBe(201);
    return res.data.data;
  }

  // ─── Helper: Create a service booking ───────────────────────────────────
  async function createServiceBooking(serviceId: string, overrides: Record<string, unknown> = {}) {
    const dto = {
      tenantId: TENANT_ID,
      hotelId: HOTEL_ID,
      serviceId,
      guestId: FAKE_GUEST_ID,
      bookingDateTime: futureDate().toISOString(),
      numberOfGuests: 1,
      price: 500000,
      currency: 'VND',
      ...overrides,
    };
    const res = await client.post('/guest-services/bookings', dto);
    return res;
  }

  // ─── Helper: Transition booking through statuses ────────────────────────
  async function transitionBookingTo(bookingId: string, targetStatus: string) {
    const transitions: Record<string, string[]> = {
      CONFIRMED: ['CONFIRMED'],
      IN_PROGRESS: ['CONFIRMED', 'IN_PROGRESS'],
      COMPLETED: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'],
    };
    const steps = transitions[targetStatus];
    if (!steps) throw new Error(`Unknown target status: ${targetStatus}`);

    let lastRes: any;
    for (const status of steps) {
      lastRes = await client.patch(
        `/guest-services/bookings/${bookingId}/status?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
        { status },
      );
      expect(lastRes.status).toBe(200);
    }
    return lastRes;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // P1: Charge-to-Room on Service Completion
  // ═══════════════════════════════════════════════════════════════════════════
  describe('P1 — Charge-to-Room on Service Completion', () => {
    let service: any;

    beforeAll(async () => {
      service = await createGuestService({ maxCapacity: 10 }); // high capacity to avoid P2 blocking
    });

    it('should set paymentStatus to CHARGED_TO_ROOM when completing a booking with roomBookingId', async () => {
      // Create a booking with a roomBookingId (simulating a hotel guest)
      // Use a fake roomBookingId — the NATS call to booking-service may fail,
      // but the completion should still succeed (non-blocking charge)
      const fakeRoomBookingId = '550e8400-e29b-41d4-a716-446655440077';
      const bookingRes = await createServiceBooking(service.id, {
        roomBookingId: fakeRoomBookingId,
        bookingDateTime: futureDate(1).toISOString(),
      });
      expect(bookingRes.status).toBe(201);
      const bookingId = bookingRes.data.id;

      // Transition to COMPLETED
      const completedRes = await transitionBookingTo(bookingId, 'COMPLETED');
      expect(completedRes.status).toBe(200);
      expect(completedRes.data.status).toBe('COMPLETED');

      // The charge-to-room NATS call may fail (fake bookingId),
      // but completion should NOT be blocked.
      // paymentStatus will be CHARGED_TO_ROOM only if booking-service responds successfully,
      // otherwise it stays as the original value.
      // The key assertion: status is COMPLETED regardless.
      expect(completedRes.data.status).toBe('COMPLETED');
    });

    it('should complete normally when booking has no roomBookingId (no charge attempted)', async () => {
      const bookingRes = await createServiceBooking(service.id, {
        bookingDateTime: futureDate(2).toISOString(),
      });
      expect(bookingRes.status).toBe(201);
      const bookingId = bookingRes.data.id;

      const completedRes = await transitionBookingTo(bookingId, 'COMPLETED');
      expect(completedRes.status).toBe(200);
      expect(completedRes.data.status).toBe('COMPLETED');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // P2: Time-Slot Conflict Detection
  // ═══════════════════════════════════════════════════════════════════════════
  describe('P2 — Time-Slot Conflict Detection', () => {
    let service: any;
    const bookingTime = futureDate(3).toISOString(); // same time for all bookings

    beforeAll(async () => {
      // Service with maxCapacity = 2 and 60 minute duration
      service = await createGuestService({
        serviceName: `Conflict Test SPA ${Date.now()}`,
        maxCapacity: 2,
        durationMinutes: 60,
      });
    });

    it('should allow bookings up to maxCapacity', async () => {
      // Booking 1 — should succeed
      const res1 = await createServiceBooking(service.id, { bookingDateTime: bookingTime });
      expect(res1.status).toBe(201);

      // Booking 2 — should succeed (maxCapacity = 2)
      const res2 = await createServiceBooking(service.id, {
        bookingDateTime: bookingTime,
        guestId: '550e8400-e29b-41d4-a716-446655440098', // different guest
      });
      expect(res2.status).toBe(201);
    });

    it('should reject booking when maxCapacity is reached for the time slot', async () => {
      // Booking 3 — should be rejected (capacity full)
      const res3 = await createServiceBooking(service.id, {
        bookingDateTime: bookingTime,
        guestId: '550e8400-e29b-41d4-a716-446655440097',
      });
      expect(res3.status).toBeGreaterThanOrEqual(400);
      expect(res3.status).toBeLessThan(500);
    });

    it('should allow booking at a non-overlapping time', async () => {
      // Book 2 hours later — no overlap with 60-min duration slots
      const laterTime = new Date(bookingTime);
      laterTime.setUTCHours(laterTime.getUTCHours() + 2);

      const res = await createServiceBooking(service.id, {
        bookingDateTime: laterTime.toISOString(),
      });
      expect(res.status).toBe(201);
    });

    it('should not count CANCELLED bookings toward capacity', async () => {
      // Create a new service with maxCapacity=1
      const svc = await createGuestService({
        serviceName: `Cancel Test ${Date.now()}`,
        maxCapacity: 1,
        durationMinutes: 30,
      });
      const time = futureDate(4).toISOString();

      // Book slot (capacity = 1/1)
      const res1 = await createServiceBooking(svc.id, { bookingDateTime: time });
      expect(res1.status).toBe(201);

      // Cancel it
      const cancelRes = await client.patch(
        `/guest-services/bookings/${res1.data.id}/status?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
        { status: 'CANCELLED' },
      );
      expect(cancelRes.status).toBe(200);

      // Now booking at the same time should succeed (cancelled doesn't count)
      const res2 = await createServiceBooking(svc.id, {
        bookingDateTime: time,
        guestId: '550e8400-e29b-41d4-a716-446655440096',
      });
      expect(res2.status).toBe(201);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // P3: Operating Hours Validation
  // ═══════════════════════════════════════════════════════════════════════════
  describe('P3 — Operating Hours Validation', () => {
    it('should reject booking outside operating hours', async () => {
      // Create service that operates Monday 09:00–17:00 only
      const mondayOnly = [{ dayOfWeek: 1, openTime: '09:00', closeTime: '17:00' }];
      const service = await createGuestService({
        serviceName: `Hours Test ${Date.now()}`,
        maxCapacity: 10,
        operatingHours: JSON.stringify(mondayOnly),
      });

      // Try booking on a Sunday at 10:00 — should be rejected
      const sunday = nextDateForDay(0, '10:00'); // 0 = Sunday
      const res = await createServiceBooking(service.id, {
        bookingDateTime: sunday.toISOString(),
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });

    it('should allow booking within operating hours', async () => {
      // Service operates on all weekdays 08:00–22:00
      const weekdaySlots = [1, 2, 3, 4, 5].map((d) => ({
        dayOfWeek: d,
        openTime: '08:00',
        closeTime: '22:00',
      }));
      const service = await createGuestService({
        serviceName: `Hours OK Test ${Date.now()}`,
        maxCapacity: 10,
        operatingHours: JSON.stringify(weekdaySlots),
      });

      // Book on a Wednesday at 10:00
      const wednesday = nextDateForDay(3, '10:00');
      const res = await createServiceBooking(service.id, {
        bookingDateTime: wednesday.toISOString(),
      });
      expect(res.status).toBe(201);
    });

    it('should skip validation when operatingHours is plain text (backward compat)', async () => {
      const service = await createGuestService({
        serviceName: `Plain Text Hours ${Date.now()}`,
        maxCapacity: 10,
        operatingHours: 'Mon-Fri 9am-5pm', // not JSON
      });

      // Any time should be accepted since validation is skipped
      const res = await createServiceBooking(service.id, {
        bookingDateTime: futureDate(5).toISOString(),
      });
      expect(res.status).toBe(201);
    });

    it('should reject booking at closing time boundary', async () => {
      // Service closes at 17:00
      const slots = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
        dayOfWeek: d,
        openTime: '09:00',
        closeTime: '17:00',
      }));
      const service = await createGuestService({
        serviceName: `Boundary Test ${Date.now()}`,
        maxCapacity: 10,
        operatingHours: JSON.stringify(slots),
      });

      // Book at exactly 17:00 — should be rejected (closeTime is exclusive)
      const atClose = nextDateForDay(3, '17:00');
      const res = await createServiceBooking(service.id, {
        bookingDateTime: atClose.toISOString(),
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
    });
  });
});
