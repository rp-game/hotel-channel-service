/**
 * E2E tests: Housekeeping Auto-Task Flow
 *
 * Business flow:
 *   1. Login as hotel manager
 *   2. Create a housekeeping staff member
 *   3. Create a manual cleaning task assigned to that staff
 *   4. Create booking → pay → check-in → check-out
 *      → check-out triggers `automation.guest.checkout` NATS event
 *      → housekeeping-service auto-creates cleaning task for the room
 *   5. Verify auto-created cleaning task (isAutomated=true / eventTriggered=true)
 *   6. Verify automation settings enabled
 *
 * Seed data:
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, 1_200_000 VND/night)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const BASE_RATE        = 1_200_000;
const NIGHTS           = 1;
const ROOM_TOTAL       = BASE_RATE * NIGHTS;

function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }
// Use +2/+3 days (< 7 days) to avoid advance booking discounts
const checkInDate  = new Date(); checkInDate.setDate(checkInDate.getDate() + 2);
const checkOutDate = new Date(checkInDate); checkOutDate.setDate(checkInDate.getDate() + NIGHTS);
const checkInStr   = toDateStr(checkInDate);
const checkOutStr  = toDateStr(checkOutDate);

// ──────────────────────────────────────────────────────────────────────────────
describe('Housekeeping Auto-Task Flow (E2E)', () => {
  let client: AxiosInstance;
  let staffId:      string;
  let manualTaskId: string;
  let bookingId:    string;
  let roomId:       string;
  let seedRoomId:   string; // a real room ID from inventory (for manual task)

  const ts         = Date.now();
  const staffEmail = `hk-staff-${ts}@example.com`;
  const guestEmail = `hk-guest-${ts}@example.com`;
  const guestPhone = `+849${String(ts).slice(-8)}`;

  // ── Setup: login — same pattern as loyalty-member-flow.e2e-spec.ts ─────────
  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email:    MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(res.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;

    // Fetch a real room ID from inventory for the manual task (use index 1 to avoid
    // conflicting with the room auto-assigned to the E2E booking)
    const roomsRes = await client.get('/inventory/rooms', {
      params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, limit: 5 },
    });
    const rooms = roomsRes.data.data ?? [];
    // Pick the last room (least likely to be auto-assigned to a new booking)
    seedRoomId = rooms[rooms.length - 1]?.id ?? rooms[0]?.id;
    expect(seedRoomId).toBeDefined();
  }, 15_000);

  // ── Step 1: Create housekeeping staff ──────────────────────────────────────
  describe('Step 1 – Housekeeping staff & manual task', () => {

    it('1.1 – should create a housekeeping staff member', async () => {
      const res = await client.post('/housekeeping/staff', {
        firstName: 'HK',
        lastName:  `Staff ${ts}`,
        email:     staffEmail,
        phone:     `+8490${String(ts).slice(-7)}`,
        password:  'abc@1234',
        position:  'housekeeping_staff',
        roles:     ['HOUSEKEEPING_STAFF'],
        tenantId:  TENANT_ID,
        hotelId:   HOTEL_ID,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      staffId = data.id;
      expect(staffId).toBeDefined();
      console.log(`  ✓ Staff created: ${staffId}`);
    });

    it('1.2 – should create a manual cleaning task assigned to the staff', async () => {
      const scheduledFor = new Date();
      scheduledFor.setHours(scheduledFor.getHours() + 1);

      const res = await client.post('/housekeeping/cleaning-tasks', {
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        roomId:            seedRoomId,
        assignedToId:      staffId,
        taskType:          'REGULAR_CLEANING',
        priority:          'MEDIUM',
        description:       'Manual E2E cleaning task',
        estimatedDuration: 30,
        scheduledFor:      scheduledFor.toISOString(),
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      manualTaskId = data.id;
      expect(manualTaskId).toBeDefined();
      console.log(`  ✓ Manual task created: ${manualTaskId}`);
    });

    it('1.3 – manual task should be assigned to the staff', async () => {
      const res = await client.get(`/housekeeping/cleaning-tasks/${manualTaskId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      const task = res.data.data ?? res.data;
      const assignedId = task.assignedToId ?? task.assignedTo?.id ?? task.assignedTo;
      expect(assignedId).toBeTruthy();
      console.log(`  ✓ Task status: ${task.status}, assignedTo: ${assignedId}`);
    });
  });

  // ── Step 2: Booking flow — exact same pattern as loyalty-member-flow.e2e-spec.ts ──
  describe('Step 2 – Booking: create → pay → check-in → check-out', () => {

    it('2.1 – should create a booking', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'HK',
          lastName:    `Guest ${ts}`,
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `HK${ts}`,
        },
        bookingDetails: {
          checkInDate:  checkInStr,
          checkOutDate: checkOutStr,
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
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      console.log(`  ✓ Booking created: ${bookingId}`);
    });

    it('2.2 – should pay the booking (offline cash)', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId:  bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: '650e8400-e29b-41d4-a716-446655440052',
        notes:      'HK E2E test payment',
      });
      expect(res.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 1000));
      console.log(`  ✓ Payment recorded (status: ${res.status})`);
    });

    it('2.3 – should check-in the booking', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    `HK Guest ${ts}`,
          email:       guestEmail,
          phone:       guestPhone,
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `HK${ts}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       '650e8400-e29b-41d4-a716-446655440010',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_IN');
      console.log(`  ✓ Checked in: ${data.status}`);
    });

    it('2.4 – should check-out the booking (triggers automation.guest.checkout)', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        bookingId:          bookingId,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       '650e8400-e29b-41d4-a716-446655440010',
        actualCheckOutTime: new Date().toISOString(),
        notes:              'HK E2E checkout',
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CHECKED_OUT');

      // roomId: detail endpoint returns null; use list endpoint which returns roomId correctly
      const listRes = await client.get('/bookings', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, limit: 10 },
      });
      const found = (listRes.data.bookings ?? listRes.data.data ?? []).find((b: any) => b.id === bookingId);
      roomId = found?.roomId;
      expect(roomId).toBeDefined();
      console.log(`  ✓ Checked out, roomId: ${roomId}`);

      // Wait for NATS event propagation: automation.guest.checkout → cleaning task created
      await new Promise(r => setTimeout(r, 3000));
    });
  });

  // ── Step 3: Verify auto-created cleaning task ──────────────────────────────
  describe('Step 3 – Verify auto-created cleaning task after checkout', () => {

    it('3.1 – should find an auto-created cleaning task for the room', async () => {
      const res = await client.get('/housekeeping/cleaning-tasks', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId },
      });

      expect(res.status).toBe(200);
      const body  = res.data.data ?? res.data;
      const tasks: any[] = body.data ?? body.items ?? (Array.isArray(body) ? body : []);

      console.log(`  Found ${tasks.length} task(s) for room ${roomId}`);
      tasks.forEach(t =>
        console.log(`    id=${t.id} type=${t.taskType} status=${t.status} automated=${t.isAutomated} eventTriggered=${t.eventTriggered}`)
      );

      expect(tasks.length).toBeGreaterThanOrEqual(1);

      const autoTask = tasks.find(t => t.isAutomated === true || t.eventTriggered === true);
      expect(autoTask).toBeTruthy();
      console.log(`  ✓ Auto task: id=${autoTask?.id}, type=${autoTask?.taskType}, status=${autoTask?.status}`);
    });

    it('3.2 – auto task should have correct status and fields', async () => {
      const res = await client.get('/housekeeping/cleaning-tasks', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId },
      });

      expect(res.status).toBe(200);
      const body  = res.data.data ?? res.data;
      const tasks: any[] = body.data ?? body.items ?? (Array.isArray(body) ? body : []);

      const autoTask = tasks.find(t => t.isAutomated === true || t.eventTriggered === true);
      expect(autoTask).toBeTruthy();
      expect(['PENDING', 'IN_PROGRESS', 'ASSIGNED']).toContain(autoTask.status);
      expect(autoTask.tenantId ?? autoTask.tenant_id).toBe(TENANT_ID);
      expect(autoTask.hotelId  ?? autoTask.hotel_id).toBe(HOTEL_ID);
      expect(autoTask.roomId   ?? autoTask.room_id).toBe(roomId);
    });

    it('3.3 – automation settings should have checkout automation enabled', async () => {
      const res = await client.get('/housekeeping/automation/settings', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      const settings = res.data.data ?? res.data;
      console.log(`  ✓ automationEnabled=${settings.automationEnabled}, createTaskAfterCheckout=${settings.checkoutAutomation?.createTaskAfterCheckout}`);
      expect(settings.automationEnabled).toBe(true);
      expect(settings.checkoutAutomation?.createTaskAfterCheckout).toBe(true);
    });
  });
});
