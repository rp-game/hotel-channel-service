/**
 * E2E tests: Booking-level fees (earlyCheckInFee, lateCheckOutFee, additionalCharges)
 *
 * Verifies:
 *   1. Create booking with early/late fees → grossAmount includes fees as net (no tax),
 *      folio contains FEE line items, pricingBreakdown carries earlyCheckInFee/lateCheckOutFee/feeTotal
 *   2. Create booking WITHOUT fees → no regression: grossAmount = totalAmount + tax
 *   3. Full flow with fees: create → check-in (early/late convert to booking_services and are nulled,
 *      response total stays consistent because services appear in folio) → check-out adds NEW
 *      additionalCharges only, no double-count of pre-existing additionalCharges
 *
 * Tax config (seeded): VAT 8%, Service Charge 5% (compounding)
 *
 * Seed data constants:
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, basePrice 1_200_000 VND)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000;
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';

// ── Tax config (seeded on all hotels) ────────────────────────────────────
const VAT_RATE = 8;
const SERVICE_CHARGE_RATE = 5;

// ── Tax calculator (mirrors contracts/pricing/utils/tax-calculator.ts) ──
function calculateExpectedTax(netAmount: number) {
  const serviceChargeAmount = Math.round(netAmount * SERVICE_CHARGE_RATE / 100);
  const vatAmount = Math.round((netAmount + serviceChargeAmount) * VAT_RATE / 100);
  return {
    totalTax: serviceChargeAmount + vatAmount,
    grossAmount: netAmount + serviceChargeAmount + vatAmount,
  };
}

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}
const todayDate    = new Date();
const checkInDate  = new Date(todayDate); checkInDate.setDate(checkInDate.getDate() + 90);
const checkOutDate = new Date(checkInDate); checkOutDate.setDate(checkOutDate.getDate() + 2);
const checkIn      = toDateStr(checkInDate);
const checkOut     = toDateStr(checkOutDate);
const totalNights  = 2;
const netAmount    = BASE_RATE * totalNights; // 2,400,000

// ── Fee constants for tests ────────────────────────────────────────────────
const EARLY_CHECKIN_FEE = 200_000;
const LATE_CHECKOUT_FEE = 300_000;
const FEE_TOTAL_AT_CREATE = EARLY_CHECKIN_FEE + LATE_CHECKOUT_FEE; // 500,000

// ── Helper: wait for async NATS events ──────────────────────────────────
const waitForNats = (ms = 1500) => new Promise(r => setTimeout(r, ms));

// ── Helper: create a booking with optional fee fields at top level ──────
async function createBooking(
  client: AxiosInstance,
  overrides: Record<string, any> = {},
): Promise<any> {
  const {
    earlyCheckInFee,
    lateCheckOutFee,
    guestInfo: guestOverride = {},
    bookingDetails: detailsOverride = {},
    ...topLevel
  } = overrides;

  const payload: Record<string, any> = {
    tenantId: TENANT_ID,
    hotelId:  HOTEL_ID,
    ...topLevel,
    guestInfo: {
      firstName:   'Fees',
      lastName:    'E2E',
      email:       `fees-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`,
      phone:       '+84900000000',
      nationality: 'VN',
      idType:      'PASSPORT',
      idNumber:    `FEE${Date.now()}${Math.floor(Math.random() * 1000)}`,
      ...guestOverride,
    },
    bookingDetails: {
      checkInDate:  checkIn,
      checkOutDate: checkOut,
      bookingType:  'OVERNIGHT',
      totalAmount:  netAmount,
      currency:     'VND',
      source:       'DIRECT',
      createdBy:    MANAGER_USER_ID,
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
      ...detailsOverride,
    },
  };

  // earlyCheckInFee/lateCheckOutFee live at top level — booking-nats.controller.ts reads
  // data.earlyCheckInFee directly (sibling of guestInfo / bookingDetails).
  if (earlyCheckInFee != null) payload.earlyCheckInFee = earlyCheckInFee;
  if (lateCheckOutFee != null) payload.lateCheckOutFee = lateCheckOutFee;

  const res = await client.post('/bookings', payload);
  if (res.status !== 201) {
    console.error('Booking creation failed:', res.status, JSON.stringify(res.data));
  }
  return res;
}

// ── Helper: get booking detail ──────────────────────────────────────────
async function getBookingDetail(client: AxiosInstance, bookingId: string): Promise<any> {
  const res = await client.get(`/bookings/${bookingId}`, {
    params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
  });
  expect(res.status).toBe(200);
  return res.data?.booking ?? res.data;
}

describe('Booking Fees — early/late check-in & additional charges (e2e)', () => {
  let client: AxiosInstance;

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
    client.defaults.headers.common['Authorization'] = `Bearer ${loginRes.data.accessToken}`;
  }, 15_000);

  // ── 1. Booking WITH early + late fees ─────────────────────────────────
  describe('Step 1 – Booking with early check-in + late check-out fees', () => {
    let bookingId: string;
    let booking: any;

    it('should create booking with earlyCheckInFee + lateCheckOutFee', async () => {
      const res = await createBooking(client, {
        earlyCheckInFee: EARLY_CHECKIN_FEE,
        lateCheckOutFee: LATE_CHECKOUT_FEE,
      });
      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      expect(bookingId).toBeDefined();
    });

    it('grossAmount should equal net + tax + fees (fees as net, no tax)', async () => {
      booking = await getBookingDetail(client, bookingId);

      // booking.totalAmount from API = folio netTotal = roomsNet + feeTotal (FEE lines counted as
      // non-tax items). Tax is computed on rooms only, fees are net additions.
      const apiNetTotal = Number(booking.totalAmount);
      const roomsNet = apiNetTotal - FEE_TOTAL_AT_CREATE;
      expect(roomsNet).toBeGreaterThan(0);

      const expectedTax = calculateExpectedTax(roomsNet);

      // taxAmount should be computed on rooms ONLY, fees do not contribute to tax
      expect(Number(booking.taxAmount)).toBe(expectedTax.totalTax);

      // grossAmount = roomsNet + tax + feeTotal = apiNetTotal + tax
      expect(Number(booking.grossAmount)).toBe(apiNetTotal + expectedTax.totalTax);
    });

    it('folio should contain FEE line items for early + late check-in', async () => {
      const folio = booking.folio ?? [];
      const feeItems = folio.filter((item: any) => item.type === 'FEE');
      expect(feeItems.length).toBeGreaterThanOrEqual(2);

      const earlyLine = feeItems.find((i: any) =>
        String(i.description).toLowerCase().includes('sớm') ||
        String(i.referenceId || '').includes('early-checkin-fee'),
      );
      const lateLine = feeItems.find((i: any) =>
        String(i.description).toLowerCase().includes('muộn') ||
        String(i.referenceId || '').includes('late-checkout-fee'),
      );
      expect(earlyLine).toBeDefined();
      expect(lateLine).toBeDefined();
      expect(earlyLine.totalPrice).toBe(EARLY_CHECKIN_FEE);
      expect(lateLine.totalPrice).toBe(LATE_CHECKOUT_FEE);
    });

    it('pricingBreakdown should expose fee fields and feeTotal', async () => {
      const breakdown = booking.pricingBreakdown;
      expect(breakdown).toBeDefined();
      expect(Number(breakdown.earlyCheckInFee)).toBe(EARLY_CHECKIN_FEE);
      expect(Number(breakdown.lateCheckOutFee)).toBe(LATE_CHECKOUT_FEE);
      expect(Number(breakdown.feeTotal)).toBe(FEE_TOTAL_AT_CREATE);
    });

    it('paymentStatus should reflect grossAmount (which includes fees)', async () => {
      // No payment yet → balance = grossAmount, paymentStatus != COMPLETED
      expect(booking.paymentStatus).not.toBe('COMPLETED');
      expect(Number(booking.balance)).toBe(Number(booking.grossAmount));
    });
  });

  // ── 2. No-regression: booking without fees ────────────────────────────
  describe('Step 2 – Booking without fees: no regression', () => {
    it('grossAmount should equal net + tax only (no FEE lines, no feeTotal)', async () => {
      const res = await createBooking(client, {
        guestInfo: { firstName: 'NoFee', lastName: 'E2E' },
      });
      expect(res.status).toBe(201);
      const bookingId = res.data.bookingId ?? res.data.id;

      const booking = await getBookingDetail(client, bookingId);
      const actualNet = Number(booking.totalAmount);
      const expectedTax = calculateExpectedTax(actualNet);
      expect(Number(booking.grossAmount)).toBe(actualNet + expectedTax.totalTax);

      const folio = booking.folio ?? [];
      const feeItems = folio.filter((item: any) => item.type === 'FEE');
      expect(feeItems.length).toBe(0);

      // pricingBreakdown.feeTotal should be 0 (or undefined for legacy)
      const breakdown = booking.pricingBreakdown;
      if (breakdown?.feeTotal != null) {
        expect(Number(breakdown.feeTotal)).toBe(0);
      }
    });
  });

  // ── 3. Full flow with fees: create → check-in → check-out with extra ──
  describe('Step 3 – Full flow: fees survive check-in & checkout has no double count', () => {
    let bookingId: string;
    let grossBeforeCheckin: number;
    let totalBeforeCheckin: number;

    it('should create booking with fees and pay full grossAmount', async () => {
      const res = await createBooking(client, {
        earlyCheckInFee: EARLY_CHECKIN_FEE,
        lateCheckOutFee: LATE_CHECKOUT_FEE,
        guestInfo: { firstName: 'Flow', lastName: 'FeeE2E' },
      });
      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;

      const booking = await getBookingDetail(client, bookingId);
      grossBeforeCheckin = Number(booking.grossAmount);
      totalBeforeCheckin = Number(booking.totalAmount);
      expect(grossBeforeCheckin).toBeGreaterThan(0);

      // Pay full gross (which already includes fees)
      const payRes = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     grossBeforeCheckin,
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E fee flow payment',
      });
      expect(payRes.status).toBeLessThan(300);
      await waitForNats();

      const afterPay = await getBookingDetail(client, bookingId);
      expect(afterPay.paymentStatus).toBe('COMPLETED');
      expect(Number(afterPay.balance)).toBe(0);
    });

    it('after check-in: fees null on entity but booking_services preserve totals (folio sum unchanged)', async () => {
      const checkInRes = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    'Flow FeeE2E',
          email:       'flow@example.com',
          phone:       '+84900000007',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `FFCI${Date.now()}`,
        },
        tenantId:       TENANT_ID,
        hotelId:        HOTEL_ID,
        checkedInBy:    MANAGER_USER_ID,
        actualCheckInTime: new Date().toISOString(),
        notes:          'E2E fee flow check-in',
      });
      expect([200, 201]).toContain(checkInRes.status);
      await waitForNats();

      const after = await getBookingDetail(client, bookingId);

      // The folio-derived grossAmount must remain stable: fees moved from FEE lines (entity-derived)
      // to SERVICE lines (booking_services records), summing to the same total.
      expect(Number(after.grossAmount)).toBe(grossBeforeCheckin);

      // Booking_services should now contain the early/late fee entries
      const services = after.services ?? [];
      const earlyService = services.find((s: any) =>
        String(s.serviceName || '').toLowerCase().includes('sớm'),
      );
      const lateService = services.find((s: any) =>
        String(s.serviceName || '').toLowerCase().includes('muộn'),
      );
      expect(earlyService).toBeDefined();
      expect(lateService).toBeDefined();
      // Fees are stored as gross (agreed amount) in grossAmount; totalPrice is back-computed net
      expect(Number(earlyService.grossAmount ?? earlyService.totalPrice ?? earlyService.price)).toBe(EARLY_CHECKIN_FEE);
      expect(Number(lateService.grossAmount ?? lateService.totalPrice ?? lateService.price)).toBe(LATE_CHECKOUT_FEE);

      // Folio FEE-typed lines for early/late should be gone (replaced by SERVICE lines)
      const folio = after.folio ?? [];
      const feeLines = folio.filter((i: any) =>
        i.type === 'FEE' &&
        (String(i.referenceId || '').includes('early-checkin-fee') ||
         String(i.referenceId || '').includes('late-checkout-fee')),
      );
      expect(feeLines.length).toBe(0);

      // Payment should still cover gross — paid full amount before check-in
      expect(after.paymentStatus).toBe('COMPLETED');
      expect(Number(after.balance)).toBe(0);
    });

    it('check-out with NEW additionalCharges should add only the new amount (no double count)', async () => {
      const EXTRA_CHARGE_AT_CHECKOUT = 150_000;

      // Get current paid + gross before checkout
      const before = await getBookingDetail(client, bookingId);
      const paidBefore = Number(before.paidAmount);
      const grossBefore = Number(before.grossAmount);

      // Top up for the extra charge so check-out doesn't fail on PAYMENT_REQUIRED
      const topupRes = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     EXTRA_CHARGE_AT_CHECKOUT,
        currency:   'VND',
        receivedBy: MANAGER_USER_ID,
        notes:      'E2E fee flow checkout top-up',
      });
      expect(topupRes.status).toBeLessThan(300);
      await waitForNats();

      const checkOutRes = await client.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(),
        additionalCharges:  EXTRA_CHARGE_AT_CHECKOUT,
        notes:              'E2E fee flow check-out',
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       MANAGER_USER_ID,
      });
      expect([200, 201]).toContain(checkOutRes.status);
      await waitForNats();

      const after = await getBookingDetail(client, bookingId);

      // CRITICAL: grossAmount after checkout should be exactly grossBefore + EXTRA_CHARGE_AT_CHECKOUT.
      // (After checkout, booking.additionalCharges is incremented to EXTRA, the folio injection
      // in mapToBookingResponseDto adds it as a FEE line, and the recomputed grandTotal grows by
      // exactly EXTRA. The finalAmount stored in DB is also grossBefore + EXTRA — no double count.)
      // If the old double-count bug were present (finalAmount = grossBefore + booking.additionalCharges
      // + EXTRA, where additionalCharges were already in grossBefore), the math would diverge.
      const expectedGross = grossBefore + EXTRA_CHARGE_AT_CHECKOUT;
      expect(Number(after.grossAmount)).toBe(expectedGross);

      // The new additionalCharges should appear as a folio FEE line referenced by booking id
      const folio = after.folio ?? [];
      const additionalLine = folio.find((i: any) =>
        i.type === 'FEE' && String(i.referenceId || '').includes('additional-charges'),
      );
      expect(additionalLine).toBeDefined();
      expect(Number(additionalLine.totalPrice)).toBe(EXTRA_CHARGE_AT_CHECKOUT);

      // paidAmount = paidBefore + topUp; balance == 0
      expect(Number(after.paidAmount)).toBe(paidBefore + EXTRA_CHARGE_AT_CHECKOUT);
      expect(Number(after.balance)).toBe(0);
      expect(after.paymentStatus).toBe('COMPLETED');
    });
  });
});
