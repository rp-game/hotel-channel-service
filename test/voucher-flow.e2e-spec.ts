/**
 * E2E: Voucher Flow
 *
 * Tests voucher CRUD, batch create, validate, booking integration,
 * cancel reversal, and edge cases.
 */
import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000;
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';

const ts = Date.now();

function getDateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

describe('Voucher Flow (e2e)', () => {
  let client: AxiosInstance;
  let singleVoucherId: string;
  let singleVoucherCode: string;
  let batchVoucherIds: string[] = [];
  let batchId: string;
  const bookingIds: string[] = [];

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    const loginRes = await client.post('/auth/login', { email: MANAGER_EMAIL, password: MANAGER_PASSWORD });
    expect(loginRes.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.accessToken}`;
  });

  afterAll(async () => {
    // Cleanup: cancel vouchers
    for (const id of [singleVoucherId, ...batchVoucherIds].filter(Boolean)) {
      try { await client.delete(`/pricing/vouchers/${id}`); } catch {}
    }
    // Cleanup: cancel bookings
    for (const id of bookingIds) {
      try {
        await client.delete(`/bookings/${id}`, {
          params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, reason: 'E2E cleanup' },
        });
      } catch {}
    }
  });

  // ── Phase 1: CRUD ──────────────────────────────────────────────────
  describe('Phase 1 — Voucher CRUD', () => {
    it('1. should create a single VALUE voucher (500k)', async () => {
      singleVoucherCode = `VCH-E2E-${ts}`;
      const res = await client.post('/pricing/vouchers', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        code: singleVoucherCode,
        type: 'VALUE', value: 500000,
        validFrom: getDateStr(-1), validTo: getDateStr(60),
        source: 'MANUAL',

      });
      if (res.status >= 400) console.error(`  ❌ Create voucher: ${res.status}`, JSON.stringify(res.data));
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.id).toBeDefined();
      expect(data.status).toBe('ACTIVE');
      expect(data.code).toBe(singleVoucherCode.toUpperCase());
      singleVoucherId = data.id;
      console.log(`  ✓ Created voucher: ${data.code} id=${data.id}`);
    });

    it('2. should create a batch of 3 vouchers', async () => {
      const res = await client.post('/pricing/vouchers/batch', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        prefix: `E2B${ts}`.substring(0, 10),
        count: 3,
        type: 'DISCOUNT_PERCENT', value: 10,
        validFrom: getDateStr(-1), validTo: getDateStr(60),
        source: 'SHOPEE',

      });
      if (res.status >= 400) console.error(`  ❌ Batch: ${res.status}`, JSON.stringify(res.data));
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.created).toBe(3);
      expect(data.batchId).toBeDefined();
      batchId = data.batchId;
      batchVoucherIds = data.vouchers?.map((v: any) => v.id) || [];
      console.log(`  ✓ Batch created: ${data.created} vouchers, batchId=${batchId}`);
    });

    it('3. should list vouchers with status filter', async () => {
      const res = await client.get('/pricing/vouchers', {
        params: { tenantId: TENANT_ID, status: 'ACTIVE', limit: 50 },
      });
      expect(res.status).toBe(200);
      const data = res.data.data ?? res.data;
      const list = data.data ?? data;
      const found = Array.isArray(list) && list.find((v: any) => v.id === singleVoucherId);
      expect(found).toBeDefined();
      console.log(`  ✓ Listed vouchers: total=${data.total ?? list.length}`);
    });

    it('4. should get voucher by ID', async () => {
      if (!singleVoucherId) { console.warn('  ⚠ Skip'); return; }
      const res = await client.get(`/pricing/vouchers/${singleVoucherId}`);
      expect(res.status).toBe(200);
      const data = res.data.data ?? res.data;
      expect(data.id).toBe(singleVoucherId);
      expect(data.type).toBe('VALUE');
      expect(Number(data.value)).toBe(500000);
      console.log(`  ✓ Got voucher: ${data.code} type=${data.type} value=${data.value}`);
    });

    it('5. should update voucher value', async () => {
      if (!singleVoucherId) { console.warn('  ⚠ Skip'); return; }
      const res = await client.put(`/pricing/vouchers/${singleVoucherId}`, {
        tenantId: TENANT_ID, value: 600000,
      });
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(Number(data.value)).toBe(600000);
      console.log(`  ✓ Updated voucher value to 600000`);
    });
  });

  // ── Phase 2: Validate ──────────────────────────────────────────────
  describe('Phase 2 — Voucher validation', () => {
    it('6. should validate active voucher → valid', async () => {
      if (!singleVoucherCode) { console.warn('  ⚠ Skip'); return; }
      const res = await client.post('/pricing/vouchers/validate', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        voucherCode: singleVoucherCode,
        bookingAmount: BASE_RATE * 3,
      });
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.isValid).toBe(true);
      expect(data.voucherId).toBe(singleVoucherId);
      console.log(`  ✓ Voucher valid: applicableAmount=${data.applicableAmount}`);
    });

    it('7. should reject expired voucher', async () => {
      // Create an expired voucher for this test
      const expCode = `VCH-EXP-${ts}`;
      const createRes = await client.post('/pricing/vouchers', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        code: expCode, type: 'VALUE', value: 100000,
        validFrom: getDateStr(-30), validTo: getDateStr(-1), // expired yesterday
        source: 'MANUAL', createdBy: MANAGER_USER_ID,
      });
      const expId = (createRes.data.data ?? createRes.data)?.id;

      const res = await client.post('/pricing/vouchers/validate', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        voucherCode: expCode, bookingAmount: BASE_RATE,
      });
      const data = res.data.data ?? res.data;
      expect(data.isValid).toBe(false);
      console.log(`  ✓ Expired voucher rejected: ${data.message}`);

      // Cleanup
      if (expId) try { await client.delete(`/pricing/vouchers/${expId}`); } catch {}
    });
  });

  // ── Phase 3: Booking integration ───────────────────────────────────
  describe('Phase 3 — Voucher in booking flow', () => {
    let bookingId: string;

    it('8. should create booking with voucher code', async () => {
      if (!singleVoucherCode) { console.warn('  ⚠ Skip'); return; }
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        promoCode: singleVoucherCode, // Uses same input field as promo (D1)
        guestInfo: {
          firstName: 'Voucher', lastName: `Test${Date.now()}`,
          email: `voucher-${Date.now()}@test.com`, phone: '+84900000001',
          nationality: 'VN', idType: 'PASSPORT', idNumber: `V${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: getDateStr(35), checkOutDate: getDateStr(38),
          bookingType: 'OVERNIGHT', totalAmount: BASE_RATE * 3, currency: 'VND',
          source: 'DIRECT', createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID, roomTypeName: ROOM_TYPE_NAME,
            quantity: 1, pricePerUnit: BASE_RATE, adultCount: 2, childCount: 0, totalUnits: 3,
          }],
        },
      });
      if (res.status !== 201) console.error(`  ❌ Booking with voucher: ${res.status}`, JSON.stringify(res.data));
      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
      bookingIds.push(bookingId);
      console.log(`  ✓ Booking created with voucher: ${bookingId}`);
    });

    it('9. should show voucher status=USED after booking', async () => {
      if (!singleVoucherId) { console.warn('  ⚠ Skip'); return; }
      await waitForNats(1000);
      const res = await client.get(`/pricing/vouchers/${singleVoucherId}`);
      expect(res.status).toBe(200);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('USED');
      console.log(`  ✓ Voucher status: ${data.status}, usedInBookingId=${data.usedInBookingId}`);
    });

    it('10. should revert voucher to ACTIVE after booking cancellation', async () => {
      if (!bookingId) { console.warn('  ⚠ Skip'); return; }
      const cancelRes = await client.delete(`/bookings/${bookingId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, reason: 'E2E voucher revert test' },
      });
      expect([200, 201]).toContain(cancelRes.status);

      await waitForNats(1000);
      const res = await client.get(`/pricing/vouchers/${singleVoucherId}`);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('ACTIVE');
      console.log(`  ✓ Voucher reverted to ACTIVE after cancel`);
    });
  });

  // ── Phase 4: Edge cases ────────────────────────────────────────────
  describe('Phase 4 — Edge cases', () => {
    it('11. should reject non-existent voucher code', async () => {
      const res = await client.post('/pricing/vouchers/validate', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        voucherCode: 'NONEXISTENT_XXXXX',
        bookingAmount: BASE_RATE,
      });
      const data = res.data.data ?? res.data;
      expect(data.isValid).toBe(false);
      console.log(`  ✓ Non-existent voucher rejected: ${data.message}`);
    });

    it('12. should cancel voucher via DELETE', async () => {
      if (batchVoucherIds.length === 0) { console.warn('  ⚠ Skip'); return; }
      const id = batchVoucherIds[0];
      const res = await client.delete(`/pricing/vouchers/${id}`);
      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('CANCELLED');
      console.log(`  ✓ Voucher cancelled: ${id}`);
    });
  });
});
