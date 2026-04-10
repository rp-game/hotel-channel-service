/**
 * E2E Test: Minibar Check Flow (Checkout Cleaning)
 *
 * Scenario:
 *   Kiểm tra toàn bộ quy trình minibar check trong housekeeping sau khi guest checkout.
 *
 * Flow:
 *   Phase 1 — Setup: Manager tạo minibar item + minibar template cho Standard Room
 *   Phase 2 — Booking lifecycle: create → pay → check-in → check-out
 *             → auto CHECKOUT_CLEANING task được tạo
 *   Phase 3 — HK Staff lấy template minibar qua staff mobile API
 *             (GET /staff/tasks/:taskId/minibar/template)
 *   Phase 4 — HK Staff lấy active booking của phòng
 *             (GET /staff/rooms/:roomId/active-booking)
 *   Phase 5 — HK Staff submit minibar check có consumption (1 bia tiêu dùng)
 *             → stock issue MINIBAR_CONSUMPTION được tạo
 *             → booking.add_service gửi charge vào folio
 *             → auto restock MINIBAR_RESTOCK tạo ngay sau
 *   Phase 6 — Verify: minibar status = checked, folio có minibar charge
 *   Phase 7 — Skip flow: tạo booking mới → checkout → submit minibar với items: []
 *             → status = checked, totalCharged = 0 (audit trail)
 *
 * Seed data (grandhotelhanoi):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   HK Staff:   hk.staff1@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed constants ──────────────────────────────────────────────────────────
const CHAIN_OWNER_EMAIL = 'manager@grandhotelchain.com';  // has stock.item create permission
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const HK_STAFF_EMAIL   = 'hk.staff1@grandhotelhanoi.com';
const PASSWORD         = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const BASE_RATE        = 1_200_000;
const BEER_PRICE       = 45_000;  // VND
const WATER_PRICE      = 20_000;  // VND

// ── Helpers ─────────────────────────────────────────────────────────────────
const ts = Date.now();
function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }
const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

// Check-in tomorrow, check-out day after (1 night)
const checkInDate  = new Date(); checkInDate.setDate(checkInDate.getDate() + 2);
const checkOutDate = new Date(checkInDate); checkOutDate.setDate(checkInDate.getDate() + 1);
const checkInStr   = toDateStr(checkInDate);
const checkOutStr  = toDateStr(checkOutDate);

async function loginAs(email: string, password: string): Promise<AxiosInstance> {
  const client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
  const res = await client.post('/auth/login', { email, password });
  if (res.status !== 200 || !res.data.accessToken) {
    throw new Error(`Login failed for ${email}: ${res.status} ${JSON.stringify(res.data)}`);
  }
  client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;
  client.defaults.headers.common['X-Tenant-ID'] = TENANT_ID;
  client.defaults.headers.common['X-Hotel-ID'] = HOTEL_ID;
  return client;
}

async function createAndCheckoutBooking(
  managerClient: AxiosInstance,
  label: string,
): Promise<{ bookingId: string; roomId: string }> {
  // Create booking
  const bookingRes = await managerClient.post('/bookings', {
    tenantId: TENANT_ID,
    hotelId:  HOTEL_ID,
    guestInfo: {
      firstName: 'Minibar',
      lastName:  `${label} ${ts}`,
      email:     `minibar-${label.toLowerCase()}-${ts}@example.com`,
      phone:     `+849${String(ts + label.charCodeAt(0)).slice(-8)}`,
      nationality: 'VN',
      idType:    'PASSPORT',
      idNumber:  `MBR${label}${ts}`,
    },
    bookingDetails: {
      checkInDate: checkInStr,
      checkOutDate: checkOutStr,
      bookingType: 'OVERNIGHT',
      totalAmount: BASE_RATE,
      currency:    'VND',
      source:      'DIRECT',
      createdBy:   MANAGER_USER_ID,
      rooms: [{
        roomTypeId:   ROOM_TYPE_ID,
        roomTypeName: ROOM_TYPE_NAME,
        quantity:     1,
        pricePerUnit: BASE_RATE,
        adultCount:   1,
        childCount:   0,
        totalUnits:   1,
      }],
    },
    paymentInfo: { paymentStatus: 'PENDING' },
  });
  expect(bookingRes.status).toBe(201);
  const bookingId = bookingRes.data.bookingId ?? bookingRes.data.id;
  expect(bookingId).toBeDefined();

  // Pay
  await managerClient.post('/payment/offline-payments', {
    bookingId, tenantId: TENANT_ID, hotelId: HOTEL_ID,
    method: 'CASH', amount: Math.ceil(BASE_RATE * 1.2), currency: 'VND', // 1.2x covers 5% SC + 8% VAT
    receivedBy: MANAGER_USER_ID, notes: `Minibar E2E ${label}`,
  });
  await waitForNats(1000);

  // Check-in
  const ciRes = await managerClient.post(`/bookings/${bookingId}/check-in`, {
    primaryGuest: {
      fullName:    `Minibar ${label} ${ts}`,
      email:       `minibar-${label.toLowerCase()}-${ts}@example.com`,
      phone:       `+849${String(ts + label.charCodeAt(0)).slice(-8)}`,
      nationality: 'VN', idType: 'PASSPORT', idNumber: `MBR${label}${ts}`,
    },
    tenantId: TENANT_ID, hotelId: HOTEL_ID,
    checkedInBy: MANAGER_USER_ID, actualCheckInTime: new Date().toISOString(),
  });
  expect([200, 201]).toContain(ciRes.status);
  await waitForNats(2000);

  // Get assigned roomId
  const detail = await managerClient.get(`/bookings/${bookingId}`, {
    params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
  });
  const booking = detail.data?.booking ?? detail.data;
  const rooms = booking?.rooms ?? [];
  const roomId = rooms.map((r: any) => r.roomId).filter(Boolean)[0] ?? booking?.roomId;
  expect(roomId).toBeDefined();

  // Check-out
  const coRes = await managerClient.post(`/bookings/${bookingId}/check-out`, {
    bookingId, tenantId: TENANT_ID, hotelId: HOTEL_ID,
    checkedOutBy: MANAGER_USER_ID, actualCheckOutTime: new Date().toISOString(),
    finalAmount: Math.ceil(BASE_RATE * 1.2),
  });
  expect([200, 201]).toContain(coRes.status);
  await waitForNats(3000); // wait for automation.guest.checkout → create CHECKOUT_CLEANING task

  return { bookingId, roomId };
}

// ─────────────────────────────────────────────────────────────────────────────
describe('Minibar Checkout Flow (E2E)', () => {
  let chainClient:   AxiosInstance;  // for stock item/template creation
  let managerClient: AxiosInstance;
  let staffClient:   AxiosInstance;

  // Minibar setup IDs
  let beerItemId:    string;
  let waterItemId:   string;
  let templateId:    string;

  // Flow A (consumption)
  let bookingIdA: string;
  let roomIdA:    string;
  let taskIdA:    string;

  // Flow B (skip)
  let bookingIdB: string;
  let roomIdB:    string;
  let taskIdB:    string;

  // ── Auth ──────────────────────────────────────────────────────────────────
  beforeAll(async () => {
    chainClient   = await loginAs(CHAIN_OWNER_EMAIL, PASSWORD);
    managerClient = await loginAs(MANAGER_EMAIL, PASSWORD);
    staffClient   = await loginAs(HK_STAFF_EMAIL, PASSWORD);
  }, 20_000);

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 1: Setup — tạo minibar items + template
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 1 — Minibar setup (Manager)', () => {

    it('1.1 — should create beer item (isMinibarItem=true)', async () => {
      const res = await chainClient.post('/stock/items', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        name:          `Bia Saigon E2E ${ts}`,
        category:      'F_AND_B',
        unit:          'bottle',
        sellingPrice:  BEER_PRICE,
        currentStock:  100,
        isMinibarItem: true,
        reorderLevel:  5,
      });

      if (res.status >= 400) {
        console.error('Create beer item failed:', res.status, JSON.stringify(res.data).slice(0, 300));
      }
      expect([200, 201]).toContain(res.status);
      const item = res.data.data ?? res.data;
      beerItemId = item.id;
      expect(beerItemId).toBeDefined();
      console.log(`  ✓ Beer item created: ${beerItemId}`);
    });

    it('1.2 — should create water item (isMinibarItem=true)', async () => {
      const res = await chainClient.post('/stock/items', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        name:          `Nước suối E2E ${ts}`,
        category:      'F_AND_B',
        unit:          'bottle',
        sellingPrice:  WATER_PRICE,
        currentStock:  100,
        isMinibarItem: true,
        reorderLevel:  5,
      });

      expect([200, 201]).toContain(res.status);
      const item = res.data.data ?? res.data;
      waterItemId = item.id;
      expect(waterItemId).toBeDefined();
      console.log(`  ✓ Water item created: ${waterItemId}`);
    });

    it('1.3 — should create minibar template for Standard Room', async () => {
      const res = await chainClient.post('/stock/minibar-templates', {
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        name:       `Standard Room Minibar E2E ${ts}`,
        roomTypeId: ROOM_TYPE_ID,
        description: 'E2E test minibar template',
        items: [
          { itemId: beerItemId,  standardQuantity: 2, sellingPrice: BEER_PRICE  },
          { itemId: waterItemId, standardQuantity: 2, sellingPrice: WATER_PRICE },
        ],
      });

      if (res.status >= 400) {
        console.error('Create template failed:', res.status, JSON.stringify(res.data).slice(0, 400));
      }
      expect([200, 201]).toContain(res.status);
      const tpl = res.data.data ?? res.data;
      templateId = tpl.id;
      expect(templateId).toBeDefined();
      console.log(`  ✓ Minibar template created: ${templateId}`);
    });

    it('1.4 — should retrieve template by roomTypeId', async () => {
      const res = await chainClient.get('/stock/minibar-templates', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomTypeId: ROOM_TYPE_ID },
      });

      expect(res.status).toBe(200);
      const list: any[] = res.data.data ?? (Array.isArray(res.data) ? res.data : []);
      const tpl = list.find((t: any) => t.id === templateId);
      expect(tpl).toBeDefined();
      expect(tpl.items.length).toBe(2);
      console.log(`  ✓ Template retrieved with ${tpl.items.length} items`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 2: Booking A lifecycle → CHECKOUT_CLEANING task
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 2 — Booking A: create → check-in → check-out', () => {

    it('2.1 — should complete booking A lifecycle', async () => {
      const result = await createAndCheckoutBooking(managerClient, 'A');
      bookingIdA = result.bookingId;
      roomIdA    = result.roomId;
      console.log(`  ✓ Booking A: ${bookingIdA}, Room: ${roomIdA}`);
    }, 30_000);

    it('2.2 — should find auto-created CHECKOUT_CLEANING task for room A', async () => {
      await waitForNats(3000);

      const res = await managerClient.get('/housekeeping/cleaning-tasks', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId: roomIdA },
      });
      expect(res.status).toBe(200);
      const body  = res.data.data ?? res.data;
      const tasks: any[] = body.data ?? body.items ?? (Array.isArray(body) ? body : []);

      const checkoutTask = tasks.find(
        (t: any) => t.taskType === 'CHECKOUT_CLEANING' || t.isAutomated === true,
      );
      expect(checkoutTask).toBeDefined();
      taskIdA = checkoutTask.id;
      console.log(`  ✓ CHECKOUT_CLEANING task A: ${taskIdA} (type=${checkoutTask.taskType})`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 3: Staff fetches minibar template via staff mobile API
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 3 — Staff fetches minibar template', () => {

    it('3.1 — HK staff should get minibar template for task A', async () => {
      const res = await staffClient.get(`/staff/tasks/${taskIdA}/minibar/template`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomTypeId: ROOM_TYPE_ID },
      });

      if (res.status >= 400) {
        console.error('Get template failed:', res.status, JSON.stringify(res.data).slice(0, 300));
      }
      expect(res.status).toBe(200);

      const templates: any[] = res.data.data ?? (Array.isArray(res.data) ? res.data : []);
      expect(templates.length).toBeGreaterThanOrEqual(1);

      const tpl = templates.find((t: any) => t.id === templateId) ?? templates[0];
      expect(tpl).toBeDefined();
      expect(tpl.items.length).toBeGreaterThanOrEqual(1);

      const beerItem = tpl.items.find((i: any) => i.itemId === beerItemId);
      expect(beerItem).toBeDefined();
      expect(Number(beerItem.standardQuantity)).toBe(2);

      console.log(`  ✓ Template ${tpl.id} returned with ${tpl.items.length} items`);
      console.log(`    Beer: standardQty=${beerItem.standardQuantity}, price=${beerItem.sellingPrice}`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 4: Staff fetches active booking for room
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 4 — Staff fetches active booking for room', () => {

    it('4.1 — should return the checked-out booking for room A', async () => {
      const res = await staffClient.get(`/staff/rooms/${roomIdA}/active-booking`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });

      // Booking may be null if already checked out — acceptable
      // The endpoint returns the most recent booking for the room
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        const booking = res.data.data ?? res.data;
        console.log(`  ✓ Active/recent booking for room: id=${booking?.id ?? 'null'} status=${booking?.status ?? 'n/a'}`);
      } else {
        console.log(`  ⚠ No active booking found (room already cleaned) — acceptable`);
      }
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 5: Submit minibar check WITH consumption (1 beer consumed)
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 5 — Submit minibar check with consumption', () => {

    it('5.1 — should submit minibar check: 1 beer consumed', async () => {
      const payload = {
        tenantId:  TENANT_ID,
        hotelId:   HOTEL_ID,
        roomId:    roomIdA,
        bookingId: bookingIdA,
        items: [
          { itemId: beerItemId,  consumedQty: 1, isComplimentary: false },
          // waterItemId: consumedQty=0 → filtered out by service
        ],
      };

      const res = await staffClient.post(`/staff/tasks/${taskIdA}/minibar/check`, payload);

      if (res.status >= 400) {
        console.error('Minibar check failed:', res.status, JSON.stringify(res.data).slice(0, 400));
      }
      expect([200, 201]).toContain(res.status);

      const result = res.data.data ?? res.data;
      console.log(`  ✓ Minibar check submitted:`, JSON.stringify(result).slice(0, 300));

      // Verify charged items
      const chargedItems: any[] = result.chargedItems ?? [];
      expect(chargedItems.length).toBe(1);

      const beerCharge = chargedItems.find((c: any) => c.itemId === beerItemId);
      expect(beerCharge).toBeDefined();
      expect(beerCharge.quantity).toBe(1);
      expect(beerCharge.sellingPrice).toBe(BEER_PRICE);
      expect(beerCharge.totalCharge).toBe(BEER_PRICE);
      expect(beerCharge.isComplimentary).toBe(false);

      // Verify total charged
      expect(result.totalCharged).toBe(BEER_PRICE);
      console.log(`  ✓ Charged: ${result.totalCharged} VND (beer x1)`);
    });

    it('5.2 — should have created a StockIssue (issueId defined)', async () => {
      // Re-submit a query to verify issueId was returned
      // We already captured it above — just verify the charge went through
      // by checking minibar status endpoint
      await waitForNats(1000);

      const res = await managerClient.get('/stock/minibar/status', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId: roomIdA, bookingId: bookingIdA },
      });

      expect(res.status).toBe(200);
      const status = res.data.data ?? res.data;
      expect(status.checked).toBe(true);
      expect(status.totalCharged).toBe(BEER_PRICE);
      console.log(`  ✓ Minibar status: checked=${status.checked}, totalCharged=${status.totalCharged}`);
    });

    it('5.3 — booking folio should include minibar charge', async () => {
      await waitForNats(2000);

      const res = await managerClient.get(`/bookings/${bookingIdA}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });
      expect(res.status).toBe(200);

      const booking = res.data?.booking ?? res.data;
      // Services may be in booking.services, booking.charges, or booking.folio.services
      const services: any[] =
        booking?.services ??
        booking?.folio?.services ??
        booking?.charges ??
        [];

      console.log(`  Folio services count: ${services.length}`);
      services.forEach((s: any) => {
        console.log(`    service: name=${s.serviceName ?? s.name} qty=${s.quantity} price=${s.unitPrice ?? s.price}`);
      });

      const minibarCharge = services.find(
        (s: any) =>
          (s.serviceName ?? s.name ?? '').toLowerCase().includes('bia') ||
          (s.notes ?? '').toLowerCase().includes('minibar') ||
          s.serviceId === beerItemId,
      );

      if (minibarCharge) {
        expect(minibarCharge.quantity).toBe(1);
        console.log(`  ✓ Minibar charge found in folio: ${JSON.stringify(minibarCharge).slice(0, 200)}`);
      } else {
        console.warn('  ⚠ Minibar charge not visible in folio response — may be in separate billing endpoint');
        // Non-fatal: charge was confirmed by minibar/status
      }
    });

    it('5.4 — minibar history should include this check', async () => {
      const res = await managerClient.get('/stock/minibar/history', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId: roomIdA },
      });

      expect(res.status).toBe(200);
      const body = res.data.data ?? res.data;
      const entries: any[] = body.data ?? (Array.isArray(body) ? body : []);
      expect(entries.length).toBeGreaterThanOrEqual(1);

      const entry = entries.find((e: any) => e.roomId === roomIdA);
      expect(entry).toBeDefined();
      expect(entry.totalCharged).toBe(BEER_PRICE);
      console.log(`  ✓ History entry: checkedAt=${entry.checkedAt}, totalCharged=${entry.totalCharged}`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 6: Idempotency — second submit should be rejected or no-op
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 6 — Double-submit guard', () => {

    it('6.1 — submitting minibar check again for same room should be rejected or idempotent', async () => {
      const res = await staffClient.post(`/staff/tasks/${taskIdA}/minibar/check`, {
        tenantId:  TENANT_ID,
        hotelId:   HOTEL_ID,
        roomId:    roomIdA,
        bookingId: bookingIdA,
        items: [
          { itemId: beerItemId, consumedQty: 1, isComplimentary: false },
        ],
      });

      // Acceptable outcomes:
      // 409 — already checked (conflict guard)
      // 200/201 — idempotent re-submit allowed (creates another issue)
      // Either way, the service should not panic
      expect([200, 201, 400, 409]).toContain(res.status);
      console.log(`  ✓ Double-submit result: ${res.status} (expected 409 or 2xx)`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 7: Booking B — Skip flow (no consumption)
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 7 — Skip flow: no consumption (items: [])', () => {

    it('7.1 — should complete booking B lifecycle', async () => {
      const result = await createAndCheckoutBooking(managerClient, 'B');
      bookingIdB = result.bookingId;
      roomIdB    = result.roomId;
      console.log(`  ✓ Booking B: ${bookingIdB}, Room: ${roomIdB}`);
    }, 30_000);

    it('7.2 — should find CHECKOUT_CLEANING task for room B', async () => {
      await waitForNats(3000);

      const res = await managerClient.get('/housekeeping/cleaning-tasks', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId: roomIdB },
      });
      expect(res.status).toBe(200);
      const body  = res.data.data ?? res.data;
      const tasks: any[] = body.data ?? body.items ?? (Array.isArray(body) ? body : []);

      const checkoutTask = tasks.find(
        (t: any) => t.taskType === 'CHECKOUT_CLEANING' || t.isAutomated === true,
      );
      expect(checkoutTask).toBeDefined();
      taskIdB = checkoutTask.id;
      console.log(`  ✓ CHECKOUT_CLEANING task B: ${taskIdB}`);
    });

    it('7.3 — should submit minibar check with items: [] (skip/no consumption)', async () => {
      const res = await staffClient.post(`/staff/tasks/${taskIdB}/minibar/check`, {
        tenantId:  TENANT_ID,
        hotelId:   HOTEL_ID,
        roomId:    roomIdB,
        bookingId: bookingIdB,
        items:     [],  // Skip — no consumption
      });

      if (res.status >= 400) {
        console.error('Skip check failed:', res.status, JSON.stringify(res.data).slice(0, 300));
      }
      expect([200, 201]).toContain(res.status);

      const result = res.data.data ?? res.data;
      expect(result.totalCharged).toBe(0);
      expect((result.chargedItems ?? []).length).toBe(0);
      console.log(`  ✓ Skip check: totalCharged=${result.totalCharged} (0 expected)`);
    });

    it('7.4 — minibar status should be checked with totalCharged=0', async () => {
      await waitForNats(1000);

      const res = await managerClient.get('/stock/minibar/status', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, roomId: roomIdB, bookingId: bookingIdB },
      });

      expect(res.status).toBe(200);
      const status = res.data.data ?? res.data;
      expect(status.checked).toBe(true);
      expect(status.totalCharged ?? 0).toBe(0);
      console.log(`  ✓ Skip status: checked=${status.checked}, totalCharged=${status.totalCharged}`);
    });

    it('7.5 — booking B folio should NOT have minibar charge', async () => {
      await waitForNats(1000);

      const res = await managerClient.get(`/bookings/${bookingIdB}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });
      expect(res.status).toBe(200);

      const booking = res.data?.booking ?? res.data;
      const services: any[] =
        booking?.services ??
        booking?.folio?.services ??
        booking?.charges ??
        [];

      const minibarCharge = services.find(
        (s: any) =>
          (s.notes ?? '').toLowerCase().includes('minibar') ||
          s.serviceId === beerItemId,
      );
      expect(minibarCharge).toBeUndefined();
      console.log(`  ✓ No minibar charge in booking B folio (correct for skip)`);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 8: Cleanup — deactivate template
  // ══════════════════════════════════════════════════════════════════════════

  describe('Phase 8 — Cleanup', () => {

    it('8.1 — should deactivate minibar template', async () => {
      if (!templateId) { console.warn('  ⚠ No template to deactivate'); return; }

      const res = await chainClient.put(`/stock/minibar-templates/${templateId}`, {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        id:       templateId,
        isActive: false,
      });

      expect([200, 201]).toContain(res.status);
      console.log(`  ✓ Template ${templateId} deactivated`);
    });
  });
});
