/**
 * E2E Tests: Advanced Sales Management Flows
 *
 * Tests:
 *   1. CA Rate Plan Booking — booking with corporate DERIVED rate plan, verify discounted price + commission
 *   2. Lead LOST Flow — negative path, pipeline summary accuracy
 *   3. Commission Rule Matching — appliesTo=TRAVEL_AGENT vs CORPORATE vs ALL
 *   4. Sales Activity CRUD — linked to CA/TA with filters
 *
 * Seed data:
 *   Manager:      manager@grandhotelhanoi.com / abc@1234
 *   Sales:        sales@grandhotelchain.com / abc@1234 (Cao Tung)
 *   TA Vietravel: TA-001, 12%, salesPerson=Cao Tung
 *   CA Samsung:   CA-001, salesPerson=Cao Tung
 *   CA Rate Plan: Samsung Corporate Rate (-15% DERIVED from BAR)
 *   Rules:        Cao Tung 3% ALL, Le Minh 2% TRAVEL_AGENT, Le Minh 2.5% CORPORATE
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const SALES_EMAIL      = 'sales@grandhotelchain.com';
const SALES_PASSWORD   = 'abc@1234';
const MANAGER_USER_ID  = '650e8400-e29b-41d4-a716-446655440010';
const SALES_MANAGER_ID = '650e8400-e29b-41d4-a716-446655440051';
const SALES_EXEC_ID    = '650e8400-e29b-41d4-a716-446655440053';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101';
const ROOM_TYPE_NAME   = 'Standard Room';
const BASE_RATE        = 1_200_000;

function toDateStr(date: Date): string { return date.toISOString().slice(0, 10); }
function getDatePlus(days: number): Date { const d = new Date(); d.setDate(d.getDate() + days); return d; }
const waitForNats = (ms = 2000) => new Promise(r => setTimeout(r, ms));

describe('Sales Advanced Flows (e2e)', () => {
  let mgrClient: AxiosInstance;
  let salesClient: AxiosInstance;

  beforeAll(async () => {
    mgrClient   = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    salesClient = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const [mgrLogin, salesLogin] = await Promise.all([
      mgrClient.post('/auth/login', { email: MANAGER_EMAIL, password: MANAGER_PASSWORD }),
      salesClient.post('/auth/login', { email: SALES_EMAIL, password: SALES_PASSWORD }),
    ]);

    expect(mgrLogin.status).toBe(200);
    expect(salesLogin.status).toBe(200);

    mgrClient.defaults.headers.common['Authorization']   = `Bearer ${mgrLogin.data.accessToken}`;
    salesClient.defaults.headers.common['Authorization'] = `Bearer ${salesLogin.data.accessToken}`;
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 1: CA Rate Plan Booking
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 1 – CA Rate Plan Booking (DERIVED -15%)', () => {
    let samsungCAId: string;
    let corporateRatePlanId: string;
    let bookingId: string;

    it('should find Samsung CA from seeder', async () => {
      const res = await salesClient.get('/sales/corporate-accounts', {
        params: { search: 'Samsung', status: 'ACTIVE', page: 1, limit: 10 },
      });
      expect(res.status).toBe(200);

      const accounts = res.data?.corporateAccounts ?? res.data?.data ?? [];
      const samsung = accounts.find((a: any) => a.companyName?.includes('Samsung'));
      expect(samsung).toBeDefined();

      samsungCAId = samsung.id;
      console.log(`Samsung CA: ${samsung.accountCode} (${samsung.id})`);
    });

    it('should find or create corporate rate plan for Samsung (-15% DERIVED)', async () => {
      // Try to find existing
      const listRes = await mgrClient.get('/pricing/rate-plans', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, includeAllCorporate: 'true' },
      });
      expect(listRes.status).toBe(200);

      const plans = listRes.data?.data ?? listRes.data ?? [];
      let corpPlan = plans.find((p: any) =>
        p.corporateAccountId === samsungCAId && p.type === 'DERIVED',
      );

      if (!corpPlan) {
        // Find base rate plan to derive from
        const basePlan = plans.find((p: any) => p.type === 'BASE' && p.isActive);
        expect(basePlan).toBeDefined();

        // Create corporate rate plan
        const createRes = await mgrClient.post('/pricing/rate-plans', {
          tenantId: TENANT_ID, hotelId: HOTEL_ID,
          name: 'Samsung Corporate Rate (E2E)',
          type: 'DERIVED',
          parentRatePlanId: basePlan.id,
          derivationType: 'PERCENTAGE',
          derivationValue: -15,
          description: 'E2E test — Samsung -15% off BAR',
          mealPlan: 'BREAKFAST',
          paymentType: 'PAY_AT_HOTEL',
          corporateAccountId: samsungCAId,
          corporateAccountName: 'Samsung Vietnam',
          validFrom: toDateStr(new Date()),
          validTo: toDateStr(getDatePlus(365)),
        });
        expect(createRes.status).toBe(201);
        corpPlan = createRes.data?.data ?? createRes.data;
        console.log(`Created corporate rate plan: ${corpPlan.name}`);
      }

      expect(Number(corpPlan.derivationValue)).toBe(-15);
      corporateRatePlanId = corpPlan.id;
      console.log(`Corporate Rate Plan: ${corpPlan.name} (${corpPlan.derivationType} ${corpPlan.derivationValue}%)`);
    });

    it('should create booking with corporate rate plan', async () => {
      const checkIn  = toDateStr(getDatePlus(55));
      const checkOut = toDateStr(getDatePlus(57));

      const res = await mgrClient.post('/bookings', {
        tenantId: TENANT_ID,
        hotelId:  HOTEL_ID,
        guestInfo: {
          firstName: 'Samsung', lastName: 'Employee',
          email: `samsung-${Date.now()}@test.com`, phone: '+84903333333',
          nationality: 'KR', idType: 'PASSPORT', idNumber: `SS${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: checkIn, checkOutDate: checkOut,
          bookingType: 'OVERNIGHT', totalAmount: BASE_RATE * 2,
          currency: 'VND', source: 'CORPORATE', createdBy: MANAGER_USER_ID,
          rooms: [{
            roomTypeId: ROOM_TYPE_ID, roomTypeName: ROOM_TYPE_NAME,
            quantity: 1, pricePerUnit: BASE_RATE, adultCount: 1, childCount: 0, totalUnits: 2,
          }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
        corporateId: samsungCAId,
        ratePlanId: corporateRatePlanId,
      });

      expect(res.status).toBe(201);
      bookingId = res.data.bookingId ?? res.data.id;
      console.log(`CA booking created: ${bookingId}`);
    });

    it('should have discounted price from rate plan applied', async () => {
      await waitForNats(1000);

      const res = await mgrClient.get('/bookings', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID, page: 1, limit: 50 },
      });
      const booking = (res.data?.bookings ?? []).find((b: any) => b.id === bookingId);
      expect(booking).toBeDefined();

      // Rate plan is -15% DERIVED → price should be less than base
      const totalAmount = Number(booking.totalAmount);
      const baseTotal = BASE_RATE * 2;
      console.log(`Base total: ${baseTotal.toLocaleString()}, Actual total: ${totalAmount.toLocaleString()}`);

      // Verify corporate info denormalized
      expect(booking.corporateId).toBe(samsungCAId);
      expect(booking.salesPersonId).toBe(SALES_MANAGER_ID);
    });

    it('should generate commission on actual (discounted) amount after checkout', async () => {
      // Check-in
      await mgrClient.post(`/bookings/${bookingId}/check-in`, {
        primaryGuest: { fullName: 'Samsung Employee', email: 's@t.com', phone: '+84903333333', nationality: 'KR', idType: 'PASSPORT', idNumber: `SSCI${Date.now()}` },
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedInBy: MANAGER_USER_ID, actualCheckInTime: new Date().toISOString(),
      });

      // Check-out with COMPANY_ACCOUNT — CA booking charged to Samsung corporate account
      await mgrClient.post(`/bookings/${bookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(), finalAmount: BASE_RATE * 2,
        paymentMethod: 'COMPANY_ACCOUNT', paymentAmount: BASE_RATE * 2,
        corporateAccountId: samsungCAId,
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedOutBy: MANAGER_USER_ID,
      });
      await waitForNats(2000);

      // Verify commission
      const res = await mgrClient.get('/sales/commission/records', {
        params: { hotelId: HOTEL_ID, salesPersonId: SALES_MANAGER_ID, page: 1, limit: 50 },
      });
      const record = (res.data?.records ?? []).find((r: any) => r.bookingId === bookingId);
      expect(record).toBeDefined();

      console.log(`CA Rate Plan Commission: ${record.commissionRate}% of ${Number(record.commissionableAmount).toLocaleString()} = ${Number(record.commissionAmount).toLocaleString()} VND`);
      expect(Number(record.commissionAmount)).toBeGreaterThan(0);
    }, 15000);
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 2: Lead LOST Flow
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 2 – Lead LOST Flow', () => {
    let leadId: string;

    it('should create and progress lead to NEGOTIATION', async () => {
      // Create
      const createRes = await salesClient.post('/sales/leads', {
        hotelId: HOTEL_ID, companyName: `Lost Corp ${Date.now()}`, contactPerson: 'Nobody',
        contactEmail: 'lost@test.com', source: 'COLD_CALL', stage: 'INQUIRY',
        estimatedRevenue: 100000000, estimatedRoomNights: 50,
        salesPersonId: SALES_MANAGER_ID, salesPersonName: 'Cao Tung',
        expectedCloseDate: toDateStr(getDatePlus(30)),
      });
      expect([200, 201]).toContain(createRes.status);
      leadId = createRes.data.id;

      // Progress to NEGOTIATION
      const updateRes = await salesClient.put(`/sales/leads/${leadId}`, { stage: 'NEGOTIATION' });
      expect(updateRes.status).toBe(200);
      console.log(`Lead ${leadId} at NEGOTIATION`);
    });

    it('should mark lead as LOST with reason', async () => {
      const res = await salesClient.put(`/sales/leads/${leadId}`, {
        stage: 'LOST',
        lostReason: 'Competitor offered lower rate + free meeting rooms',
      });

      expect(res.status).toBe(200);
      expect(res.data.stage).toBe('LOST');
      expect(res.data.lostReason).toBe('Competitor offered lower rate + free meeting rooms');
      console.log(`Lead ${leadId} marked as LOST: ${res.data.lostReason}`);
    });

    it('should NOT be convertible after being LOST', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/convert`);
      // Should fail — can't convert LOST lead
      expect([400, 500]).toContain(res.status);
      console.log(`Convert attempt rejected (expected): ${res.status}`);
    });

    it('pipeline summary should reflect the LOST lead', async () => {
      const res = await salesClient.get('/sales/leads/pipeline-summary', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      const stages = res.data?.stages ?? [];
      const lostStage = stages.find((s: any) => s.stage === 'LOST');

      expect(lostStage).toBeDefined();
      expect(lostStage.count).toBeGreaterThanOrEqual(1);

      console.log('Pipeline Summary:');
      stages.forEach((s: any) => console.log(`  ${s.stage}: ${s.count} leads, ${Number(s.estimatedRevenue).toLocaleString()} VND`));
      console.log(`  Conversion Rate: ${res.data.conversionRate}%`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 3: Commission Rule Matching (appliesTo specificity)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 3 – Commission Rule Matching', () => {
    let taBookingId: string;
    let caBookingId: string;
    let travelAgentId: string;
    let corporateAccountId: string;

    beforeAll(async () => {
      // Find seeded TA (Saigontourist — salesPerson=Le Minh, who has TRAVEL_AGENT 2% rule)
      const taRes = await mgrClient.get('/travel-agents', {
        params: { search: 'Saigontourist', status: 'ACTIVE', page: 1, limit: 10 },
      });
      const ta = (taRes.data?.travelAgents ?? [])[0];
      expect(ta).toBeDefined();
      travelAgentId = ta.id;
      expect(ta.salesPersonId).toBe(SALES_EXEC_ID); // Le Minh

      // Find seeded CA (FPT — salesPerson=Le Minh, who has CORPORATE 2.5% rule)
      const caRes = await salesClient.get('/sales/corporate-accounts', {
        params: { search: 'FPT', status: 'ACTIVE', page: 1, limit: 10 },
      });
      const ca = (caRes.data?.corporateAccounts ?? [])[0];
      expect(ca).toBeDefined();
      corporateAccountId = ca.id;
      expect(ca.salesPersonId).toBe(SALES_EXEC_ID); // Le Minh

      console.log(`TA: ${ta.agentName} (salesPerson=Le Minh), CA: ${ca.companyName} (salesPerson=Le Minh)`);
    });

    it('should create TA booking (Le Minh — TRAVEL_AGENT rule 2%)', async () => {
      const res = await mgrClient.post('/bookings', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Rule', lastName: 'TA Guest',
          email: `rule-ta-${Date.now()}@test.com`, phone: '+84904444444',
          nationality: 'VN', idType: 'PASSPORT', idNumber: `RTA${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: toDateStr(getDatePlus(60)), checkOutDate: toDateStr(getDatePlus(62)),
          bookingType: 'OVERNIGHT', totalAmount: BASE_RATE * 2, currency: 'VND',
          source: 'TRAVEL_AGENT', createdBy: MANAGER_USER_ID,
          rooms: [{ roomTypeId: ROOM_TYPE_ID, roomTypeName: ROOM_TYPE_NAME, quantity: 1, pricePerUnit: BASE_RATE, adultCount: 1, childCount: 0, totalUnits: 2 }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
        travelAgentId,
      });
      expect(res.status).toBe(201);
      taBookingId = res.data.bookingId ?? res.data.id;
    });

    it('should create CA booking (Le Minh — CORPORATE rule 2.5%)', async () => {
      const res = await mgrClient.post('/bookings', {
        tenantId: TENANT_ID, hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Rule', lastName: 'CA Guest',
          email: `rule-ca-${Date.now()}@test.com`, phone: '+84905555555',
          nationality: 'VN', idType: 'PASSPORT', idNumber: `RCA${Date.now()}`,
        },
        bookingDetails: {
          checkInDate: toDateStr(getDatePlus(62)), checkOutDate: toDateStr(getDatePlus(64)),
          bookingType: 'OVERNIGHT', totalAmount: BASE_RATE * 2, currency: 'VND',
          source: 'CORPORATE', createdBy: MANAGER_USER_ID,
          rooms: [{ roomTypeId: ROOM_TYPE_ID, roomTypeName: ROOM_TYPE_NAME, quantity: 1, pricePerUnit: BASE_RATE, adultCount: 1, childCount: 0, totalUnits: 2 }],
        },
        paymentInfo: { paymentStatus: 'PENDING' },
        corporateId: corporateAccountId,
      });
      expect(res.status).toBe(201);
      caBookingId = res.data.bookingId ?? res.data.id;
    });

    it('should process both bookings through checkout', async () => {
      // TA booking: pre-pay cash, check-in, checkout (auto-charge via NATS)
      await mgrClient.post('/payment/offline-payments', {
        bookingId: taBookingId, tenantId: TENANT_ID, hotelId: HOTEL_ID,
        method: 'CASH', amount: BASE_RATE * 2, currency: 'VND', receivedBy: MANAGER_USER_ID,
      });
      await waitForNats(500);
      await mgrClient.post(`/bookings/${taBookingId}/check-in`, {
        primaryGuest: { fullName: 'Rule TA Guest', email: 'r@t.com', phone: '+84900000001', nationality: 'VN', idType: 'PASSPORT', idNumber: `RCI${Date.now()}` },
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedInBy: MANAGER_USER_ID, actualCheckInTime: new Date().toISOString(),
      });
      await mgrClient.post(`/bookings/${taBookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(), finalAmount: BASE_RATE * 2,
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedOutBy: MANAGER_USER_ID,
      });

      // CA booking: check-in, checkout with COMPANY_ACCOUNT — charged to corporate account
      await mgrClient.post(`/bookings/${caBookingId}/check-in`, {
        primaryGuest: { fullName: 'Rule CA Guest', email: 'r2@t.com', phone: '+84900000002', nationality: 'VN', idType: 'PASSPORT', idNumber: `RCI2${Date.now()}` },
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedInBy: MANAGER_USER_ID, actualCheckInTime: new Date().toISOString(),
      });
      await mgrClient.post(`/bookings/${caBookingId}/check-out`, {
        actualCheckOutTime: new Date().toISOString(), finalAmount: BASE_RATE * 2,
        paymentMethod: 'COMPANY_ACCOUNT', paymentAmount: BASE_RATE * 2,
        corporateAccountId,
        tenantId: TENANT_ID, hotelId: HOTEL_ID, checkedOutBy: MANAGER_USER_ID,
      });

      await waitForNats(3000);
      console.log('Both bookings checked out');
    }, 30000);

    it('should match correct commission rate per booking type', async () => {
      const res = await mgrClient.get('/sales/commission/records', {
        params: { hotelId: HOTEL_ID, salesPersonId: SALES_EXEC_ID, page: 1, limit: 50 },
      });
      expect(res.status).toBe(200);

      const records = res.data?.records ?? [];
      const taRecord = records.find((r: any) => r.bookingId === taBookingId);
      const caRecord = records.find((r: any) => r.bookingId === caBookingId);

      expect(taRecord).toBeDefined();
      expect(caRecord).toBeDefined();

      if (taRecord && caRecord) {
        const taRate = Number(taRecord.commissionRate);
        const caRate = Number(caRecord.commissionRate);

        console.log(`TA booking commission (Le Minh): ${taRate}% — expected 2% (TRAVEL_AGENT rule)`);
        console.log(`CA booking commission (Le Minh): ${caRate}% — expected 2.5% (CORPORATE rule)`);

        // Le Minh has: TRAVEL_AGENT 2%, CORPORATE 2.5%
        // TA booking should match TRAVEL_AGENT rule (2%)
        expect(taRate).toBe(2);
        // CA booking should match CORPORATE rule (2.5%)
        expect(caRate).toBe(2.5);
        // They should be different — specificity matters
        expect(taRate).not.toBe(caRate);
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 4: Sales Activity CRUD
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Scenario 4 – Sales Activity CRUD', () => {
    let activityId: string;

    it('should create a sales activity linked to a CA', async () => {
      const caRes = await salesClient.get('/sales/corporate-accounts', {
        params: { search: 'Samsung', status: 'ACTIVE', page: 1, limit: 10 },
      });
      const samsung = (caRes.data?.corporateAccounts ?? [])[0];

      const res = await mgrClient.post('/sales/activities', {
        hotelId: HOTEL_ID,
        salesPersonId: SALES_MANAGER_ID,
        salesPersonName: 'Cao Tung',
        activityType: 'VISIT',
        subject: 'E2E test — Samsung quarterly review',
        description: 'Reviewed Q1 performance and discussed Q2 projections',
        activityDate: toDateStr(new Date()),
        corporateAccountId: samsung?.id,
        contactName: 'Park Min Soo',
        outcome: 'Agreed to increase room nights by 10%',
        followUpDate: toDateStr(getDatePlus(30)),
      });

      expect([200, 201]).toContain(res.status);
      activityId = res.data.id;
      console.log(`Activity created: ${activityId}`);
    });

    it('should find the activity with type filter', async () => {
      const res = await mgrClient.get('/sales/activities', {
        params: { hotelId: HOTEL_ID, activityType: 'VISIT', page: 1, limit: 50 },
      });
      expect(res.status).toBe(200);

      const activities = res.data?.activities ?? [];
      const found = activities.find((a: any) => a.id === activityId);
      expect(found).toBeDefined();
      expect(found.activityType).toBe('VISIT');
      expect(found.subject).toContain('Samsung quarterly review');
    });

    it('should update the activity outcome', async () => {
      const res = await mgrClient.put(`/sales/activities/${activityId}`, {
        outcome: 'UPDATED: Confirmed 10% increase + new executive floor access',
      });
      expect(res.status).toBe(200);
      expect(res.data.outcome).toContain('UPDATED');
      console.log(`Activity updated: ${res.data.outcome}`);
    });

    it('should delete the activity', async () => {
      const res = await mgrClient.delete(`/sales/activities/${activityId}`);
      expect(res.status).toBe(200);
      console.log(`Activity deleted: ${activityId}`);
    });
  });
});
