/**
 * E2E tests: Stock Workflows (Inter-Hotel Transfer + Requisition) + Reports
 *
 * Seed data:
 *   - Chain Owner: manager@grandhotelchain.com / abc@1234
 *   - TenantId: 550e8400-e29b-41d4-a716-446655440001
 *   - Hotel HN: 550e8400-e29b-41d4-a716-446655440010
 *   - Hotel SG: 550e8400-e29b-41d4-a716-446655440011
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';
const CHAIN_OWNER_EMAIL = 'manager@grandhotelchain.com';
const CHAIN_OWNER_PASSWORD = 'abc@1234';
const TENANT_ID = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_HN = '550e8400-e29b-41d4-a716-446655440010';
const HOTEL_SG = '550e8400-e29b-41d4-a716-446655440011';

describe('Stock Workflows & Reports (e2e)', () => {
  let client: AxiosInstance;
  let userId: string;
  let chainWarehouseId: string;
  let hnWarehouseId: string;
  let sgWarehouseId: string;
  let seededItemIds: Record<string, string> = {};

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    const login = await client.post('/auth/login', {
      email: CHAIN_OWNER_EMAIL, password: CHAIN_OWNER_PASSWORD,
    });
    expect(login.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${login.data.accessToken}`;
    userId = login.data.user?.id || login.data.sub || '';

    // Get items
    const itemsRes = await client.get('/stock/items', { params: { tenantId: TENANT_ID, limit: 100 } });
    for (const item of (itemsRes.data?.data ?? itemsRes.data ?? [])) {
      seededItemIds[item.code] = item.id;
    }

    // Get warehouses
    const whRes = await client.get('/stock/warehouses', { params: { tenantId: TENANT_ID } });
    const warehouses = whRes.data?.data ?? whRes.data ?? [];
    chainWarehouseId = warehouses.find((w: any) => w.scope === 'CHAIN')?.id;
    hnWarehouseId = warehouses.find((w: any) => w.hotelId === HOTEL_HN && w.isDefault)?.id;
    sgWarehouseId = warehouses.find((w: any) => w.hotelId === HOTEL_SG && w.isDefault)?.id;
  });

  // ─── Inter-Hotel Transfer Workflow ───

  describe('Inter-Hotel Transfer', () => {
    let transferId: string;

    it('should create a transfer (REQUESTED)', async () => {
      const res = await client.post('/stock/inter-hotel-transfers', {
        tenantId: TENANT_ID,
        sourceHotelId: HOTEL_HN,
        sourceWarehouseId: hnWarehouseId,
        destinationHotelId: HOTEL_SG,
        destinationWarehouseId: sgWarehouseId,
        transferType: 'INTERNAL_TRANSFER',
        requestedBy: userId,
        requestedByName: 'E2E Tester',
        notes: 'E2E transfer test',
        items: [
          { itemId: seededItemIds['AM-0001'], quantity: 10 },
        ],
      });
      expect(res.status).toBe(201);
      const transfer = res.data?.data ?? res.data;
      expect(transfer.status).toBe('REQUESTED');
      expect(transfer.transferNumber).toBeDefined();
      expect(transfer.items).toBeDefined();
      expect(transfer.items.length).toBe(1);
      expect(transfer.items[0].itemId).toBe(seededItemIds['AM-0001']);
      expect(Number(transfer.items[0].quantity)).toBe(10);
      transferId = transfer.id;
    });

    it('should list transfers with items', async () => {
      const res = await client.get('/stock/inter-hotel-transfers', {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
      const transfers = res.data?.data ?? res.data ?? [];
      expect(transfers.length).toBeGreaterThan(0);
      // Verify items are included in list response
      const created = transfers.find((t: any) => t.id === transferId);
      if (created) {
        expect(created.items).toBeDefined();
        expect(created.items.length).toBe(1);
      }
    });

    it('should approve the transfer', async () => {
      expect(transferId).toBeDefined();
      const res = await client.post(`/stock/inter-hotel-transfers/${transferId}/approve`, {
        tenantId: TENANT_ID, id: transferId,
        approvedBy: userId, approvedByName: 'E2E Tester',
      });
      expect([200, 201]).toContain(res.status);
      const transfer = res.data?.data ?? res.data;
      expect(transfer.status).toBe('APPROVED');
    });

    it('should ship the transfer (IN_TRANSIT)', async () => {
      expect(transferId).toBeDefined();
      const res = await client.post(`/stock/inter-hotel-transfers/${transferId}/ship`, {
        tenantId: TENANT_ID, id: transferId,
        shippedBy: userId, shippedByName: 'E2E Tester',
      });
      expect([200, 201]).toContain(res.status);
      const transfer = res.data?.data ?? res.data;
      expect(transfer.status).toBe('IN_TRANSIT');
    });

    it('should receive the transfer (RECEIVED)', async () => {
      expect(transferId).toBeDefined();
      const res = await client.post(`/stock/inter-hotel-transfers/${transferId}/receive`, {
        tenantId: TENANT_ID, id: transferId,
        receivedBy: userId, receivedByName: 'E2E Tester',
      });
      expect([200, 201]).toContain(res.status);
      const transfer = res.data?.data ?? res.data;
      expect(transfer.status).toBe('RECEIVED');
    });

    it('should reject a new transfer', async () => {
      // Create another transfer
      const createRes = await client.post('/stock/inter-hotel-transfers', {
        tenantId: TENANT_ID,
        sourceHotelId: HOTEL_HN, sourceWarehouseId: hnWarehouseId,
        destinationHotelId: HOTEL_SG,
        transferType: 'INTERNAL_TRANSFER',
        requestedBy: userId,
        items: [{ itemId: seededItemIds['AM-0002'], quantity: 5 }],
      });
      const rejectId = (createRes.data?.data ?? createRes.data).id;

      const res = await client.post(`/stock/inter-hotel-transfers/${rejectId}/reject`, {
        tenantId: TENANT_ID, id: rejectId,
        rejectedBy: userId, reason: 'E2E test reject',
      });
      expect([200, 201]).toContain(res.status);
      const transfer = res.data?.data ?? res.data;
      expect(transfer.status).toBe('REJECTED');
    });
  });

  // ─── Requisition Workflow ───

  describe('Requisition', () => {
    let requisitionId: string;

    it('should create a requisition (DRAFT)', async () => {
      if (!chainWarehouseId) return; // skip if no chain warehouse
      const res = await client.post('/stock/requisitions', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_SG,
        chainWarehouseId,
        urgency: 'NORMAL',
        requestedBy: userId,
        requestedByName: 'E2E Tester',
        notes: 'E2E requisition test',
        items: [
          { itemId: seededItemIds['AM-0001'], quantity: 50 },
          { itemId: seededItemIds['MB-0001'], quantity: 30 },
        ],
      });
      expect(res.status).toBe(201);
      const req = res.data?.data ?? res.data;
      expect(req.status).toBe('DRAFT');
      requisitionId = req.id;
    });

    it('should list requisitions', async () => {
      const res = await client.get('/stock/requisitions', {
        params: { tenantId: TENANT_ID },
      });
      expect([200, 201]).toContain(res.status);
    });

    it('should submit the requisition', async () => {
      if (!requisitionId) return;
      const res = await client.post(`/stock/requisitions/${requisitionId}/submit`, {
        tenantId: TENANT_ID, id: requisitionId,
      });
      expect([200, 201]).toContain(res.status);
      const req = res.data?.data ?? res.data;
      expect(req.status).toBe('SUBMITTED');
    });

    it('should approve the requisition', async () => {
      if (!requisitionId) return;
      const res = await client.post(`/stock/requisitions/${requisitionId}/approve`, {
        tenantId: TENANT_ID, id: requisitionId,
        approvedBy: userId, approvedByName: 'E2E Tester',
      });
      expect([200, 201]).toContain(res.status);
      const req = res.data?.data ?? res.data;
      expect(req.status).toBe('APPROVED');
    });

    it('should fulfill the requisition (creates transfer)', async () => {
      if (!requisitionId) return;
      const res = await client.post(`/stock/requisitions/${requisitionId}/fulfill`, {
        tenantId: TENANT_ID, id: requisitionId,
      });
      expect([200, 201]).toContain(res.status);
      const req = res.data?.data ?? res.data;
      expect(req.status).toBe('FULFILLED');
      expect(req.interHotelTransferId).toBeDefined();
    });
  });

  // ─── Reports ───

  describe('Reports', () => {
    const today = new Date().toISOString().split('T')[0];
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];

    it('GET /stock/reports/in-out-balance', async () => {
      const res = await client.get('/stock/reports/in-out-balance', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/low-stock', async () => {
      const res = await client.get('/stock/reports/low-stock', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/cost-per-room-night', async () => {
      const res = await client.get('/stock/reports/cost-per-room-night', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/department-cost', async () => {
      const res = await client.get('/stock/reports/department-cost', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/movement-detail', async () => {
      const res = await client.get('/stock/reports/movement-detail', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/supplier-history', async () => {
      const res = await client.get('/stock/reports/supplier-history', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/minibar-revenue', async () => {
      const res = await client.get('/stock/reports/minibar-revenue', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, dateFrom: monthAgo, dateTo: today },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/variance', async () => {
      const res = await client.get('/stock/reports/variance', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/expiry', async () => {
      const res = await client.get('/stock/reports/expiry', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
    });

    it('GET /stock/reports/chain-overview', async () => {
      const res = await client.get('/stock/reports/chain-overview', {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
      const overview = res.data?.data ?? res.data;
      expect(overview.hotels).toBeDefined();
      expect(overview.chainWarehouses).toBeDefined();
      expect(Array.isArray(overview.hotels)).toBe(true);
    });
  });
});
