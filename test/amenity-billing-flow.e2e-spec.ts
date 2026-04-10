/**
 * E2E tests: Amenity Billing Flow
 *
 * Business flow:
 *   1. Login as hotel manager
 *   2. Create a 2-night booking
 *   3. Add payment → mark as paid
 *   4. Check-in
 *   5. Guest requests an amenity (SPA massage) → charge to room
 *   6. Staff confirms → starts → completes the service
 *      (on complete: service is auto-charged to room booking via NATS)
 *   7. Check-out
 *   8. Verify final bill: services[] includes the SPA charge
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
const BASE_RATE        = 1_200_000; // VND/night
const NIGHTS           = 2;
const ROOM_TOTAL       = BASE_RATE * NIGHTS;
const SPA_PRICE        = 500_000;  // VND

function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }

// Use < 7 days out to avoid advance booking discounts (7-29d = -10%, 30+d = -20%)
const checkIn   = new Date(); checkIn.setDate(checkIn.getDate() + 4);
const checkOut  = new Date(checkIn); checkOut.setDate(checkIn.getDate() + NIGHTS);
const checkInStr  = toDateStr(checkIn);
const checkOutStr = toDateStr(checkOut);

// ──────────────────────────────────────────────────────────────────────────
describe('Amenity Billing Flow (e2e)', () => {
  let client: AxiosInstance;
  let bookingId:        string;
  let customerId:       string;
  let spaServiceId:     string;
  let serviceBookingId: string;

  // ── Setup: login ─────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(res.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;
  }, 15_000);

  // ── Step 1: Create booking ────────────────────────────────────────────────
  describe('Step 1 – Create booking', () => {
    it('should create a 2-night booking and return bookingId', async () => {
      const res = await client.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName:   'Amenity',
          lastName:    'Test Guest',
          email:       `amenity-e2e-${Date.now()}@example.com`,
          phone:       '+84900000001',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `AMET${Date.now()}`,
        },
        bookingDetails: {
          checkInDate:     checkInStr,
          checkOutDate:    checkOutStr,
          bookingType:     'OVERNIGHT',
          totalAmount:     ROOM_TOTAL,
          currency:        'VND',
          source:          'DIRECT',
          createdBy:       '650e8400-e29b-41d4-a716-446655440010',
          specialRequests: 'Champagne on arrival',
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
      bookingId  = res.data.bookingId ?? res.data.id;
      customerId = res.data.guestId;

      expect(bookingId).toBeDefined();

      console.log(`  ✓ Booking created: ${bookingId}`);
      console.log(`  ✓ Room total: ${ROOM_TOTAL.toLocaleString()} VND (${NIGHTS} nights × ${BASE_RATE.toLocaleString()})`);
    });
  });

  // ── Step 2: Add payment via offline-payments ─────────────────────────────
  // Uses POST /payment/offline-payments (same as UI "Ghi nhận thanh toán" modal)
  // This auto-confirms the payment and emits NATS 'payment.offline.confirmed'
  // which booking-service handles to set booking.status = CONFIRMED
  describe('Step 2 – Mark booking as paid', () => {
    it('should record CASH payment → booking auto-confirmed via NATS', async () => {
      const res = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(ROOM_TOTAL * 1.2), // 1.2x covers 5% SC + 8% VAT at checkout
        currency:   'VND',
        receivedBy: '650e8400-e29b-41d4-a716-446655440052',
        notes:      'E2E test payment',
      });

      expect(res.status).toBeLessThan(300);

      // Wait for NATS event to propagate (booking → CONFIRMED)
      await new Promise(r => setTimeout(r, 1000));

      console.log(`  ✓ Payment recorded: ${ROOM_TOTAL.toLocaleString()} VND (status: ${res.status})`);
    });
  });

  // ── Step 3: Check-in ─────────────────────────────────────────────────────
  describe('Step 3 – Check-in', () => {
    it('should check-in the booking and return status CHECKED_IN', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: {
          fullName:    'Amenity Test Guest',
          email:       `amenity-e2e@example.com`,
          phone:       '+84900000001',
          nationality: 'VN',
          idType:      'PASSPORT',
          idNumber:    `AMET${Date.now()}`,
        },
        tenantId:          TENANT_ID,
        hotelId:           HOTEL_ID,
        actualCheckInTime: new Date().toISOString(),
        checkedInBy:       '650e8400-e29b-41d4-a716-446655440010',
      });

      expect([200, 201]).toContain(res.status);
      const checkInData = res.data.data ?? res.data;
      expect(checkInData.status).toBe('CHECKED_IN');
      console.log(`  ✓ Checked in: status = ${res.data.status}`);
    });
  });

  // ── Step 4: Create SPA service ───────────────────────────────────────────
  describe('Step 4 – Create SPA amenity service', () => {
    it('should create a SPA service in the catalog', async () => {
      const res = await client.post('/guest-services/services', {
        hotelId:          HOTEL_ID,
        serviceName:      `Relaxing Massage E2E ${Date.now()}`,
        description:      'Full body 60-min Swedish massage',
        category:         'SPA',
        basePrice:        SPA_PRICE,
        currency:         'VND',
        durationMinutes:  60,
        maxCapacity:      3,
        requiresBooking:  true,
      });

      expect(res.status).toBe(201);
      expect(res.data.data?.id ?? res.data.id).toBeDefined();

      spaServiceId = res.data.data?.id ?? res.data.id;
      console.log(`  ✓ SPA service created: ${spaServiceId}`);
    });
  });

  // ── Step 5: Guest requests the amenity (charge to room) ──────────────────
  describe('Step 5 – Guest requests SPA (charge to room)', () => {
    it('should create a service booking linked to the room booking', async () => {
      const scheduledTime = new Date();
      scheduledTime.setHours(scheduledTime.getHours() + 2); // 2 hours from now

      const res = await client.post('/guest-services/bookings', {
        tenantId:        TENANT_ID,
        hotelId:         HOTEL_ID,
        serviceId:       spaServiceId,
        guestId:         customerId ?? '550e8400-e29b-41d4-a716-446655440099',
        roomBookingId:   bookingId,   // ← links service to room booking for charge-to-room
        roomNumber:      '101',
        bookingDateTime: scheduledTime.toISOString(),
        numberOfGuests:  1,
        price:           SPA_PRICE,
        currency:        'VND',
        specialRequests: 'Prefer female therapist',
      });

      expect(res.status).toBe(201);
      const data = res.data.data ?? res.data;
      expect(data.id).toBeDefined();

      serviceBookingId = data.id;
      console.log(`  ✓ Service booking created: ${serviceBookingId}`);
      console.log(`  ✓ Linked to room booking: ${bookingId}`);
      console.log(`  ✓ SPA price: ${SPA_PRICE.toLocaleString()} VND`);
    });
  });

  // ── Step 6: Staff completes the service → auto charge-to-room ────────────
  describe('Step 6 – Staff completes service (triggers charge-to-room)', () => {
    it('should confirm the service booking', async () => {
      const res = await client.patch(
        `/guest-services/bookings/${serviceBookingId}/status?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
        { status: 'CONFIRMED' },
      );
      expect(res.status).toBe(200);
      console.log(`  ✓ Service status: CONFIRMED`);
    });

    it('should start the service', async () => {
      const res = await client.patch(
        `/guest-services/bookings/${serviceBookingId}/status?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
        { status: 'IN_PROGRESS' },
      );
      expect(res.status).toBe(200);
      console.log(`  ✓ Service status: IN_PROGRESS`);
    });

    it('should complete the service and auto-charge to room folio', async () => {
      const res = await client.patch(
        `/guest-services/bookings/${serviceBookingId}/status?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
        {
          status:     'COMPLETED',
          actualDurationMinutes: 60,
          staffNotes: 'Guest was satisfied',
        },
      );

      expect(res.status).toBe(200);
      const data = res.data.data ?? res.data;
      expect(data.status).toBe('COMPLETED');

      console.log(`  ✓ Service status: COMPLETED`);
      console.log(`  ✓ Payment status: ${data.paymentStatus} (expected: CHARGED_TO_ROOM)`);
    });

    it('service payment status should be CHARGED_TO_ROOM', async () => {
      // Give NATS a moment to propagate
      await new Promise(r => setTimeout(r, 1000));

      const res = await client.get(
        `/guest-services/bookings/${serviceBookingId}?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`,
      );
      expect(res.status).toBe(200);
      const data = res.data.data ?? res.data;
      expect(data.paymentStatus).toBe('CHARGED_TO_ROOM');
      console.log(`  ✓ Confirmed paymentStatus: CHARGED_TO_ROOM`);
    });
  });

  // ── Step 7: Check-out ─────────────────────────────────────────────────────
  describe('Step 7 – Check-out', () => {
    it('should top-up payment to cover SPA charge before checkout', async () => {
      // SPA was charged to room after initial payment — top-up to cover it
      const topup = await client.post('/payment/offline-payments', {
        bookingId,
        tenantId:   TENANT_ID,
        hotelId:    HOTEL_ID,
        method:     'CASH',
        amount:     Math.ceil(SPA_PRICE * 1.2),
        currency:   'VND',
        receivedBy: '650e8400-e29b-41d4-a716-446655440010',
        notes:      'E2E top-up for SPA charge',
      });
      expect(topup.status).toBeLessThan(300);
      await new Promise(r => setTimeout(r, 500));
    });

    it('should check-out successfully', async () => {
      const res = await client.post(`/bookings/${bookingId}/check-out`, {
        bookingId,
        tenantId:           TENANT_ID,
        hotelId:            HOTEL_ID,
        checkedOutBy:       '650e8400-e29b-41d4-a716-446655440010',
        actualCheckOutTime: new Date().toISOString(),
        notes:              'Guest checked out after spa session',
      });

      expect([200, 201]).toContain(res.status);
      const checkOutData = res.data.data ?? res.data;
      expect(checkOutData.status).toBe('CHECKED_OUT');
      console.log(`  ✓ Checked out: status = ${res.data.status}`);
    });
  });

  // ── Step 8: Verify final bill ─────────────────────────────────────────────
  describe('Step 8 – Verify final bill', () => {
    let booking: any;

    beforeAll(async () => {
      const res = await client.get(`/bookings/${bookingId}?tenantId=${TENANT_ID}&hotelId=${HOTEL_ID}`);
      expect(res.status).toBe(200);
      booking = res.data;
    });

    it('should include the SPA charge in booking services[]', async () => {
      const services: any[] = booking.services ?? [];
      const spaCharge = services.find(
        (s: any) => s.serviceId === spaServiceId || Number(s.price) === SPA_PRICE,
      );
      expect(spaCharge).toBeDefined();
      expect(Number(spaCharge.price)).toBe(SPA_PRICE);
      expect(spaCharge.serviceName).not.toMatch(/^[0-9a-f-]{36}$/); // should be a name, not UUID
      console.log(`  ✓ SPA charge in services: ${spaCharge.serviceName} = ${Number(spaCharge.price).toLocaleString()} VND`);
    });

    it('folio should have room and service line items', async () => {
      const folio: any[] = booking.folio ?? [];
      expect(folio.length).toBeGreaterThanOrEqual(2);

      const roomItem = folio.find((i: any) => i.type === 'ROOM');
      expect(roomItem).toBeDefined();
      expect(Number(roomItem.totalPrice)).toBeGreaterThan(0);
      expect(roomItem.quantity).toBe(NIGHTS);

      const serviceItem = folio.find((i: any) => i.type === 'SERVICE');
      expect(serviceItem).toBeDefined();
      expect(Number(serviceItem.unitPrice)).toBe(SPA_PRICE);
      expect(Number(serviceItem.totalPrice)).toBe(SPA_PRICE);

      console.log(`\n  📋 Folio for booking ${bookingId}:`);
      folio.forEach((item: any) => {
        console.log(`     [${item.type}] ${item.description} × ${item.quantity} @ ${Number(item.unitPrice).toLocaleString()} = ${Number(item.totalPrice).toLocaleString()} VND`);
      });
    });

    it('grandTotal should equal sum of all folio items (room + tax + service)', async () => {
      const folio: any[] = booking.folio ?? [];
      const computedTotal = folio.reduce((sum: number, i: any) => sum + Number(i.totalPrice), 0);

      expect(Number(booking.grandTotal)).toBe(computedTotal);
      expect(Number(booking.grandTotal)).toBeGreaterThan(SPA_PRICE); // at least more than just the spa
      console.log(`  ✓ grandTotal: ${Number(booking.grandTotal).toLocaleString()} VND (room + tax + service)`);
    });

    it('folio net + folio tax should equal grandTotal', async () => {
      const folio: any[] = booking.folio ?? [];
      const folioNet = folio.filter((i: any) => i.type !== 'TAX').reduce((s: number, i: any) => s + Number(i.totalPrice), 0);
      const folioTax = folio.filter((i: any) => i.type === 'TAX').reduce((s: number, i: any) => s + Number(i.totalPrice), 0);
      const grandTotal = Number(booking.grandTotal);

      expect(folioNet + folioTax).toBe(grandTotal);
      // Net total should include both room and SPA charges
      expect(folioNet).toBeGreaterThanOrEqual(ROOM_TOTAL + SPA_PRICE);
      console.log(`  ✓ folio net: ${folioNet.toLocaleString()} + tax: ${folioTax.toLocaleString()} = grandTotal: ${grandTotal.toLocaleString()} VND`);
    });
  });
});
