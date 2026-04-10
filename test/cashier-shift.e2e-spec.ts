/**
 * E2E tests: Cashier Shift Flow
 *
 * Verifies:
 *   1. Login as hotel manager
 *   2. Open a cashier shift
 *   3. Prevent duplicate open shift (partial unique index)
 *   4. Get active shift
 *   5. List shifts with filters
 *   6. Get shift by ID (with payment summary)
 *   7. Create offline payment → verify auto-link to active shift
 *   8. Get shift by ID → verify payment summary updated
 *   9. Close shift → verify expectedBalance and discrepancy
 *  10. Verify no active shift after close
 *  11. Open new shift → force-close without closingBalance
 *  12. Open new shift → force-close with closingBalance
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   ManagerId:  650e8400-e29b-41d4-a716-446655440010
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';

// ── Helper: wait for async NATS events to propagate ────────────────────────
const waitForNats = (ms = 1500) => new Promise(r => setTimeout(r, ms));

describe('Cashier Shift Flow (e2e)', () => {
  let client: AxiosInstance;
  let shiftId: string;
  let bookingId: string;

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
    client.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.accessToken}`;

    // Clean up: close any leftover OPEN shifts from previous test runs
    const activeRes = await client.get('/payment/cashier-shifts/active');
    if (activeRes.status === 200 && activeRes.data?.id) {
      await client.post(`/payment/cashier-shifts/${activeRes.data.id}/force-close`, {
        reason: 'E2E test cleanup',
      });
      await waitForNats(500);
    }
  }, 15_000);

  // ── 1. Open a cashier shift ─────────────────────────────────────────────
  describe('Step 1 – Open a cashier shift', () => {
    it('should open a shift with opening balance', async () => {
      const res = await client.post('/payment/cashier-shifts/open', {
        openingBalance: 2000000,
      });

      expect(res.status).toBe(201);
      expect(res.data.id).toBeDefined();
      expect(res.data.status).toBe('OPEN');
      expect(res.data.staffId).toBe(MANAGER_USER_ID);
      expect(parseFloat(res.data.openingBalance)).toBe(2000000);
      expect(res.data.shiftDate).toBeDefined();
      expect(['MORNING', 'AFTERNOON', 'NIGHT']).toContain(res.data.shiftType);
      expect(res.data.closedAt).toBeNull();
      expect(res.data.closingBalance).toBeNull();
      expect(res.data.expectedBalance).toBeNull();
      expect(res.data.discrepancy).toBeNull();

      shiftId = res.data.id;
    });
  });

  // ── 2. Prevent duplicate open ───────────────────────────────────────────
  describe('Step 2 – Prevent duplicate open shift', () => {
    it('should reject opening a second shift for the same staff', async () => {
      const res = await client.post('/payment/cashier-shifts/open', {
        openingBalance: 1000000,
      });

      expect(res.status).toBe(400);
      expect(res.data.message).toMatch(/already has an open shift/i);
    });
  });

  // ── 3. Get active shift ─────────────────────────────────────────────────
  describe('Step 3 – Get active shift', () => {
    it('should return the currently open shift', async () => {
      const res = await client.get('/payment/cashier-shifts/active');

      expect(res.status).toBe(200);
      expect(res.data.id).toBe(shiftId);
      expect(res.data.status).toBe('OPEN');
    });
  });

  // ── 4. List shifts with filters ─────────────────────────────────────────
  describe('Step 4 – List shifts', () => {
    it('should list OPEN shifts', async () => {
      const res = await client.get('/payment/cashier-shifts', {
        params: { status: 'OPEN' },
      });

      expect(res.status).toBe(200);
      expect(res.data.data).toBeDefined();
      expect(res.data.data.length).toBeGreaterThanOrEqual(1);

      const found = res.data.data.find((s: any) => s.id === shiftId);
      expect(found).toBeDefined();
      expect(found.status).toBe('OPEN');
    });

    it('should support pagination', async () => {
      const res = await client.get('/payment/cashier-shifts', {
        params: { page: 1, limit: 5 },
      });

      expect(res.status).toBe(200);
      expect(res.data.data).toBeDefined();
      expect(res.data.total).toBeDefined();
    });
  });

  // ── 5. Get shift by ID (before payments) ────────────────────────────────
  describe('Step 5 – Get shift by ID', () => {
    it('should return shift detail with empty payment summary', async () => {
      const res = await client.get(`/payment/cashier-shifts/${shiftId}`);

      expect(res.status).toBe(200);
      expect(res.data.id).toBe(shiftId);
      expect(res.data.paymentSummary).toBeDefined();
      expect(res.data.paymentSummary).toHaveLength(0);
      expect(res.data.totalCashPayments).toBe(0);
      expect(res.data.totalPaymentsCount).toBe(0);
    });
  });

  // ── 6. Create offline payment → auto-link to shift ──────────────────────
  describe('Step 6 – Create offline payment (auto-link to shift)', () => {
    it('should create a booking first', async () => {
      const checkIn = new Date();
      checkIn.setDate(checkIn.getDate() + 60);
      const checkOut = new Date(checkIn);
      checkOut.setDate(checkOut.getDate() + 1);

      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'CashierShift',
          lastName: 'TestGuest',
          email: `cashier-test-${Date.now()}@example.com`,
          phone: '+84900000001',
          nationality: 'VN',
          idType: 'PASSPORT',
          idNumber: `CS${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: checkIn.toISOString().slice(0, 10),
          checkOutDate: checkOut.toISOString().slice(0, 10),
          bookingType: 'OVERNIGHT',
          totalAmount: 1200000,
          currency: 'VND',
          source: 'DIRECT',
          createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID,
            roomTypeName: 'Standard Room',
            quantity: 1,
            pricePerUnit: 1200000,
            adultCount: 2,
            childCount: 0,
            totalUnits: 1,
          }],
        },
        paymentInfo: {
          paymentStatus: 'PENDING',
        },
      });

      if (res.status !== 201) {
        console.error('Booking creation failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
    });

    it('should create a CASH offline payment linked to the active shift', async () => {
      await waitForNats();

      const res = await client.post('/payment/offline-payments', {
        bookingId,
        method: 'CASH',
        amount: 500000,
        currency: 'VND',
        receivedBy: MANAGER_USER_ID,
        notes: 'Cash payment during shift test',
      });

      if (res.status !== 201) {
        console.error('Offline payment failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(201);
      expect(res.data.id).toBeDefined();
      expect(res.data.cashierShiftId).toBe(shiftId);
    });

    it('should create a second CASH payment', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId,
        method: 'CASH',
        amount: 300000,
        currency: 'VND',
        receivedBy: MANAGER_USER_ID,
        notes: 'Second cash payment',
      });

      expect(res.status).toBe(201);
      expect(res.data.cashierShiftId).toBe(shiftId);
    });
  });

  // ── 7. Verify payment summary after payments ────────────────────────────
  describe('Step 7 – Verify payment summary updated', () => {
    it('should show CASH payments in payment summary', async () => {
      const res = await client.get(`/payment/cashier-shifts/${shiftId}`);

      expect(res.status).toBe(200);
      expect(res.data.paymentSummary.length).toBeGreaterThanOrEqual(1);

      const cashSummary = res.data.paymentSummary.find((s: any) => s.method === 'CASH');
      expect(cashSummary).toBeDefined();
      expect(cashSummary.count).toBe(2);
      expect(cashSummary.total).toBe(800000); // 500000 + 300000

      expect(res.data.totalCashPayments).toBe(800000);
      expect(res.data.totalPaymentsCount).toBe(2);
    });
  });

  // ── 8. Close shift → verify balance calculation ─────────────────────────
  describe('Step 8 – Close shift', () => {
    it('should close with correct expectedBalance and discrepancy', async () => {
      const closingBalance = 3000000; // Staff counted 3M
      const res = await client.post(`/payment/cashier-shifts/${shiftId}/close`, {
        closingBalance,
        notes: 'End of shift - e2e test',
      });

      // POST returns 201 by default in NestJS
      expect(res.status).toBe(201);
      expect(res.data.status).toBe('CLOSED');
      expect(res.data.closedBy).toBe(MANAGER_USER_ID);
      expect(res.data.notes).toBe('End of shift - e2e test');

      // expectedBalance = openingBalance(2M) + confirmed CASH payments(800K) = 2.8M
      const expectedBalance = 2000000 + 800000;
      expect(parseFloat(res.data.expectedBalance)).toBe(expectedBalance);
      expect(res.data.closingBalance).toBe(closingBalance);
      // discrepancy = closingBalance - expectedBalance = 3M - 2.8M = 200K
      expect(parseFloat(res.data.discrepancy)).toBe(closingBalance - expectedBalance);

      expect(res.data.closedAt).toBeDefined();
    });

    it('should reject closing an already closed shift', async () => {
      const res = await client.post(`/payment/cashier-shifts/${shiftId}/close`, {
        closingBalance: 3000000,
      });

      expect(res.status).toBe(400);
      expect(res.data.message).toMatch(/already CLOSED/i);
    });
  });

  // ── 9. No active shift after close ──────────────────────────────────────
  describe('Step 9 – No active shift after close', () => {
    it('should return falsy for active shift', async () => {
      const res = await client.get('/payment/cashier-shifts/active');

      expect(res.status).toBe(200);
      // When no active shift, response data is null/empty
      expect(res.data?.id).toBeFalsy();
    });
  });

  // ── 10. Force-close without closingBalance ──────────────────────────────
  describe('Step 10 – Force-close without closing balance', () => {
    let forceCloseShiftId: string;

    it('should open a new shift', async () => {
      const res = await client.post('/payment/cashier-shifts/open', {
        openingBalance: 1000000,
      });

      expect(res.status).toBe(201);
      forceCloseShiftId = res.data.id;
    });

    it('should force-close without closingBalance → null discrepancy', async () => {
      const res = await client.post(`/payment/cashier-shifts/${forceCloseShiftId}/force-close`, {
        reason: 'Staff emergency exit',
      });

      expect(res.status).toBe(201);
      expect(res.data.status).toBe('FORCE_CLOSED');
      expect(res.data.forceCloseReason).toBe('Staff emergency exit');
      expect(res.data.closingBalance).toBeNull();
      expect(res.data.discrepancy).toBeNull();
      // expectedBalance is still calculated
      expect(parseFloat(res.data.expectedBalance)).toBe(1000000);
    });
  });

  // ── 11. Force-close with closingBalance ─────────────────────────────────
  describe('Step 11 – Force-close with closing balance', () => {
    let forceCloseShiftId2: string;

    it('should open a new shift', async () => {
      const res = await client.post('/payment/cashier-shifts/open', {
        openingBalance: 500000,
      });

      expect(res.status).toBe(201);
      forceCloseShiftId2 = res.data.id;
    });

    it('should force-close with closingBalance → discrepancy calculated', async () => {
      const res = await client.post(`/payment/cashier-shifts/${forceCloseShiftId2}/force-close`, {
        closingBalance: 400000,
        reason: 'Manager override - cash shortage',
      });

      expect(res.status).toBe(201);
      expect(res.data.status).toBe('FORCE_CLOSED');
      expect(res.data.forceCloseReason).toBe('Manager override - cash shortage');
      expect(res.data.closingBalance).toBe(400000);
      // discrepancy = 400K - 500K = -100K (shortage)
      expect(parseFloat(res.data.discrepancy)).toBe(-100000);
    });
  });

  // ── 12. List filters: date range and status ─────────────────────────────
  describe('Step 12 – List with date and status filters', () => {
    it('should filter by CLOSED status', async () => {
      const res = await client.get('/payment/cashier-shifts', {
        params: { status: 'CLOSED' },
      });

      expect(res.status).toBe(200);
      const allClosed = res.data.data.every((s: any) => s.status === 'CLOSED');
      expect(allClosed).toBe(true);
    });

    it('should filter by FORCE_CLOSED status', async () => {
      const res = await client.get('/payment/cashier-shifts', {
        params: { status: 'FORCE_CLOSED' },
      });

      expect(res.status).toBe(200);
      expect(res.data.data.length).toBeGreaterThanOrEqual(2);
      const allForceClosed = res.data.data.every((s: any) => s.status === 'FORCE_CLOSED');
      expect(allForceClosed).toBe(true);
    });

    it('should filter by today date range', async () => {
      // shiftDate may be computed as the next calendar day for night shifts,
      // so use a 2-day window (today → tomorrow) to reliably find shifts opened today
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateFrom = today.toISOString().slice(0, 10);
      const dateTo = tomorrow.toISOString().slice(0, 10);
      const res = await client.get('/payment/cashier-shifts', {
        params: { dateFrom, dateTo },
      });

      expect(res.status).toBe(200);
      expect(res.data.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should filter by staffId', async () => {
      const res = await client.get('/payment/cashier-shifts', {
        params: { staffId: MANAGER_USER_ID },
      });

      expect(res.status).toBe(200);
      const allSameStaff = res.data.data.every((s: any) => s.staffId === MANAGER_USER_ID);
      expect(allSameStaff).toBe(true);
    });
  });
});
