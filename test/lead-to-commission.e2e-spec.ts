/**
 * E2E Test: Lead Full Lifecycle → Convert → CA Booking → Sales Commission
 *
 * Flow:
 *   1. Login as sales manager
 *   2. Create a new sales lead (stage=INQUIRY)
 *   3. Progress lead: INQUIRY → PROPOSAL → NEGOTIATION → WON (convert)
 *   4. Convert lead to Corporate Account
 *   5. Verify CA was created with salesPersonId from lead
 *   6. Create a booking with corporateId (from converted CA)
 *   7. Verify booking has salesPersonId denormalized from CA
 *   8. Pay → Check-in → Check-out
 *   9. Verify sales commission record created for the sales person
 *
 * This test covers the FULL sales pipeline:
 *   Lead → CA → Booking → Commission
 *
 * Seed data:
 *   Sales Manager: sales@grandhotelchain.com / abc@1234 (Cao Tung)
 *   Commission Rule: Cao Tung 3% ALL (seeded in SalesSeeder)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const SALES_EMAIL      = 'sales@grandhotelchain.com';
const SALES_PASSWORD   = 'abc@1234';
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000;
const SALES_MANAGER_ID = '650e8400-e29b-41d4-a716-446655440051';

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}
function getDatePlus(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

const checkIn     = toDateStr(getDatePlus(50));
const checkOut    = toDateStr(getDatePlus(52));
const totalNights = 2;
const totalAmount = BASE_RATE * totalNights;

const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

describe('Lead-to-Commission Full Lifecycle (e2e)', () => {
  let salesClient: AxiosInstance;  // Sales manager — for lead/CA operations
  let mgrClient: AxiosInstance;    // Hotel manager — for booking/payment/check-in/out
  let userId: string;
  let userName: string;
  let leadId: string;
  let corporateAccountId: string;
  let corporateAccountCode: string;
  let bookingId: string;

  beforeAll(async () => {
    salesClient = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    mgrClient   = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    // Login as sales manager
    const salesLogin = await salesClient.post('/auth/login', {
      email: SALES_EMAIL,
      password: SALES_PASSWORD,
    });
    expect(salesLogin.status).toBe(200);
    salesClient.defaults.headers.common['Authorization'] = `Bearer ${salesLogin.data.accessToken}`;

    userId = salesLogin.data.user?.id || salesLogin.data.user?.sub || SALES_MANAGER_ID;
    userName = `${salesLogin.data.user?.firstName || 'Cao'} ${salesLogin.data.user?.lastName || 'Tung'}`;

    // Login as hotel manager (has payment/booking permissions)
    const mgrLogin = await mgrClient.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(mgrLogin.status).toBe(200);
    mgrClient.defaults.headers.common['Authorization'] = `Bearer ${mgrLogin.data.accessToken}`;
  });

  // ── 1. Create Lead (INQUIRY) ────────────────────────────────────────────
  describe('Step 1 – Create sales lead', () => {
    it('should create a lead in INQUIRY stage', async () => {
      const companyName = `E2E Test Corp ${Date.now()}`;
      const res = await salesClient.post('/sales/leads', {
        hotelId: HOTEL_ID,
        companyName,
        contactPerson: 'Nguyen Test',
        contactEmail: 'test@e2ecorp.com',
        contactPhone: '+84901111111',
        source: 'COLD_CALL',
        stage: 'INQUIRY',
        estimatedRevenue: 300000000,
        estimatedRoomNights: 150,
        salesPersonId: SALES_MANAGER_ID,
        salesPersonName: userName,
        expectedCloseDate: toDateStr(getDatePlus(60)),
        notes: 'E2E test — full lifecycle lead',
      });

      if (res.status !== 200 && res.status !== 201) {
        console.error('Lead creation failed:', res.status, JSON.stringify(res.data));
      }
      expect([200, 201]).toContain(res.status);

      leadId = res.data.id;
      expect(leadId).toBeDefined();
      expect(res.data.stage).toBe('INQUIRY');
      expect(res.data.salesPersonId).toBe(SALES_MANAGER_ID);

      console.log(`Lead created: ${leadId} (${companyName}), stage=INQUIRY`);
    });
  });

  // ── 2. Progress: INQUIRY → PROPOSAL ─────────────────────────────────────
  describe('Step 2 – Move lead to PROPOSAL', () => {
    it('should update stage to PROPOSAL', async () => {
      const res = await salesClient.put(`/sales/leads/${leadId}`, {
        stage: 'PROPOSAL',
        notes: 'Sent pricing proposal with corporate rate options',
      });

      expect(res.status).toBe(200);
      expect(res.data.stage).toBe('PROPOSAL');
      console.log(`Lead ${leadId}: INQUIRY → PROPOSAL`);
    });
  });

  // ── 3. Progress: PROPOSAL → NEGOTIATION ─────────────────────────────────
  describe('Step 3 – Move lead to NEGOTIATION', () => {
    it('should update stage to NEGOTIATION', async () => {
      const res = await salesClient.put(`/sales/leads/${leadId}`, {
        stage: 'NEGOTIATION',
        notes: 'Negotiating contract terms — 10% discount requested',
      });

      expect(res.status).toBe(200);
      expect(res.data.stage).toBe('NEGOTIATION');
      console.log(`Lead ${leadId}: PROPOSAL → NEGOTIATION`);
    });
  });

  // ── 4. Convert Lead → Corporate Account ─────────────────────────────────
  describe('Step 4 – Convert lead to Corporate Account', () => {
    it('should convert lead to CA and mark stage as WON', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/convert`);

      if (res.status !== 200 && res.status !== 201) {
        console.error('Lead convert failed:', res.status, JSON.stringify(res.data));
      }
      expect([200, 201]).toContain(res.status);

      // Response should contain both lead and corporateAccount
      const lead = res.data.lead;
      const ca = res.data.corporateAccount;

      expect(lead).toBeDefined();
      expect(lead.stage).toBe('WON');
      expect(lead.convertedAccountId).toBeDefined();

      expect(ca).toBeDefined();
      expect(ca.id).toBeDefined();
      expect(ca.companyName).toBe(lead.companyName);
      expect(ca.salesPersonId).toBe(SALES_MANAGER_ID);

      corporateAccountId = ca.id;
      corporateAccountCode = ca.accountCode;

      console.log(`Lead converted: ${leadId} → CA ${corporateAccountCode} (${ca.companyName})`);
      console.log(`  CA salesPersonId: ${ca.salesPersonId} (${ca.salesPersonName})`);
    });
  });

  // ── 5. Verify CA independently ──────────────────────────────────────────
  describe('Step 5 – Verify Corporate Account exists', () => {
    it('should be able to fetch the new CA', async () => {
      const res = await salesClient.get(`/sales/corporate-accounts/${corporateAccountId}`);

      expect(res.status).toBe(200);
      expect(res.data.id).toBe(corporateAccountId);
      expect(res.data.salesPersonId).toBe(SALES_MANAGER_ID);
      expect(res.data.status).toBe('ACTIVE');

      console.log(`CA verified: ${res.data.accountCode} — ${res.data.companyName}, status=${res.data.status}`);
    });
  });

  // ── 6. Create booking with corporateId ──────────────────────────────────
  describe('Step 6 – Create booking with converted CA', () => {
    it('should create a booking linked to the CA', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Corporate',
          lastName:    'Guest',
          email:       `ca-guest-${Date.now()}@e2ecorp.com`,
          phone:       '+84902222222',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `CAG${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn,
          checkOutDate: checkOut,
          bookingType:  'OVERNIGHT',
          totalAmount,
          currency:     'VND',
          source:       'CORPORATE',
          createdBy:    userId,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: ROOM_TYPE_NAME,
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   2,
            childCount:   0,
            totalUnits:   totalNights,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
        corporateId: corporateAccountId,
      };

      const res = await mgrClient.post('/bookings', payload);

      if (res.status !== 201) {
        console.error('Booking creation failed:', res.status, JSON.stringify(res.data));
      }
      expect(res.status).toBe(201);

      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      console.log(`Booking created: ${bookingId} with corporateId=${corporateAccountId}`);
    });
  });

  // ── 7. Verify salesPersonId on booking ──────────────────────────────────
  describe('Step 7 – Verify salesPersonId denormalized from CA', () => {
    it('should have salesPersonId copied from CA to booking', async () => {
      await waitForNats(1500);

      // Use list endpoint (detail endpoint doesn't return these fields)
      const res = await mgrClient.get('/bookings', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, page: 1, limit: 50 },
      });
      expect(res.status).toBe(200);

      const bookings = res.data?.bookings ?? res.data?.data ?? [];
      const booking = bookings.find((b: any) => b.id === bookingId);
      expect(booking).toBeDefined();

      expect(booking.corporateId).toBe(corporateAccountId);
      expect(booking.salesPersonId).toBe(SALES_MANAGER_ID);

      console.log(`Booking ${booking.bookingCode}: corporateId=${booking.corporateId}, salesPersonId=${booking.salesPersonId} (${booking.salesPersonName})`);
    });
  });

  // ── 8. Pay → Check-in → Check-out ──────────────────────────────────────
  describe('Step 8 – Pay, check-in, check-out', () => {
    it('should pay the booking', async () => {
      const res = await mgrClient.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(totalAmount * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E lead-to-commission — payment',
      });
      expect(res.status).toBeLessThan(300);
      await waitForNats(1000);
      console.log('Payment recorded');
    });

    it('should check-in', async () => {
      const res = await mgrClient.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    'Corporate Guest',
          email:       'ca-guest@e2ecorp.com',
          phone:       '+84902222222',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `CACI${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        checkedInBy:       MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        notes:             'E2E lead-to-commission — check-in',
      });
      expect([200, 201]).toContain(res.status);
      console.log('Checked in');
    });

    it('should check-out (triggers commission)', async () => {
      const res = await mgrClient.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        finalAmount:        Math.ceil(totalAmount * 1.2),
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
        notes:              'E2E lead-to-commission — check-out',
      });
      expect([200, 201]).toContain(res.status);
      console.log('Checked out — waiting for commission events...');
      await waitForNats(5000);
    }, 15000);
  });

  // ── 9. Verify sales commission ──────────────────────────────────────────
  describe('Step 9 – Verify sales commission record', () => {
    it('should have a commission record linked to the sales person', async () => {
      const res = await mgrClient.get('/sales/commission/records', {
        params: {
          hotelId:       HOTEL_ID,
          salesPersonId: SALES_MANAGER_ID,
          page:          1,
          limit:         50,
        },
      });

      expect(res.status).toBe(200);
      const records = res.data?.records ?? res.data?.data ?? [];

      const record = records.find((r: any) => r.bookingId === bookingId);
      expect(record).toBeDefined();

      if (record) {
        console.log('\n=== FULL LIFECYCLE RESULT ===');
        console.log(`Lead: ${leadId} → CA: ${corporateAccountCode} → Booking: ${record.bookingCode}`);
        console.log(`Sales Person: ${record.salesPersonName} (${record.salesPersonId})`);
        console.log(`Commission: ${record.commissionRate}% of ${Number(record.commissionableAmount).toLocaleString()} = ${Number(record.commissionAmount).toLocaleString()} VND`);
        console.log('============================\n');

        expect(record.salesPersonId).toBe(SALES_MANAGER_ID);
        expect(Number(record.commissionRate)).toBeGreaterThan(0);
        expect(Number(record.commissionAmount)).toBeGreaterThan(0);
      }
    });
  });

  // ── 10. Verify lead is still WON with convertedAccountId ────────────────
  describe('Step 10 – Verify lead final state', () => {
    it('lead should be WON with convertedAccountId pointing to CA', async () => {
      const res = await salesClient.get(`/sales/leads/${leadId}`);

      expect(res.status).toBe(200);
      expect(res.data.stage).toBe('WON');
      expect(res.data.convertedAccountId).toBe(corporateAccountId);

      console.log(`Lead final state: stage=${res.data.stage}, convertedAccountId=${res.data.convertedAccountId}`);
    });
  });
});
