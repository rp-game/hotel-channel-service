/**
 * E2E Tests: Win/Loss Reports & Mark Won/Lost Flow
 *
 * Tests:
 *   1. Mark lead as WON via POST /sales/leads/:id/mark-won
 *   2. Mark lead as LOST via POST /sales/leads/:id/mark-lost
 *   3. Cannot mark already-won/lost lead again (idempotency guard)
 *   4. GET /sales/loss-reasons — returns seeded loss reasons
 *   5. GET /sales/leads/pending — returns only PENDING leads
 *   6. GET /sales/reports/win-loss-summary — returns aggregated metrics
 *   7. GET /sales/reports/loss-analysis — returns loss reason breakdown
 *   8. GET /sales/reports/win-analysis — returns top performers
 *   9. GET /sales/reports/pipeline-forecast — returns forecast + stuck deals
 *  10. GET /sales/reports/performance-scorecard — returns scorecard per staff
 *
 * Seed data:
 *   Manager:      manager@grandhotelhanoi.com / abc@1234
 *   Sales:        sales@grandhotelchain.com / abc@1234 (Cao Tung)
 *   TenantId:     550e8400-e29b-41d4-a716-446655440001
 *   HotelId:      550e8400-e29b-41d4-a716-446655440010
 *   SalesManager: 650e8400-e29b-41d4-a716-446655440051
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const SALES_EMAIL      = 'sales@grandhotelchain.com';
const SALES_PASSWORD   = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const SALES_MANAGER_ID = '650e8400-e29b-41d4-a716-446655440051';

function toDateStr(date: Date): string { return date.toISOString().slice(0, 10); }
function getDatePlus(days: number): Date { const d = new Date(); d.setDate(d.getDate() + days); return d; }

describe('Win/Loss Reports (e2e)', () => {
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
  // TEST 1: Loss Reasons
  // ═══════════════════════════════════════════════════════════════════════════
  describe('GET /sales/loss-reasons', () => {
    it('should return seeded loss reasons', async () => {
      const res = await salesClient.get('/sales/loss-reasons');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data.length).toBeGreaterThan(0);

      const reason = res.data[0];
      expect(reason).toHaveProperty('id');
      expect(reason).toHaveProperty('reasonCode');
      expect(reason).toHaveProperty('reasonLabel');

      console.log(`Loss reasons: ${res.data.map((r: any) => r.reasonCode).join(', ')}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 2: Mark Won / Mark Lost Flow
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Mark Won Flow', () => {
    let leadId: string;

    beforeAll(async () => {
      const res = await salesClient.post('/sales/leads', {
        hotelId: HOTEL_ID,
        companyName: `WonCorp ${Date.now()}`,
        contactPerson: 'Win Guy',
        contactEmail: `win-${Date.now()}@test.com`,
        source: 'REFERRAL',
        stage: 'NEGOTIATION',
        estimatedRevenue: 80000000,
        estimatedRoomNights: 40,
        salesPersonId: SALES_MANAGER_ID,
        salesPersonName: 'Cao Tung',
        expectedCloseDate: toDateStr(getDatePlus(30)),
      });
      expect([200, 201]).toContain(res.status);
      leadId = res.data.id;
      console.log(`Created lead for mark-won: ${leadId}`);
    });

    it('GET /sales/leads/pending should include the new lead', async () => {
      const res = await salesClient.get('/sales/leads/pending', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);

      const found = res.data.find((l: any) => l.id === leadId);
      expect(found).toBeDefined();
      expect(found.winLossStatus).toBe('PENDING');
      console.log(`Pending leads count: ${res.data.length}`);
    });

    it('POST /sales/leads/:id/mark-won should mark lead as WON', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/mark-won`, {
        bookingId: '550e8400-e29b-41d4-a716-446655440099',
        wonValue: 80000000,
        wonNotes: 'Closed after Q1 negotiation',
      });

      expect(res.status).toBe(200);
      expect(res.data.winLossStatus).toBe('WON');
      expect(res.data.wonValue).toBe(80000000);
      expect(res.data.wonNotes).toBe('Closed after Q1 negotiation');
      expect(res.data.wonAt).toBeDefined();
      console.log(`Lead ${leadId} marked WON at ${res.data.wonAt}`);
    });

    it('POST mark-won again should return 400 (already WON)', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/mark-won`, {
        bookingId: '550e8400-e29b-41d4-a716-446655440099',
        wonValue: 50000000,
      });

      expect(res.status).toBe(400);
      console.log(`Double mark-won rejected (expected 400): ${res.status}`);
    });

    it('POST mark-lost on WON lead should return 400', async () => {
      const lossRes = await salesClient.get('/sales/loss-reasons');
      const lossReasonId = lossRes.data[0]?.id;
      expect(lossReasonId).toBeDefined();

      const res = await salesClient.post(`/sales/leads/${leadId}/mark-lost`, {
        lossReasonId,
        lostNotes: 'Should not work',
      });

      expect(res.status).toBe(400);
      console.log(`Mark-lost on WON lead rejected (expected 400): ${res.status}`);
    });
  });

  describe('Mark Lost Flow', () => {
    let leadId: string;
    let lossReasonId: string;

    beforeAll(async () => {
      // Get a loss reason first
      const lossRes = await salesClient.get('/sales/loss-reasons');
      expect(lossRes.status).toBe(200);
      expect(lossRes.data.length).toBeGreaterThan(0);
      lossReasonId = lossRes.data[0].id;

      // Create lead
      const res = await salesClient.post('/sales/leads', {
        hotelId: HOTEL_ID,
        companyName: `LostCorp ${Date.now()}`,
        contactPerson: 'Lost Guy',
        contactEmail: `lost-${Date.now()}@test.com`,
        source: 'COLD_CALL',
        stage: 'PROPOSAL',
        estimatedRevenue: 50000000,
        estimatedRoomNights: 25,
        salesPersonId: SALES_MANAGER_ID,
        salesPersonName: 'Cao Tung',
        expectedCloseDate: toDateStr(getDatePlus(20)),
      });
      expect([200, 201]).toContain(res.status);
      leadId = res.data.id;
      console.log(`Created lead for mark-lost: ${leadId}`);
    });

    it('POST /sales/leads/:id/mark-lost should mark lead as LOST', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/mark-lost`, {
        lossReasonId,
        lostNotes: 'Budget cut in Q2',
      });

      expect(res.status).toBe(200);
      expect(res.data.winLossStatus).toBe('LOST');
      expect(res.data.lossReasonId).toBe(lossReasonId);
      expect(res.data.lostNotes).toBe('Budget cut in Q2');
      expect(res.data.lostAt).toBeDefined();
      console.log(`Lead ${leadId} marked LOST at ${res.data.lostAt}`);
    });

    it('POST mark-lost again should return 400 (already LOST)', async () => {
      const res = await salesClient.post(`/sales/leads/${leadId}/mark-lost`, {
        lossReasonId,
        lostNotes: 'Duplicate',
      });

      expect(res.status).toBe(400);
    });

    it('POST mark-lost with invalid lossReasonId should return 404', async () => {
      // Create another pending lead
      const createRes = await salesClient.post('/sales/leads', {
        hotelId: HOTEL_ID,
        companyName: `BadReason ${Date.now()}`,
        contactPerson: 'Test',
        contactEmail: `br-${Date.now()}@test.com`,
        source: 'COLD_CALL',
        stage: 'INQUIRY',
        estimatedRevenue: 10000000,
        estimatedRoomNights: 5,
        salesPersonId: SALES_MANAGER_ID,
        salesPersonName: 'Cao Tung',
        expectedCloseDate: toDateStr(getDatePlus(10)),
      });
      const newLeadId = createRes.data.id;

      const res = await salesClient.post(`/sales/leads/${newLeadId}/mark-lost`, {
        lossReasonId: '00000000-0000-0000-0000-000000000000',
        lostNotes: 'Should fail',
      });

      expect(res.status).toBe(404);
      console.log(`Invalid lossReasonId rejected (expected 404): ${res.status}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // TEST 3: Report Endpoints
  // ═══════════════════════════════════════════════════════════════════════════
  describe('GET /sales/reports/win-loss-summary', () => {
    it('should return summary with numeric metrics', async () => {
      const res = await mgrClient.get('/sales/reports/win-loss-summary', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('totalDeals');
      expect(res.data).toHaveProperty('wonCount');
      expect(res.data).toHaveProperty('lostCount');
      expect(res.data).toHaveProperty('pendingCount');
      expect(res.data).toHaveProperty('winRate');
      expect(res.data).toHaveProperty('trendData');
      expect(typeof res.data.winRate).toBe('number');
      expect(Array.isArray(res.data.trendData)).toBe(true);

      console.log(`Win/Loss Summary — total: ${res.data.totalDeals}, won: ${res.data.wonCount}, lost: ${res.data.lostCount}, winRate: ${res.data.winRate}%`);
    });

    it('should reflect newly marked WON/LOST leads', async () => {
      const res = await mgrClient.get('/sales/reports/win-loss-summary', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      // We created at least 1 WON and 1 LOST lead in previous tests
      expect(res.data.wonCount).toBeGreaterThanOrEqual(1);
      expect(res.data.lostCount).toBeGreaterThanOrEqual(1);
    });

    it('should accept date range filters', async () => {
      const res = await mgrClient.get('/sales/reports/win-loss-summary', {
        params: {
          hotelId: HOTEL_ID,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('winRate');
    });
  });

  describe('GET /sales/reports/loss-analysis', () => {
    it('should return loss reason breakdown', async () => {
      const res = await mgrClient.get('/sales/reports/loss-analysis', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('lossReasons');
      expect(res.data).toHaveProperty('lossReasonByStaff');
      expect(Array.isArray(res.data.lossReasons)).toBe(true);
      expect(Array.isArray(res.data.lossReasonByStaff)).toBe(true);

      if (res.data.lossReasons.length > 0) {
        const reason = res.data.lossReasons[0];
        expect(reason).toHaveProperty('reasonCode');
        expect(reason).toHaveProperty('count');
        expect(reason).toHaveProperty('percent');
        console.log(`Top loss reason: ${reason.reasonCode} (${reason.count} times, ${reason.percent}%)`);
      }
    });
  });

  describe('GET /sales/reports/win-analysis', () => {
    it('should return top performers list', async () => {
      const res = await mgrClient.get('/sales/reports/win-analysis', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('topPerformers');
      expect(res.data).toHaveProperty('trend');
      expect(Array.isArray(res.data.topPerformers)).toBe(true);

      if (res.data.topPerformers.length > 0) {
        const top = res.data.topPerformers[0];
        expect(top).toHaveProperty('staffId');
        expect(top).toHaveProperty('staffName');
        expect(top).toHaveProperty('wonCount');
        expect(top).toHaveProperty('winRate');
        console.log(`Top performer: ${top.staffName} — winRate: ${top.winRate}%, wonCount: ${top.wonCount}`);
      }
    });
  });

  describe('GET /sales/reports/pipeline-forecast', () => {
    it('should return forecast metrics', async () => {
      const res = await mgrClient.get('/sales/reports/pipeline-forecast', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('pipelineValue');
      expect(res.data).toHaveProperty('openDealCount');
      expect(res.data).toHaveProperty('globalWinRate');
      expect(res.data).toHaveProperty('forecastRevenue');
      expect(res.data).toHaveProperty('stuckDeals');
      expect(Array.isArray(res.data.stuckDeals)).toBe(true);

      console.log(`Pipeline: value=${res.data.pipelineValue}, openDeals=${res.data.openDealCount}, forecast=${res.data.forecastRevenue}`);
    });

    it('stuckDeals should have required fields', async () => {
      const res = await mgrClient.get('/sales/reports/pipeline-forecast', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      for (const deal of res.data.stuckDeals) {
        expect(deal).toHaveProperty('dealId');
        expect(deal).toHaveProperty('daysOpen');
        expect(deal.daysOpen).toBeGreaterThan(0);
      }
    });
  });

  describe('GET /sales/reports/performance-scorecard', () => {
    it('should return scorecard per staff member', async () => {
      const res = await mgrClient.get('/sales/reports/performance-scorecard', {
        params: { hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('scorecard');
      expect(Array.isArray(res.data.scorecard)).toBe(true);

      if (res.data.scorecard.length > 0) {
        const item = res.data.scorecard[0];
        expect(item).toHaveProperty('staffId');
        expect(item).toHaveProperty('staffName');
        expect(item).toHaveProperty('wonCount');
        expect(item).toHaveProperty('winRate');
        expect(item).toHaveProperty('totalRevenue');
        expect(item).toHaveProperty('pipelineValue');
        console.log(`Scorecard[0]: ${item.staffName} — winRate: ${item.winRate}%, revenue: ${item.totalRevenue}`);
      }
    });

    it('should accept staffId filter', async () => {
      const res = await mgrClient.get('/sales/reports/performance-scorecard', {
        params: { hotelId: HOTEL_ID, staffId: SALES_MANAGER_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('scorecard');

      // If results exist, they should all be for the requested staff
      for (const item of res.data.scorecard) {
        expect(item.staffId).toBe(SALES_MANAGER_ID);
      }
    });
  });
});
