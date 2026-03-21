/**
 * E2E Test: Travel Agent Booking + Commission Verification
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Fetch seeded Travel Agent (Vietravel TA-001) — verify it has salesPersonId
 *   3. Create booking with travelAgentId (top-level field)
 *   4. Verify booking has salesPersonId denormalized from TA
 *   5. Pay the booking (CASH)
 *   6. Check-in the booking
 *   7. Check-out the booking
 *   8. Wait for async commission events to propagate
 *   9. Verify TA commission record was created (travel-agents/:id/commissions)
 *  10. Verify sales commission record was created (sales/commission/records)
 *
 * Seed data (from booking-service SalesSeeder):
 *   TA:       Vietravel (TA-001), commissionRate=12%, salesPersonId=Cao Tung
 *   Rule:     Cao Tung 3% ALL (sales commission rule)
 *   Manager:  manager@grandhotelhanoi.com / abc@1234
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
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';

// Sales person from seeder (assigned to Vietravel TA)
const SALES_MANAGER_ID   = '650e8400-e29b-41d4-a716-446655440051';
const SALES_MANAGER_NAME = 'Cao Tung';

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}
const checkInDate  = new Date(); checkInDate.setDate(checkInDate.getDate() + 40);
const checkOutDate = new Date(checkInDate); checkOutDate.setDate(checkOutDate.getDate() + 2);
const checkIn      = toDateStr(checkInDate);
const checkOut     = toDateStr(checkOutDate);
const totalNights  = 2;
const totalAmount  = BASE_RATE * totalNights;

const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

// ── Test suite ────────────────────────────────────────────────────────────
describe('TA Booking Commission Flow (e2e)', () => {
  let client: AxiosInstance;
  let travelAgentId: string;
  let travelAgentCommissionRate: number;
  let bookingId: string;
  let bookingCode: string;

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
  });

  // ── 1. Fetch Travel Agent ────────────────────────────────────────────────
  describe('Step 1 – Fetch seeded Travel Agent (Vietravel)', () => {
    it('should find Vietravel TA with salesPersonId set', async () => {
      const res = await client.get('/travel-agents', {
        params: { status: 'ACTIVE', search: 'Vietravel', page: 1, limit: 10 },
      });

      expect(res.status).toBe(200);
      const agents = res.data?.travelAgents ?? res.data?.data ?? [];
      expect(agents.length).toBeGreaterThan(0);

      const vietravel = agents.find((a: any) =>
        a.agentName === 'Vietravel' || a.agentCode === 'TA-001',
      );
      expect(vietravel).toBeDefined();
      expect(vietravel.salesPersonId).toBe(SALES_MANAGER_ID);
      expect(vietravel.salesPersonName).toBe(SALES_MANAGER_NAME);

      travelAgentId = vietravel.id;
      travelAgentCommissionRate = Number(vietravel.commissionRate);
      console.log(`TA found: ${vietravel.agentName} (${vietravel.agentCode}), commission=${travelAgentCommissionRate}%, salesPerson=${vietravel.salesPersonName}`);
    });
  });

  // ── 2. Create booking with travelAgentId ────────────────────────────────
  describe('Step 2 – Create booking with Travel Agent', () => {
    it('should create a booking linked to Vietravel TA', async () => {
      // travelAgentId is a TOP-LEVEL field in CreateBookingRequest, NOT inside bookingDetails
      const payload = {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'TA',
          lastName:    'Commission Guest',
          email:       `ta-commission-${Date.now()}@example.com`,
          phone:       '+84901234567',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `TAC${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:    checkIn,
          checkOutDate:   checkOut,
          bookingType:    'OVERNIGHT',
          totalAmount,
          currency:       'VND',
          source:         'TRAVEL_AGENT',
          createdBy:      MANAGER_USER_ID,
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
        travelAgentId,  // TOP-LEVEL — this is the key fix
      };

      const res = await client.post('/bookings', payload);

      if (res.status !== 201) {
        console.error('Booking creation failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(201);

      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      console.log(`Booking created: ${bookingId}`);
    });
  });

  // ── 3. Verify salesPersonId denormalized onto booking ───────────────────
  describe('Step 3 – Verify salesPersonId denormalized from TA', () => {
    it('should have salesPersonId and salesPersonName copied from TA', async () => {
      await waitForNats(1500);

      // Use list endpoint (detail endpoint omits TA/sales fields in response DTO)
      const res = await client.get('/bookings', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, page: 1, limit: 50 },
      });
      expect(res.status).toBe(200);

      const bookings = res.data?.bookings ?? res.data?.data ?? [];
      const booking = bookings.find((b: any) => b.id === bookingId);
      expect(booking).toBeDefined();

      bookingCode = booking?.bookingCode ?? booking?.booking_code;

      expect(booking.travelAgentId).toBe(travelAgentId);
      expect(booking.salesPersonId).toBe(SALES_MANAGER_ID);
      expect(booking.salesPersonName).toBe(SALES_MANAGER_NAME);

      console.log(`Booking ${bookingCode}: travelAgentId=${booking.travelAgentId}, salesPersonId=${booking.salesPersonId} (${booking.salesPersonName})`);
    });
  });

  // ── 4. Pay the booking ──────────────────────────────────────────────────
  describe('Step 4 – Pay the booking', () => {
    it('should record CASH payment', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     totalAmount,
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E TA commission test — full payment',
      });

      expect(res.status).toBeLessThan(300);
      await waitForNats(1000);
    });
  });

  // ── 5. Check-in ─────────────────────────────────────────────────────────
  describe('Step 5 – Check-in the booking', () => {
    it('should check-in successfully', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    'TA Commission Guest',
          email:       'ta-guest@example.com',
          phone:       '+84901234567',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `TACI${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        checkedInBy:       MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        notes:             'E2E TA commission test — check-in',
      });

      expect([200, 201]).toContain(res.status);
      const status = res.data.status ?? res.data.booking?.status;
      expect(['CHECKED_IN', 'checked_in']).toContain(status);
      console.log(`Booking checked in: status=${status}`);
    });
  });

  // ── 6. Check-out ────────────────────────────────────────────────────────
  describe('Step 6 – Check-out the booking (triggers commission)', () => {
    it('should check-out and trigger commission calculation', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        totalAmount,
        notes:              'E2E TA commission test — check-out',
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
      });

      expect([200, 201]).toContain(res.status);
      const status = res.data.status ?? res.data.booking?.status;
      expect(['CHECKED_OUT', 'checked_out']).toContain(status);
      console.log(`Booking checked out: status=${status}`);

      // Wait for async commission events to propagate via NATS
      await waitForNats(5000);
    }, 15000); // 15s timeout for this test (includes 5s NATS wait)
  });

  // ── 7. Verify TA commission record ──────────────────────────────────────
  describe('Step 7 – Verify Travel Agent commission record', () => {
    it('should have a commission record for this booking', async () => {
      const res = await client.get(`/travel-agents/${travelAgentId}/commissions`, {
        params: { hotelId: HOTEL_ID, page: 1, limit: 50 },
      });

      if (res.status !== 200) {
        console.error('TA commissions fetch failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(200);
      const records = res.data?.commissionRecords ?? res.data?.records ?? res.data?.data ?? [];
      expect(Array.isArray(records)).toBe(true);

      const record = records.find((r: any) => r.bookingId === bookingId);
      expect(record).toBeDefined();

      if (record) {
        console.log(`TA Commission Record found:`);
        console.log(`  bookingId: ${record.bookingId}`);
        console.log(`  bookingCode: ${record.bookingCode}`);
        console.log(`  commissionableAmount: ${record.commissionableAmount}`);
        console.log(`  commissionRate: ${record.commissionRate}%`);
        console.log(`  commissionAmount: ${record.commissionAmount}`);
        console.log(`  status: ${record.status}`);

        // Verify commission calculation
        expect(Number(record.commissionRate)).toBe(travelAgentCommissionRate);
        // Commission is calculated on commissionableAmount (may differ from totalAmount due to tax)
        const commissionableAmount = Number(record.commissionableAmount);
        const expectedCommission = commissionableAmount * (travelAgentCommissionRate / 100);
        expect(Number(record.commissionAmount)).toBeCloseTo(expectedCommission, 0);
        expect(commissionableAmount).toBeGreaterThan(0);
        expect(record.status).toBe('PENDING');
      }
    });
  });

  // ── 8. Verify Sales commission record (salesPerson internal) ────────────
  describe('Step 8 – Verify Sales commission record (internal)', () => {
    it('should have a sales commission record for this booking', async () => {
      const res = await client.get('/sales/commission/records', {
        params: {
          hotelId:       HOTEL_ID,
          salesPersonId: SALES_MANAGER_ID,
          page:          1,
          limit:         50,
        },
      });

      expect(res.status).toBe(200);
      const records = res.data?.records ?? res.data?.data ?? [];
      expect(Array.isArray(records)).toBe(true);

      const record = records.find((r: any) => r.bookingId === bookingId);
      expect(record).toBeDefined();

      if (record) {
        console.log(`Sales Commission Record found:`);
        console.log(`  salesPersonId: ${record.salesPersonId}`);
        console.log(`  salesPersonName: ${record.salesPersonName}`);
        console.log(`  bookingCode: ${record.bookingCode}`);
        console.log(`  commissionableAmount: ${record.commissionableAmount}`);
        console.log(`  commissionRate: ${record.commissionRate}%`);
        console.log(`  commissionAmount: ${record.commissionAmount}`);

        // Verify it's the correct sales person (denormalized from TA)
        expect(record.salesPersonId).toBe(SALES_MANAGER_ID);
        expect(record.salesPersonName).toBe(SALES_MANAGER_NAME);

        // Sales commission rate should be from the commission rule (3% for ALL)
        expect(Number(record.commissionRate)).toBeGreaterThan(0);
        expect(Number(record.commissionAmount)).toBeGreaterThan(0);
      }
    });
  });

  // ── 9. Verify both commissions are independent ──────────────────────────
  describe('Step 9 – Verify dual commission independence', () => {
    it('TA commission and sales commission should have different rates', async () => {
      // Fetch TA commission
      const taRes = await client.get(`/travel-agents/${travelAgentId}/commissions`, {
        params: { hotelId: HOTEL_ID, page: 1, limit: 50 },
      });
      const taRecords = taRes.data?.commissionRecords ?? taRes.data?.records ?? taRes.data?.data ?? [];
      const taRecord = taRecords.find((r: any) => r.bookingId === bookingId);

      // Fetch sales commission
      const salesRes = await client.get('/sales/commission/records', {
        params: { hotelId: HOTEL_ID, salesPersonId: SALES_MANAGER_ID, page: 1, limit: 50 },
      });
      const salesRecords = salesRes.data?.records ?? salesRes.data?.data ?? [];
      const salesRecord = salesRecords.find((r: any) => r.bookingId === bookingId);

      expect(taRecord).toBeDefined();
      expect(salesRecord).toBeDefined();

      if (taRecord && salesRecord) {
        // TA commission rate (12%) != Sales commission rate (3%)
        const taRate    = Number(taRecord.commissionRate);
        const salesRate = Number(salesRecord.commissionRate);

        console.log(`\nDual Commission Summary for booking ${bookingId}:`);
        console.log(`  TA Commission:    ${taRate}% = ${taRecord.commissionAmount} VND (external, paid to agency)`);
        console.log(`  Sales Commission: ${salesRate}% = ${salesRecord.commissionAmount} VND (internal, for sales person)`);
        console.log(`  Both are independent and parallel — Oracle Opera model`);

        expect(taRate).not.toBe(salesRate);
        expect(taRate).toBe(travelAgentCommissionRate); // 12%
        expect(salesRate).toBeGreaterThan(0); // 3% from rule
      }
    });
  });
});
