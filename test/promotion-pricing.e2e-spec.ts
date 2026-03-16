/**
 * E2E tests: Promotion Creation & Price Validation
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Create a PERCENTAGE promotion (15% off)
 *   3. Create a FIXED promotion (100,000 VND off)
 *   4. Validate PERCENTAGE promo → verify finalAmount = bookingAmount * 0.85
 *   5. Validate FIXED promo       → verify finalAmount = bookingAmount - 100000
 *   6. Validate with wrong code   → isValid = false
 *   7. Validate expired promo     → isValid = false
 *   8. List promotions            → both created promos appear
 *   9. Delete both promos (cleanup)
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';

// Test booking amount (1 night, Standard Room)
const BOOKING_AMOUNT   = 1_200_000; // VND

function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDatePlus(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateStr(date);
}

describe('Promotion Pricing (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;
  let percentagePromoId: string;
  let fixedPromoId: string;
  let expiredPromoId: string;

  const PERCENTAGE_CODE = `E2E_PCT_${Date.now()}`;
  const FIXED_CODE      = `E2E_FIXED_${Date.now()}`;
  const EXPIRED_CODE    = `E2E_EXP_${Date.now()}`;

  // ── Setup ────────────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });

    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;
    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  // ── Cleanup ───────────────────────────────────────────────────────────────
  afterAll(async () => {
    for (const id of [percentagePromoId, fixedPromoId, expiredPromoId].filter(Boolean)) {
      await client.delete(`/pricing/promotions/${id}?tenantId=${TENANT_ID}`);
    }
  });

  // ── Step 1: Create PERCENTAGE promotion (15% off) ────────────────────────
  describe('Step 1 – Create promotions', () => {
    it('1.1 – should create a 15% PERCENTAGE promotion', async () => {
      const res = await client.post('/pricing/promotions', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        name:          'E2E Test – 15% Off',
        code:          PERCENTAGE_CODE,
        description:   'E2E test promotion: 15% percentage discount',
        startDate:     getDatePlus(-1),   // started yesterday
        endDate:       getDatePlus(30),   // valid for 30 days
        discountType:  'PERCENTAGE',
        discountValue: 15,
        promotionScope: 'HOTEL',
      });

      expect([200, 201]).toContain(res.status);
      const promo = res.data.data ?? res.data;
      expect(promo.id).toBeDefined();
      expect(promo.code).toBe(PERCENTAGE_CODE);
      expect(promo.discountType).toBe('PERCENTAGE');
      expect(promo.discountValue).toBe(15);

      percentagePromoId = promo.id;
      console.log(`✓ PERCENTAGE promo created: id=${percentagePromoId}, code=${PERCENTAGE_CODE}`);
    });

    it('1.2 – should create a 100,000 VND FIXED promotion', async () => {
      const res = await client.post('/pricing/promotions', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        name:          'E2E Test – 100k Fixed',
        code:          FIXED_CODE,
        description:   'E2E test promotion: 100,000 VND fixed discount',
        startDate:     getDatePlus(-1),
        endDate:       getDatePlus(30),
        discountType:  'FIXED',
        discountValue: 100_000,
        promotionScope: 'HOTEL',
      });

      expect([200, 201]).toContain(res.status);
      const promo = res.data.data ?? res.data;
      expect(promo.id).toBeDefined();
      expect(promo.code).toBe(FIXED_CODE);
      expect(promo.discountType).toBe('FIXED');
      expect(promo.discountValue).toBe(100_000);

      fixedPromoId = promo.id;
      console.log(`✓ FIXED promo created: id=${fixedPromoId}, code=${FIXED_CODE}`);
    });

    it('1.3 – should create an already-expired promotion', async () => {
      const res = await client.post('/pricing/promotions', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        name:          'E2E Test – Expired',
        code:          EXPIRED_CODE,
        description:   'E2E test promotion: already expired',
        startDate:     getDatePlus(-30),  // 30 days ago
        endDate:       getDatePlus(-1),   // ended yesterday
        discountType:  'PERCENTAGE',
        discountValue: 20,
        promotionScope: 'HOTEL',
      });

      expect([200, 201]).toContain(res.status);
      const promo = res.data.data ?? res.data;
      expect(promo.id).toBeDefined();

      expiredPromoId = promo.id;
      console.log(`✓ EXPIRED promo created: id=${expiredPromoId}, code=${EXPIRED_CODE}`);
    });
  });

  // ── Step 2: Validate PERCENTAGE promotion ────────────────────────────────
  describe('Step 2 – Validate PERCENTAGE promotion price', () => {
    it('2.1 – validate should return isValid=true', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: PERCENTAGE_CODE,
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.isValid).toBe(true);
      expect(data.discountType).toBe('PERCENTAGE');
      expect(data.discountValue).toBe(15);
      console.log(`✓ PERCENTAGE validation: isValid=${data.isValid}, discountValue=${data.discountValue}`);
    });

    it('2.2 – finalAmount should be bookingAmount × 0.85', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: PERCENTAGE_CODE,
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      const expectedDiscount  = BOOKING_AMOUNT * 0.15;
      const expectedFinal     = BOOKING_AMOUNT - expectedDiscount;

      expect(data.applicableAmount).toBeCloseTo(expectedDiscount, 0);
      expect(data.finalAmount).toBeCloseTo(expectedFinal, 0);
      console.log(`✓ PERCENTAGE price: ${BOOKING_AMOUNT} → discount ${data.applicableAmount} → final ${data.finalAmount} (expected ${expectedFinal})`);
    });
  });

  // ── Step 3: Validate FIXED promotion ─────────────────────────────────────
  describe('Step 3 – Validate FIXED promotion price', () => {
    it('3.1 – validate should return isValid=true', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: FIXED_CODE,
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      expect(data.isValid).toBe(true);
      expect(data.discountType).toBe('FIXED');
      expect(data.discountValue).toBe(100_000);
      console.log(`✓ FIXED validation: isValid=${data.isValid}, discountValue=${data.discountValue}`);
    });

    it('3.2 – finalAmount should be bookingAmount − 100,000', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: FIXED_CODE,
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      expect([200, 201]).toContain(res.status);
      const data = res.data.data ?? res.data;
      const expectedFinal = BOOKING_AMOUNT - 100_000;

      expect(data.applicableAmount).toBeCloseTo(100_000, 0);
      expect(data.finalAmount).toBeCloseTo(expectedFinal, 0);
      console.log(`✓ FIXED price: ${BOOKING_AMOUNT} → discount ${data.applicableAmount} → final ${data.finalAmount} (expected ${expectedFinal})`);
    });
  });

  // ── Step 4: Invalid cases ─────────────────────────────────────────────────
  describe('Step 4 – Invalid promotion cases', () => {
    it('4.1 – wrong promo code should return isValid=false', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: 'INVALID_CODE_XXXXX',
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      // Can be 200/201 with isValid=false, or 400/404
      const data = res.data.data ?? res.data;
      if (res.status === 200 || res.status === 201) {
        expect(data.isValid).toBe(false);
      } else {
        expect([400, 404]).toContain(res.status);
      }
      console.log(`✓ Invalid code: status=${res.status}, isValid=${data.isValid}`);
    });

    it('4.2 – expired promo code should return isValid=false', async () => {
      const res = await client.post('/pricing/promotions/validate', {
        tenantId:      TENANT_ID,
        hotelId:       HOTEL_ID,
        promotionCode: EXPIRED_CODE,
        roomTypeId:    ROOM_TYPE_ID,
        checkIn:       getDatePlus(7),
        checkOut:      getDatePlus(8),
        bookingAmount: BOOKING_AMOUNT,
      });

      const data = res.data.data ?? res.data;
      if (res.status === 200 || res.status === 201) {
        expect(data.isValid).toBe(false);
      } else {
        expect([400, 404]).toContain(res.status);
      }
      console.log(`✓ Expired code: status=${res.status}, isValid=${data.isValid}`);
    });
  });

  // ── Step 5: List promotions ───────────────────────────────────────────────
  describe('Step 5 – List promotions', () => {
    it('5.1 – should list promotions and find both created promos', async () => {
      const res = await client.get('/pricing/promotions', {
        params: {
          tenantId: TENANT_ID,
          hotelId:  HOTEL_ID,
          page:     1,
          limit:    100,
        },
      });

      expect(res.status).toBe(200);
      const list: any[] = res.data.data ?? res.data;
      const arr = Array.isArray(list) ? list : (list as any)?.data ?? [];

      const pctPromo   = arr.find((p: any) => p.id === percentagePromoId);
      const fixedPromo = arr.find((p: any) => p.id === fixedPromoId);

      expect(pctPromo).toBeDefined();
      expect(fixedPromo).toBeDefined();
      console.log(`✓ List: found ${arr.length} promotions, both test promos present`);
    });
  });
});
