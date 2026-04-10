/**
 * E2E tests: Loyalty Member Flow
 *
 * Business flow:
 *   1. Login as hotel manager
 *   2. Booking 1: create → pay → check-in → enroll loyalty → check-out
 *      (check-out triggers booking.completed → points earned)
 *   3. Booking 2: create → pay → check-in → check-out
 *      (member already enrolled, earns more points automatically)
 *   4. Verify CRM customer:
 *      - totalBookings = 2 (incremented at each check-in via booking.checked_in event)
 *      - totalSpend = ROOM_TOTAL * 2 (accumulated via booking.checked_out event)
 *   5. Verify booking history: 2 bookings
 *   6. Verify loyalty transactions: 2 EARN_POINTS transactions (one per checkout)
 *
 * Seed data:
 *   Manager:      manager@grandhotelhanoi.com / abc@1234
 *   TenantId:     550e8400-e29b-41d4-a716-446655440001
 *   HotelId:      550e8400-e29b-41d4-a716-446655440010
 *   RoomTypeId:   650e8400-e29b-41d4-a716-446655440101 (Standard Room, 1_200_000 VND/night)
 *   LoyaltyProg:  850e8400-e29b-41d4-a716-446655440001 (Grand Rewards, earnRate=1, minSpend=1)
 *
 * Points formula (from loyalty seed config):
 *   earnRate = 1, minSpendForEarning = 1
 *   points = Math.floor((bookingAmount / minSpend) * earnRate * tierMultiplier)
 *          = Math.floor(bookingAmount / 1 * 1 * 1)  ← Bronze tier multiplier = 1
 *          = bookingAmount  (i.e. 1 point per 1 VND)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const LOYALTY_PROGRAM_ID = '850e8400-e29b-41d4-a716-446655440001';
// Use < 7 days to avoid advance booking discounts (7-29d = -10%, 30+d = -20%)
const BASE_RATE        = 1_200_000; // VND/night (base rate, no advance discount when <7 days out)
const NIGHTS           = 1;
const ROOM_TOTAL       = BASE_RATE * NIGHTS; // 1_200_000 per booking

// Points formula: earnRate=10, minSpend=1, Bronze tierMultiplier=1
// Seeded Grand Rewards program has earnRate=10 (10 points per 1 VND spent)
const EARN_RATE = 10;
const EXPECTED_POINTS_PER_BOOKING = ROOM_TOTAL * EARN_RATE; // = 12_000_000

function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }

// Use +3/+5 days (< 7 days out) to avoid advance booking discounts
const checkIn1  = new Date(); checkIn1.setDate(checkIn1.getDate() + 3);
const checkOut1 = new Date(checkIn1); checkOut1.setDate(checkIn1.getDate() + NIGHTS);
const checkIn2  = new Date(); checkIn2.setDate(checkIn2.getDate() + 5);
const checkOut2 = new Date(checkIn2); checkOut2.setDate(checkIn2.getDate() + NIGHTS);

const checkIn1Str  = toDateStr(checkIn1);
const checkOut1Str = toDateStr(checkOut1);
const checkIn2Str  = toDateStr(checkIn2);
const checkOut2Str = toDateStr(checkOut2);

// ──────────────────────────────────────────────────────────────────────────────
describe('Loyalty Member Flow (e2e)', () => {
  let client: AxiosInstance;
  let bookingId1:      string;
  let bookingId2:      string;
  let customerId:      string;   // CRM customer UUID (guestId from booking)
  let guestEmail:      string;   // unique email for this test run
  let guestPhone:      string;   // unique phone for this test run
  let loyaltyMemberId: string;

  // ── Setup: login ────────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(res.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;

    // Unique email + phone so this guest doesn't conflict with other test runs (lookup by phone fallback)
    const ts = Date.now();
    guestEmail = `loyalty-e2e-${ts}@example.com`;
    guestPhone = `+849${String(ts).slice(-8)}`; // unique 10-digit phone
  }, 15_000);

  // ── Booking 1 ───────────────────────────────────────────────────────────────
  describe('Booking 1 – create → pay → check-in → enroll loyalty → check-out', () => {

    it('Step 1.1 – should create booking 1', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Loyalty',
          lastName:    'E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `LYL${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn1Str,
          checkOutDate: checkOut1Str,
          bookingType:  'OVERNIGHT',
          totalAmount:  ROOM_TOTAL,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    '650e8400-e29b-41d4-a716-446655440010',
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
      bookingId1  = res.data.bookingId ?? res.data.id;
      customerId  = res.data.guestId;
      expect(bookingId1).toBeDefined();
      expect(customerId).toBeDefined();
      console.log(`  ✓ Booking 1 created: ${bookingId1}, customerId: ${customerId}`);
    });

    it('Step 1.2 – should pay booking 1 (offline cash)', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId:  bookingId1,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: '650e8400-e29b-41d4-a716-446655440052',
        notes:      'Loyalty E2E test payment 1',
      });
      expect(res.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 1000));
      console.log(`  ✓ Payment 1 recorded (status: ${res.status})`);
    });

    it('Step 1.3 – should check-in booking 1', async () => {
      const res = await client.post(`/bookings/${bookingId1}/check-in`, {
        primaryGuest: {
          fullName:    'Loyalty E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `LYL${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       '650e8400-e29b-41d4-a716-446655440010',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_IN');

      // CRM customer is created asynchronously via booking.checked_in NATS event — retry up to 5s
      for (let attempt = 0; attempt < 5; attempt++) {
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
      console.log(`  ✓ Checked in: ${data.status}, CRM customerId: ${customerId}`);
    });

    it('Step 1.4 – should enroll guest in loyalty program', async () => {
      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-members`,
        {
          programId:  LOYALTY_PROGRAM_ID,
          customerId: customerId,
        },
      );

      expect([200, 201]).toContain(res.status);
      loyaltyMemberId = res.data.id;
      expect(loyaltyMemberId).toBeDefined();
      console.log(`  ✓ Loyalty member enrolled: ${loyaltyMemberId}`);
    });

    it('Step 1.5 – should check-out booking 1 (triggers points award)', async () => {
      const res = await client.post(`/bookings/${bookingId1}/check-out`, {
        bookingId:          bookingId1,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       '650e8400-e29b-41d4-a716-446655440010',
        actualCheckOutTime: new Date().toISOString(),
        notes:              'Loyalty E2E checkout 1',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_OUT');
      // Allow NATS events to propagate (booking.checked_out → totalSpent, booking.completed → points)
      await new Promise(r => setTimeout(r, 2000));
      console.log(`  ✓ Checked out: ${data.status}`);
    });

    it('Step 1.6 – loyalty transaction should be created after checkout 1', async () => {
      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/customers/${customerId}/loyalty-transactions?page=1&limit=10`,
      );
      expect(res.status).toBe(200);
      const transactions: any[] = res.data.transactions ?? [];
      expect(transactions.length).toBeGreaterThanOrEqual(1);

      const earnTx = transactions.find((t: any) => t.transactionType === 'EARN_POINTS');
      expect(earnTx).toBeDefined();
      expect(Number(earnTx.pointsChanged)).toBe(EXPECTED_POINTS_PER_BOOKING);
      console.log(`  ✓ Points earned after booking 1: ${earnTx.pointsChanged}`);
    });
  });

  // ── Booking 2 ───────────────────────────────────────────────────────────────
  describe('Booking 2 – same guest, create → pay → check-in → check-out', () => {

    it('Step 2.1 – should create booking 2 for same guest', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Loyalty',
          lastName:    'E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `LYL2-${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:  checkIn2Str,
          checkOutDate: checkOut2Str,
          bookingType:  'OVERNIGHT',
          totalAmount:  ROOM_TOTAL,
          currency:     'VND',
          source:       'DIRECT',
          createdBy:    '650e8400-e29b-41d4-a716-446655440010',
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
      // Verify same customerId (same email should resolve same CRM guest)
      console.log(`  ✓ Booking 2 created: ${bookingId2}, guestId: ${res.data.guestId}`);
    });

    it('Step 2.2 – should pay booking 2', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId:  bookingId2,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: '650e8400-e29b-41d4-a716-446655440052',
        notes:      'Loyalty E2E test payment 2',
      });
      expect(res.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 1000));
      console.log(`  ✓ Payment 2 recorded (status: ${res.status})`);
    });

    it('Step 2.3 – should check-in booking 2', async () => {
      const res = await client.post(`/bookings/${bookingId2}/check-in`, {
        primaryGuest: {
          fullName:    'Loyalty E2E Guest',
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `LYL2-${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       '650e8400-e29b-41d4-a716-446655440010',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_IN');
      console.log(`  ✓ Checked in booking 2`);
    });

    it('Step 2.4 – should check-out booking 2', async () => {
      const res = await client.post(`/bookings/${bookingId2}/check-out`, {
        bookingId:          bookingId2,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       '650e8400-e29b-41d4-a716-446655440010',
        actualCheckOutTime: new Date().toISOString(),
        notes:              'Loyalty E2E checkout 2',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_OUT');
      await new Promise(r => setTimeout(r, 2000));
      console.log(`  ✓ Checked out booking 2`);
    });
  });

  // ── Final Verification ──────────────────────────────────────────────────────
  describe('Final verification – spending, booking history, loyalty points', () => {
    let crmCustomer: any;
    let bookingHistory: any;
    let loyaltyTransactions: any[];

    beforeAll(async () => {
      // Fetch all final state in parallel
      const [customerRes, bookingsRes, loyaltyRes] = await Promise.all([
        client.get(`/crm/tenants/${TENANT_ID}/customers/${customerId}`),
        client.get(`/crm/tenants/${TENANT_ID}/customers/${customerId}/bookings?page=1&limit=100`),
        client.get(`/crm/tenants/${TENANT_ID}/customers/${customerId}/loyalty-transactions?page=1&limit=100`),
      ]);

      expect(customerRes.status).toBe(200);
      expect(bookingsRes.status).toBe(200);
      expect(loyaltyRes.status).toBe(200);

      crmCustomer        = customerRes.data;
      bookingHistory     = bookingsRes.data;
      loyaltyTransactions = loyaltyRes.data.transactions ?? [];
    }, 10_000);

    it('totalBookings should be 2', () => {
      // totalBookings is incremented on booking.checked_in event (once per check-in)
      expect(Number(crmCustomer.totalBookings)).toBe(2);
      console.log(`  ✓ totalBookings: ${crmCustomer.totalBookings}`);
    });

    it('totalSpend should equal 2 bookings combined', () => {
      // totalSpent is accumulated via booking.checked_out event (finalAmount per checkout)
      const expectedSpend = ROOM_TOTAL * 2; // 2_400_000
      expect(Number(crmCustomer.totalSpent)).toBe(expectedSpend);
      console.log(`  ✓ totalSpent: ${Number(crmCustomer.totalSpent).toLocaleString()} VND (expected: ${expectedSpend.toLocaleString()})`);
    });

    it('booking history should contain 2 bookings', () => {
      const bookings: any[] = bookingHistory.data ?? [];
      expect(bookingHistory.total).toBe(2);
      expect(bookings.length).toBe(2);

      const codes = bookings.map((b: any) => b.bookingCode);
      console.log(`  ✓ Booking history (${bookings.length} items): ${codes.join(', ')}`);
    });

    it('booking history should have both bookings as CHECKED_OUT', () => {
      const bookings: any[] = bookingHistory.data ?? [];
      for (const b of bookings) {
        expect(b.status).toBe('CHECKED_OUT');
      }
      console.log(`  ✓ All bookings status = CHECKED_OUT`);
    });

    it('should have 2 EARN_POINTS loyalty transactions (one per checkout)', () => {
      const earnTxs = loyaltyTransactions.filter((t: any) => t.transactionType === 'EARN_POINTS');
      expect(earnTxs.length).toBe(2);
      console.log(`  ✓ Loyalty EARN_POINTS transactions: ${earnTxs.length}`);
    });

    it('each EARN_POINTS transaction should award correct points', () => {
      const earnTxs = loyaltyTransactions.filter((t: any) => t.transactionType === 'EARN_POINTS');
      // Sort by referenceId to match booking order
      const tx1 = earnTxs.find((t: any) => t.referenceId === bookingId1);
      const tx2 = earnTxs.find((t: any) => t.referenceId === bookingId2);
      // Booking 1: base points (Bronze tier, multiplier=1)
      expect(Number(tx1?.pointsChanged)).toBe(EXPECTED_POINTS_PER_BOOKING);
      // Booking 2: >= base points (member may have advanced tier after booking 1)
      expect(Number(tx2?.pointsChanged)).toBeGreaterThanOrEqual(EXPECTED_POINTS_PER_BOOKING);
      console.log(`  ✓ Points tx1: +${tx1?.pointsChanged}, tx2: +${tx2?.pointsChanged} (booking ref: ${tx1?.referenceId}, ${tx2?.referenceId})`);
    });

    it('total points balance should be >= 2× expected points', () => {
      const earnTxs = loyaltyTransactions.filter((t: any) => t.transactionType === 'EARN_POINTS');
      const totalPointsFromTx = earnTxs.reduce((sum: number, t: any) => sum + Number(t.pointsChanged), 0);
      // Total >= 2× because tier advancement may yield higher multiplier on booking 2
      expect(totalPointsFromTx).toBeGreaterThanOrEqual(EXPECTED_POINTS_PER_BOOKING * 2);
      console.log(`  ✓ Total points earned: ${totalPointsFromTx.toLocaleString()} (expected >= ${(EXPECTED_POINTS_PER_BOOKING * 2).toLocaleString()})`);
    });

    it('loyalty transactions should reference the correct bookings', () => {
      const earnTxs = loyaltyTransactions.filter((t: any) => t.transactionType === 'EARN_POINTS');
      const refIds = earnTxs.map((t: any) => t.referenceId);
      expect(refIds).toContain(bookingId1);
      expect(refIds).toContain(bookingId2);
      console.log(`  ✓ Transactions reference bookingId1 and bookingId2`);
    });
  });
});
