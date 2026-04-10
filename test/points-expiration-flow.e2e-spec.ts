/**
 * E2E Test: Points Expiration Flow
 *
 * Business flow:
 *   1. Create a new loyalty program with short expiration (1 month) so records appear in "expiring soon"
 *   2. Booking 1: create → offline payment → check-in → enroll loyalty member → check-out
 *      (check-out triggers booking.completed → EARN_POINTS transaction)
 *   3. Booking 2: create → offline payment → check-in → check-out
 *      (member already enrolled, earns more points automatically)
 *   4. Manually trigger POST /crm/points-expiration/tenants/:tenantId/jobs/sync
 *      → scheduler generates points_expiration records from EARN_POINTS transactions
 *   5. GET /crm/points-expiration/tenants/:tenantId/members?daysUntilExpiration=60
 *      → verify member appears in expiring list
 *
 * Seed data:
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, 1_200_000 VND/night)
 *
 * Why 1-month validity?
 *   points_validity_period = 1 (month) → expiration_date = transaction_date + 1 month
 *   Query with daysUntilExpiration = 60 days → expiration within 60 days → member appears
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const BASE_RATE        = 1_200_000; // VND/night
const NIGHTS           = 1;
const ROOM_TOTAL       = BASE_RATE * NIGHTS;

// Loyalty program with 1-month validity so points expire within 60 days
const PROGRAM_NAME     = `E2E Expiration Test Program ${Date.now()}`;
const VALIDITY_MONTHS  = 1;
// daysUntilExpiration window must cover 1 month → use 60 days to be safe
const EXPIRY_WINDOW_DAYS = 60;

function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }

// Use +3/+5 days to avoid advance booking discount (< 7 days = no discount)
const checkIn1  = new Date(); checkIn1.setDate(checkIn1.getDate() + 3);
const checkOut1 = new Date(checkIn1); checkOut1.setDate(checkIn1.getDate() + NIGHTS);
const checkIn2  = new Date(); checkIn2.setDate(checkIn2.getDate() + 5);
const checkOut2 = new Date(checkIn2); checkOut2.setDate(checkIn2.getDate() + NIGHTS);

// ──────────────────────────────────────────────────────────────────────────────
describe('Points Expiration Flow (e2e)', () => {
  let client: AxiosInstance;
  let programId:       string;
  let bookingId1:      string;
  let bookingId2:      string;
  let customerId:      string;
  let loyaltyMemberId: string;
  let guestEmail:      string;
  let guestPhone:      string;

  // ── Setup: login ────────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(res.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;

    const ts  = Date.now();
    guestEmail = `expiry-e2e-${ts}@example.com`;
    guestPhone = `+849${String(ts).slice(-8)}`;
  }, 15_000);

  // ── Step 1: Create loyalty program with short expiration ─────────────────────
  describe('Step 1 – Create loyalty program with 1-month points validity', () => {
    it('should create a new loyalty program', async () => {
      const res = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs`, {
        name: PROGRAM_NAME,
        description: 'E2E test: short-validity program for expiration flow testing',
        isActive: true,
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        pointsValidityPeriod: VALIDITY_MONTHS, // 1 month → points expire quickly
        earningRules: {
          earnRate: 1,
          minSpendForEarning: 1,
        },
        redemptionRules: {
          pointsPerVnd: 100,
        },
      });

      expect([200, 201]).toContain(res.status);
      programId = res.data.id ?? res.data.programId;
      expect(programId).toBeDefined();
      console.log(`  ✓ Loyalty program created: ${programId} (validity: ${VALIDITY_MONTHS} month)`);
    });
  });

  // ── Booking 1: create → pay → check-in → enroll → check-out ─────────────────
  describe('Booking 1 – create → pay → check-in → enroll loyalty → check-out', () => {
    it('Step 2.1 – should create booking 1', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Expiry',
          lastName:    'E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `EXP${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  toDateStr(checkIn1),
          checkOutDate: toDateStr(checkOut1),
          bookingType:  'OVERNIGHT',
          totalAmount:  ROOM_TOTAL,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    MANAGER_USER_ID,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: 'Standard Room',
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   1,
            childCount:   0,
            totalUnits:   NIGHTS,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
      });

      expect(res.status).toBe(201);
      bookingId1 = res.data.bookingId ?? res.data.id;
      customerId = res.data.guestId;
      expect(bookingId1).toBeDefined();
      expect(customerId).toBeDefined();
      console.log(`  ✓ Booking 1 created: ${bookingId1}, customerId: ${customerId}`);
    });

    it('Step 2.2 – should pay booking 1 (offline cash)', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId:  bookingId1,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'Expiration E2E payment 1',
      });
      expect(res.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 1000));
      console.log(`  ✓ Payment 1 recorded`);
    });

    it('Step 2.3 – should check-in booking 1', async () => {
      const res = await client.post(`/bookings/${bookingId1}/check-in`, {
        primaryGuest: {
          fullName:    'Expiry E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `EXP${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       MANAGER_USER_ID,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_IN');

      // CRM customer created asynchronously via booking.checked_in NATS event
      for (let i = 0; i < 5; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const crmRes = await client.get(
          `/crm/tenants/${TENANT_ID}/customers/search?email=${encodeURIComponent(guestEmail)}`,
        );
        if (crmRes.status === 200 && crmRes.data.data?.[0]?.id) {
          customerId = crmRes.data.data[0].id;
          break;
        }
      }
      expect(customerId).toBeDefined();
      console.log(`  ✓ Checked in, CRM customerId: ${customerId}`);
    });

    it('Step 2.4 – should enroll guest in the new loyalty program', async () => {
      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-members`,
        { programId, customerId },
      );
      expect([200, 201]).toContain(res.status);
      loyaltyMemberId = res.data.id;
      expect(loyaltyMemberId).toBeDefined();
      console.log(`  ✓ Enrolled loyalty member: ${loyaltyMemberId}`);
    });

    it('Step 2.5 – should check-out booking 1 (triggers EARN_POINTS)', async () => {
      const res = await client.post(`/bookings/${bookingId1}/check-out`, {
        bookingId:          bookingId1,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
        actualCheckOutTime: new Date().toISOString(),
        notes:              'Expiration E2E checkout 1',
      });
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_OUT');
      // Wait for booking.completed NATS event → points awarded
      await new Promise(r => setTimeout(r, 2000));
      console.log(`  ✓ Checked out booking 1`);
    });

    it('Step 2.6 – should have EARN_POINTS transaction after checkout 1', async () => {
      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/customers/${customerId}/loyalty-transactions?page=1&limit=10`,
      );
      expect(res.status).toBe(200);
      const txs: any[] = res.data.transactions ?? [];
      const earnTx = txs.find((t: any) => t.transactionType === 'EARN_POINTS');
      expect(earnTx).toBeDefined();
      console.log(`  ✓ Points earned: ${earnTx.pointsChanged}`);
    });
  });

  // ── Booking 2: create → pay → check-in → check-out ──────────────────────────
  describe('Booking 2 – same guest, create → pay → check-in → check-out', () => {
    it('Step 3.1 – should create booking 2', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Expiry',
          lastName:    'E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `EXP2-${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  toDateStr(checkIn2),
          checkOutDate: toDateStr(checkOut2),
          bookingType:  'OVERNIGHT',
          totalAmount:  ROOM_TOTAL,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    MANAGER_USER_ID,
          rooms: [{
            roomTypeId:   ROOM_TYPE_ID,
            roomTypeName: 'Standard Room',
            quantity:     1,
            pricePerUnit: BASE_RATE,
            adultCount:   1,
            childCount:   0,
            totalUnits:   NIGHTS,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
      });

      expect(res.status).toBe(201);
      bookingId2 = res.data.bookingId ?? res.data.id;
      expect(bookingId2).toBeDefined();
      console.log(`  ✓ Booking 2 created: ${bookingId2}`);
    });

    it('Step 3.2 – should pay booking 2', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId:  bookingId2,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'Expiration E2E payment 2',
      });
      expect(res.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 1000));
      console.log(`  ✓ Payment 2 recorded`);
    });

    it('Step 3.3 – should check-in booking 2', async () => {
      const res = await client.post(`/bookings/${bookingId2}/check-in`, {
        primaryGuest: {
          fullName:    'Expiry E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `EXP2-${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       MANAGER_USER_ID,
      });
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_IN');
      console.log(`  ✓ Checked in booking 2`);
    });

    it('Step 3.4 – should check-out booking 2 (triggers second EARN_POINTS)', async () => {
      const res = await client.post(`/bookings/${bookingId2}/check-out`, {
        bookingId:          bookingId2,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
        actualCheckOutTime: new Date().toISOString(),
        notes:              'Expiration E2E checkout 2',
      });
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_OUT');
      await new Promise(r => setTimeout(r, 2000));
      console.log(`  ✓ Checked out booking 2`);
    });

    it('Step 3.5 – should have 2 EARN_POINTS transactions total', async () => {
      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/customers/${customerId}/loyalty-transactions?page=1&limit=20`,
      );
      expect(res.status).toBe(200);
      const txs: any[] = res.data.transactions ?? [];
      const earnTxs = txs.filter((t: any) => t.transactionType === 'EARN_POINTS');
      expect(earnTxs.length).toBeGreaterThanOrEqual(2);
      console.log(`  ✓ Total EARN_POINTS transactions: ${earnTxs.length}`);
    });
  });

  // ── Step 4: Trigger sync job ─────────────────────────────────────────────────
  describe('Step 4 – Trigger expiration sync job', () => {
    it('should call POST /jobs/sync and return created/skipped counts', async () => {
      const res = await client.post(
        `/crm/points-expiration/tenants/${TENANT_ID}/jobs/sync`,
      );

      expect([200, 201]).toContain(res.status);
      const data = res.data?.data ?? res.data;
      expect(typeof data.created).toBe('number');
      expect(typeof data.skipped).toBe('number');
      // At least 1 record created — bootstrap may have already picked up some transactions
      expect(data.created + data.skipped).toBeGreaterThanOrEqual(1);
      console.log(`  ✓ Sync result: created=${data.created}, skipped=${data.skipped}`);
    });
  });

  // ── Step 5: Verify member appears in expiring list ───────────────────────────
  describe('Step 5 – Verify member appears in expiring points list', () => {
    it('should find the enrolled member in the expiring points list', async () => {
      const res = await client.get(
        `/crm/points-expiration/tenants/${TENANT_ID}/members`,
        {
          params: {
            daysUntilExpiration: EXPIRY_WINDOW_DAYS,
            limit: 50,
            offset: 0,
          },
        },
      );

      expect(res.status).toBe(200);
      const body = res.data?.data ?? res.data;
      const members: any[] = body.members ?? [];

      expect(members.length).toBeGreaterThan(0);
      console.log(`  ✓ Total members with expiring points: ${body.total ?? members.length}`);

      // The member enrolled in our test program should appear
      const found = members.find(
        (m: any) => m.memberId === loyaltyMemberId || m.customerId === customerId,
      );
      expect(found).toBeDefined();
      console.log(`  ✓ Test member found: memberId=${found.memberId}, pointsToExpire=${found.pointsToExpire}, daysUntilExpiration=${found.daysUntilExpiration}`);
    });

    it('should have correct expiration window (within 1 month)', async () => {
      const res = await client.get(
        `/crm/points-expiration/tenants/${TENANT_ID}/members`,
        { params: { daysUntilExpiration: EXPIRY_WINDOW_DAYS, limit: 50, offset: 0 } },
      );

      const body = res.data?.data ?? res.data;
      const members: any[] = body.members ?? [];
      const found = members.find(
        (m: any) => m.memberId === loyaltyMemberId || m.customerId === customerId,
      );
      expect(found).toBeDefined();

      // daysUntilExpiration should be <= VALIDITY_MONTHS * 31 days
      const maxExpectedDays = VALIDITY_MONTHS * 31;
      expect(Number(found.daysUntilExpiration)).toBeLessThanOrEqual(maxExpectedDays);
      expect(Number(found.pointsToExpire)).toBeGreaterThan(0);
      console.log(`  ✓ Days until expiration: ${found.daysUntilExpiration} (≤ ${maxExpectedDays})`);
      console.log(`  ✓ Points to expire: ${found.pointsToExpire}`);
    });
  });
});
