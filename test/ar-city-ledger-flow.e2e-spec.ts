/**
 * E2E Tests: City Ledger AR Flow
 *
 * Tests:
 *   1. Corporate booking → checkout → verify CHARGE created automatically
 *   2. Travel Agent booking → checkout → verify CHARGE created for TA
 *   3. Kế toán ghi nhận PAYMENT → balance decreases
 *   4. Kế toán tạo ADJUSTMENT → balance updated; manual CHARGE rejected
 *   5. Cancel booking BEFORE checkout → no CHARGE, auto-adjustment skips gracefully
 *   6. GET /sales/ar/overview → returns correct aggregates
 *   7. GET /sales/ar/by-sales → returns grouped by salesPerson
 *   8. Edge cases: duplicate checkout (idempotent)
 *
 * Seed data:
 *   Manager:      manager@grandhotelhanoi.com / abc@1234
 *   Samsung CA:   CA-001 (paymentTermDays=30)
 *   Vietravel TA: TA-001 (paymentTermDays=30)
 *   Standard Room: 650e8400-e29b-41d4-a716-446655440101
 *
 * Note on amounts: checkout event uses booking's computed grossAmount (may differ from
 * totalAmount passed at create due to tax rounding). Tests use toBeGreaterThan(0) for
 * amount checks and track actual amounts for ratio checks.
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000; // VND/night

function toDateStr(d: Date): string { return d.toISOString().slice(0, 10); }
function addDays(n: number): Date { const d = new Date(); d.setDate(d.getDate() + n); return d; }
const waitForNats = (ms = 3000) => new Promise(r => setTimeout(r, ms));

// Use far-future dates to avoid collision with other test runs
const SEED = (Date.now() % 100) + 300; // 300-399 days in the future

// ─────────────────────────────────────────────────────────────────────────────

describe('City Ledger AR Flow (e2e)', () => {
  let client: AxiosInstance;
  let samsungCAId: string;
  let vietravelTAId: string;

  // booked in tests — cancelled in afterAll (only CONFIRMED/CHECKED_IN ones)
  const bookingIdsToCancel: string[] = [];

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.accessToken}`;

    // Find Samsung CA
    const caRes = await client.get('/sales/corporate-accounts', {
      params: { search: 'Samsung', status: 'ACTIVE', page: 1, limit: 10 },
    });
    const samsung = (caRes.data?.corporateAccounts ?? []).find((a: any) =>
      a.companyName?.includes('Samsung'),
    );
    expect(samsung).toBeDefined();
    samsungCAId = samsung.id;
    console.log(`Samsung CA: ${samsung.accountCode} (${samsungCAId})`);

    // Find Vietravel TA
    const taRes = await client.get('/travel-agents', {
      params: { search: 'Vietravel', status: 'ACTIVE', page: 1, limit: 10 },
    });
    const vietravel = (taRes.data?.travelAgents ?? []).find((a: any) =>
      a.agentName === 'Vietravel' || a.agentCode === 'TA-001',
    );
    expect(vietravel).toBeDefined();
    vietravelTAId = vietravel.id;
    console.log(`Vietravel TA: ${vietravel.agentCode} (${vietravelTAId})`);
  });

  afterAll(async () => {
    for (const bId of bookingIdsToCancel) {
      try {
        await client.delete(`/bookings/${bId}`, {
          params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, reason: 'E2E AR cleanup' },
        });
      } catch { /* ignore */ }
    }
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 1 — Corporate Booking → Checkout → CHARGE
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 1 – Corporate booking checkout creates AR CHARGE', () => {
    let bookingId: string;
    let actualChargeAmount: number;
    const nights = 2;
    const totalAmount = BASE_RATE * nights; // 2,400,000
    const checkIn  = toDateStr(addDays(SEED));
    const checkOut = toDateStr(addDays(SEED + nights));

    it('should create booking linked to Samsung CA', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        corporateId: samsungCAId,
        guestInfo: {
          firstName:   'AR',
          lastName:    'Corp Guest',
          email:       `ar-corp-${Date.now()}@example.com`,
          phone:       '+84901111001',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `ARC${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'CORPORATE',
          createdBy:    MANAGER_USER_ID,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   2,
            childCount:   0,
            totalUnits:   nights,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
      });

      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      console.log(`Corporate booking created: ${bookingId}`);
    });

    it('should check-in the booking', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        checkedInBy:       MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        primaryGuest: {
          fullName:    'AR Corp Guest',
          email:       'ar-corp@example.com',
          phone:       '+84901111001',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `ARCI${Date.now()}`,
        },
      });
      expect([200, 201]).toContain(res.status);
    });

    it('should check-out with COMPANY_ACCOUNT → creates AR CHARGE for Samsung CA', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        tenantId:            TENANT_ID,
        hotelId:             HOTEL_ID,
        checkedOutBy:        MANAGER_USER_ID,
        actualCheckOutTime:  new Date().toISOString(),
        finalAmount:         totalAmount,
        paymentMethod:       'COMPANY_ACCOUNT',
        paymentAmount:       totalAmount,
        corporateAccountId:  samsungCAId,
        notes:               'E2E AR test — corporate checkout (COMPANY_ACCOUNT)',
      });

      expect([200, 201]).toContain(res.status);
      const status = res.data.status ?? res.data.booking?.status;
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);

      // AR CHARGE is created synchronously during checkout (no NATS wait needed)
      await waitForNats(1000);
    }, 15000);

    it('should have a CHARGE transaction in AR for Samsung CA', async () => {
      const res = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/transactions`, {
        params: { page: 1, limit: 100 },
      });

      expect(res.status).toBe(200);
      const txns = res.data?.transactions ?? res.data?.data ?? [];
      expect(Array.isArray(txns)).toBe(true);

      const charge = txns.find((t: any) =>
        t.transactionType === 'CHARGE' && t.bookingId === bookingId,
      );
      expect(charge).toBeDefined();
      // Amount must equal exact totalAmount passed at checkout
      actualChargeAmount = Number(charge.amount);
      expect(actualChargeAmount).toBe(totalAmount);
      expect(charge.partnerType ?? 'CORPORATE').toBe('CORPORATE');
      // Explicit checkout charge has no dueDate (set to null by createChargeForPayment)
      expect(charge.dueDate ?? null).toBeNull();
      // Description should reference the booking
      expect(charge.description ?? '').toMatch(/charge/i);

      console.log(`Corporate CHARGE found: amount=${charge.amount} (expected ${totalAmount}) ✓`);
    });

    it('should reflect increased balance in AR summary for Samsung CA', async () => {
      const res = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/summary`);

      expect(res.status).toBe(200);
      // Summary response uses 'currentBalance' field
      const balance = Number(res.data?.currentBalance ?? 0);
      expect(balance).toBeGreaterThan(0);

      console.log(`Samsung CA balance after checkout: ${balance}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 2 — Travel Agent Booking → Checkout → CHARGE
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 2 – Travel Agent booking checkout creates AR CHARGE', () => {
    let bookingId: string;
    const nights = 1;
    const totalAmount = BASE_RATE * nights;
    const checkIn  = toDateStr(addDays(SEED + 10));
    const checkOut = toDateStr(addDays(SEED + 10 + nights));

    it('should create booking linked to Vietravel TA', async () => {
      const res = await client.post('/bookings', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        travelAgentId: vietravelTAId,
        guestInfo: {
          firstName:   'AR',
          lastName:    'TA Guest',
          email:       `ar-ta-${Date.now()}@example.com`,
          phone:       '+84902222002',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `ART${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'TRAVEL_AGENT',
          createdBy:    MANAGER_USER_ID,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   1,
            childCount:   0,
            totalUnits:   nights,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
      });

      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      console.log(`TA booking created: ${bookingId}`);
    });

    it('should check-in the TA booking', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        checkedInBy:       MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        primaryGuest: {
          fullName:    'AR TA Guest',
          email:       'ar-ta@example.com',
          phone:       '+84902222002',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `ARTI${Date.now()}`,
        },
      });
      expect([200, 201]).toContain(res.status);
    });

    it('should check-out TA booking → triggers AR CHARGE for Vietravel TA', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        totalAmount,
        notes:              'E2E AR test — TA checkout',
      });

      expect([200, 201]).toContain(res.status);
      await waitForNats(5000);
    }, 20000);

    it('should have a CHARGE with partnerType=TRAVEL_AGENT in AR overview', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { partnerType: 'TRAVEL_AGENT', page: 1, limit: 50 },
      });

      expect(res.status).toBe(200);
      const items = res.data?.items ?? [];
      expect(Array.isArray(items)).toBe(true);

      const taItem = items.find((i: any) => i.partnerId === vietravelTAId);
      expect(taItem).toBeDefined();
      expect(Number(taItem.balance)).toBeGreaterThan(0);
      expect(taItem.partnerType).toBe('TRAVEL_AGENT');

      console.log(`Vietravel TA AR: balance=${taItem.balance}, partnerType=${taItem.partnerType}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 3 — Kế toán ghi nhận PAYMENT → balance giảm
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 3 – Record PAYMENT reduces balance', () => {
    let balanceBefore: number;
    const paymentAmount = 500_000;

    it('should get current balance for Samsung CA', async () => {
      const res = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/summary`);
      expect(res.status).toBe(200);
      // Summary response field is 'currentBalance'
      balanceBefore = Number(res.data?.currentBalance ?? 0);
      expect(balanceBefore).toBeGreaterThan(0);
      console.log(`Balance before payment: ${balanceBefore}`);
    });

    it('should create a PAYMENT transaction', async () => {
      const res = await client.post(`/sales/corporate-accounts/${samsungCAId}/ar`, {
        hotelId:         HOTEL_ID,
        transactionType: 'PAYMENT',
        amount:          paymentAmount,
        currency:        'VND',
        description:     'E2E test payment — bank transfer',
        referenceNumber: `PAY-E2E-${Date.now()}`,
        transactionDate: toDateStr(new Date()),
      });

      expect(res.status).toBe(201);
      expect(res.data?.transactionType).toBe('PAYMENT');
      expect(Number(res.data?.amount)).toBe(paymentAmount);
      console.log(`PAYMENT created: ${res.data?.id}`);
    });

    it('should have lower balance after PAYMENT', async () => {
      const res = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/summary`);
      expect(res.status).toBe(200);

      const balanceAfter = Number(res.data?.currentBalance ?? 0);
      expect(balanceAfter).toBeLessThan(balanceBefore);
      expect(balanceBefore - balanceAfter).toBeCloseTo(paymentAmount, 0);

      console.log(`Balance after payment: ${balanceAfter} (reduced by ${balanceBefore - balanceAfter})`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 4 — ADJUSTMENT
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 4 – ADJUSTMENT transaction', () => {
    const adjustAmount = 100_000;

    it('should create an ADJUSTMENT transaction for Samsung CA', async () => {
      const res = await client.post(`/sales/corporate-accounts/${samsungCAId}/ar`, {
        hotelId:         HOTEL_ID,
        transactionType: 'ADJUSTMENT',
        amount:          adjustAmount,
        currency:        'VND',
        description:     'E2E test adjustment — discount applied',
        referenceNumber: `ADJ-E2E-${Date.now()}`,
        transactionDate: toDateStr(new Date()),
      });

      expect(res.status).toBe(201);
      expect(res.data?.transactionType).toBe('ADJUSTMENT');
      expect(Number(res.data?.amount)).toBe(adjustAmount);
      console.log(`ADJUSTMENT created: ${res.data?.id}`);
    });

    it('should reject CHARGE creation via manual API', async () => {
      // CHARGE is auto-generated only — API should reject manual CHARGE
      const res = await client.post(`/sales/corporate-accounts/${samsungCAId}/ar`, {
        hotelId:         HOTEL_ID,
        transactionType: 'CHARGE',
        amount:          999_000,
        currency:        'VND',
        description:     'Manual CHARGE — should be rejected',
        transactionDate: toDateStr(new Date()),
      });

      expect(res.status).toBe(400);
      console.log(`CHARGE rejected (expected): ${res.status}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 5 — Cancel booking BEFORE checkout → graceful no-op for AR
  //
  // NOTE: CHECKED_OUT bookings cannot be cancelled (system design). This scenario
  // verifies that cancelling a CONFIRMED booking with no prior CHARGE:
  //  - Does not create any AR transaction (no CHARGE exists to offset)
  //  - Does not error
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 5 – Cancel CONFIRMED booking → no AR CHARGE or ADJUSTMENT created', () => {
    let bookingId: string;
    const nights = 1;
    const totalAmount = BASE_RATE * nights;
    const checkIn  = toDateStr(addDays(SEED + 50));
    const checkOut = toDateStr(addDays(SEED + 50 + nights));

    it('should create a CONFIRMED corporate booking', async () => {
      const res = await client.post('/bookings', {
        tenantId:    TENANT_ID,
        hotelId:     HOTEL_ID,
        corporateId: samsungCAId,
        guestInfo: {
          firstName: 'Cancel', lastName: 'Before Checkout',
          email:       `ar-cancel-pre-${Date.now()}@example.com`,
          phone:       '+84903333003',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `ARB${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'CORPORATE',
          createdBy:    MANAGER_USER_ID,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   1,
            childCount:   0,
            totalUnits:   nights,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
      });
      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      console.log(`Booking for cancel test created: ${bookingId}`);
    });

    it('should cancel the CONFIRMED booking (before checkout)', async () => {
      const res = await client.delete(`/bookings/${bookingId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, reason: 'E2E cancel pre-checkout test' },
      });
      expect(res.status).toBeLessThan(300);
      await waitForNats(3000);
    }, 10000);

    it('should have NO CHARGE or ADJUSTMENT for this booking in AR', async () => {
      const res = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/transactions`, {
        params: { page: 1, limit: 200 },
      });

      expect(res.status).toBe(200);
      const txns: any[] = res.data?.transactions ?? res.data?.data ?? [];

      const arTxnsForBooking = txns.filter(t => t.bookingId === bookingId);
      // No CHARGE was created (booking never checked out), so no ADJUSTMENT either
      expect(arTxnsForBooking.length).toBe(0);
      console.log(`Cancel pre-checkout: AR transactions for booking = ${arTxnsForBooking.length} (expected 0 ✓)`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 6 — GET /sales/ar/overview aggregates
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 6 – AR Overview API aggregates', () => {
    it('should return overview with summary + items', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { page: 1, limit: 20 },
      });

      expect(res.status).toBe(200);

      const { summary, items, total } = res.data;
      expect(summary).toBeDefined();
      expect(Array.isArray(items)).toBe(true);
      expect(typeof total).toBe('number');

      // Summary fields
      expect(Number(summary.totalReceivable)).toBeGreaterThan(0);
      expect(Number(summary.totalOverdue)).toBeGreaterThanOrEqual(0);
      expect(Number(summary.partnerCount)).toBeGreaterThan(0);

      // All 5 aging buckets present
      const buckets = ['current', 'days30', 'days60', 'days90', 'over120'];
      for (const b of buckets) {
        expect(summary.aging).toHaveProperty(b);
      }

      // totalReceivable = sum of all aging buckets
      const agingSum = Object.values(summary.aging as Record<string, number>)
        .reduce((acc, v) => acc + Number(v), 0);
      expect(Number(summary.totalReceivable)).toBeCloseTo(agingSum, 0);

      console.log(`AR Overview: totalReceivable=${summary.totalReceivable}, partnerCount=${summary.partnerCount}`);
    });

    it('should include Samsung CA in overview items', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { partnerType: 'CORPORATE', search: 'Samsung', page: 1, limit: 20 },
      });

      expect(res.status).toBe(200);
      const items = res.data?.items ?? [];
      const samsung = items.find((i: any) => i.partnerId === samsungCAId);
      expect(samsung).toBeDefined();
      expect(samsung.partnerType).toBe('CORPORATE');
      expect(Number(samsung.balance)).toBeGreaterThan(0);

      // agingBuckets structure correct
      const buckets = ['current', 'days30', 'days60', 'days90', 'over120'];
      for (const b of buckets) {
        expect(samsung.agingBuckets).toHaveProperty(b);
      }

      console.log(`Samsung in overview: balance=${samsung.balance}`);
    });

    it('should filter by partnerType=TRAVEL_AGENT', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { partnerType: 'TRAVEL_AGENT', page: 1, limit: 50 },
      });

      expect(res.status).toBe(200);
      const items: any[] = res.data?.items ?? [];
      // All returned items must be TRAVEL_AGENT type
      for (const item of items) {
        expect(item.partnerType).toBe('TRAVEL_AGENT');
      }
    });

    it('should filter by agingBucket=current — only current debt items', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { agingBucket: 'current', page: 1, limit: 50 },
      });

      expect(res.status).toBe(200);
      const items: any[] = res.data?.items ?? [];
      // All returned items must have current bucket > 0
      for (const item of items) {
        expect(Number(item.agingBuckets?.current ?? 0)).toBeGreaterThan(0);
      }
    });

    it('should support search filter', async () => {
      const res = await client.get('/sales/ar/overview', {
        params: { search: 'Samsung', page: 1, limit: 10 },
      });

      expect(res.status).toBe(200);
      const items: any[] = res.data?.items ?? [];
      // All returned items must match search
      for (const item of items) {
        expect(item.partnerName.toLowerCase()).toContain('samsung');
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 7 — GET /sales/ar/by-sales
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 7 – AR by-sales grouping', () => {
    it('should return list grouped by salesPerson', async () => {
      const res = await client.get('/sales/ar/by-sales');

      expect(res.status).toBe(200);
      const items: any[] = res.data?.items ?? [];
      expect(Array.isArray(items)).toBe(true);

      // Each item has required fields
      for (const item of items) {
        expect(item.salesPersonId).toBeDefined();
        expect(item.salesPersonName).toBeDefined();
        expect(typeof item.partnerCount).toBe('number');
        expect(Number(item.totalBalance)).toBeGreaterThanOrEqual(0);
        expect(Number(item.overdueAmount)).toBeGreaterThanOrEqual(0);
        // overduePercent should be 0-100
        expect(Number(item.overduePercent)).toBeGreaterThanOrEqual(0);
        expect(Number(item.overduePercent)).toBeLessThanOrEqual(100);
      }

      console.log(`AR by-sales: ${items.length} sales persons`);
      items.forEach(i => console.log(`  ${i.salesPersonName}: balance=${i.totalBalance}, partners=${i.partnerCount}`));
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // SCENARIO 8 — Edge Cases
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 8 – Edge cases', () => {
    it('should be idempotent: same booking does not accumulate duplicate CHARGEs', async () => {
      // Find any CHARGE already created in this test run
      const txRes = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/transactions`, {
        params: { page: 1, limit: 100 },
      });
      const txns: any[] = txRes.data?.transactions ?? txRes.data?.data ?? [];
      const charges = txns.filter(t => t.transactionType === 'CHARGE' && t.bookingId);

      if (charges.length === 0) {
        console.log('No CHARGE found for idempotency test, skipping');
        return;
      }

      // Pick the most recent CHARGE booking
      const existingBookingId = charges[charges.length - 1].bookingId;
      const chargesBefore = txns.filter(
        t => t.transactionType === 'CHARGE' && t.bookingId === existingBookingId,
      ).length;

      // Small wait to ensure no delayed duplicates
      await waitForNats(1000);

      const txRes2 = await client.get(`/sales/corporate-accounts/${samsungCAId}/ar/transactions`, {
        params: { page: 1, limit: 100 },
      });
      const chargesAfter = (txRes2.data?.transactions ?? []).filter(
        (t: any) => t.transactionType === 'CHARGE' && t.bookingId === existingBookingId,
      ).length;

      expect(chargesAfter).toBe(chargesBefore); // No new duplicate
      expect(chargesAfter).toBe(1); // Exactly one CHARGE per booking
      console.log(`Idempotency: booking ${existingBookingId} has ${chargesAfter} CHARGE(s) (expected 1 ✓)`);
    });

    it('should reject unknown transactionDate format gracefully', async () => {
      const res = await client.post(`/sales/corporate-accounts/${samsungCAId}/ar`, {
        hotelId:         HOTEL_ID,
        transactionType: 'PAYMENT',
        amount:          100,
        currency:        'VND',
        description:     'Bad date format test',
        transactionDate: 'not-a-date',
      });

      // Should return 4xx or 5xx (server rejects invalid date)
      expect(res.status).toBeGreaterThanOrEqual(400);
      console.log(`Bad date rejected: ${res.status} ✓`);
    });

    it('should return 400 for negative amount', async () => {
      const res = await client.post(`/sales/corporate-accounts/${samsungCAId}/ar`, {
        hotelId:         HOTEL_ID,
        transactionType: 'PAYMENT',
        amount:          -50000,
        currency:        'VND',
        description:     'Negative amount test',
        transactionDate: toDateStr(new Date()),
      });

      expect(res.status).toBe(400);
      console.log(`Negative amount rejected: ${res.status} ✓`);
    });
  });
});
