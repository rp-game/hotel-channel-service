/**
 * E2E tests: Stock Operations (Receipts + Issues + Adjustments)
 *
 * Operations are hotel-level (require hotelId).
 * Self-contained: creates receipt first to have stock, then issues/adjustments.
 *
 * Seed data:
 *   - Chain Owner: manager@grandhotelchain.com / abc@1234
 *   - TenantId: 550e8400-e29b-41d4-a716-446655440001
 *   - Hotel HN: 550e8400-e29b-41d4-a716-446655440010
 *   - Items: seeded by stock.seeder (AM-0001..AM-0009, MB-0001..MB-0006, etc.)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';
const CHAIN_OWNER_EMAIL = 'manager@grandhotelchain.com';
const CHAIN_OWNER_PASSWORD = 'abc@1234';
const TENANT_ID = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_HN = '550e8400-e29b-41d4-a716-446655440010';

describe('Stock Operations (e2e)', () => {
  let client: AxiosInstance;
  let userId: string;
  let seededItemIds: Record<string, string> = {};
  let warehouseId: string;
  let createdReceiptId: string;

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    const login = await client.post('/auth/login', {
      email: CHAIN_OWNER_EMAIL, password: CHAIN_OWNER_PASSWORD,
    });
    expect(login.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${login.data.accessToken}`;
    userId = login.data.user?.id || login.data.sub || '';

    // Get seeded items
    const itemsRes = await client.get('/stock/items', {
      params: { tenantId: TENANT_ID, limit: 100 },
    });
    const items = itemsRes.data?.data ?? itemsRes.data ?? [];
    for (const item of items) {
      seededItemIds[item.code] = item.id;
    }
    expect(Object.keys(seededItemIds).length).toBeGreaterThan(0);

    // Get default warehouse for hotel HN
    const whRes = await client.get('/stock/warehouses', {
      params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
    });
    const warehouses = whRes.data?.data ?? whRes.data ?? [];
    const defaultWh = warehouses.find((w: any) => w.isDefault) || warehouses[0];
    expect(defaultWh).toBeDefined();
    warehouseId = defaultWh.id;
  });

  // ─── Goods Receipts ───

  describe('POST /stock/goods-receipts', () => {
    it('should create a goods receipt', async () => {
      const res = await client.post('/stock/goods-receipts', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_HN,
        warehouseId,
        receiptDate: new Date().toISOString().split('T')[0],
        receivedBy: userId,
        receivedByName: 'E2E Tester',
        notes: 'E2E test receipt',
        items: [
          { itemId: seededItemIds['AM-0001'], quantity: 50, unitPrice: 3500 },
          { itemId: seededItemIds['MB-0001'], quantity: 20, unitPrice: 7000 },
        ],
      });
      expect(res.status).toBe(201);
      const receipt = res.data?.data ?? res.data;
      expect(receipt.id).toBeDefined();
      expect(receipt.receiptNumber).toBeDefined();
      createdReceiptId = receipt.id;
    });
  });

  describe('GET /stock/goods-receipts', () => {
    it('should list goods receipts', async () => {
      const res = await client.get('/stock/goods-receipts', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
      const receipts = res.data?.data ?? res.data ?? [];
      expect(Array.isArray(receipts)).toBe(true);
      expect(receipts.length).toBeGreaterThan(0);
    });
  });

  describe('GET /stock/goods-receipts/:id', () => {
    it('should get receipt detail with items', async () => {
      expect(createdReceiptId).toBeDefined();
      const res = await client.get(`/stock/goods-receipts/${createdReceiptId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
      const receipt = res.data?.data ?? res.data;
      expect(receipt.items).toBeDefined();
      expect(receipt.items.length).toBe(2);
    });
  });

  // ─── Stock Issues ───

  describe('POST /stock/issues', () => {
    it('should create a stock issue', async () => {
      const res = await client.post('/stock/issues', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_HN,
        issueType: 'ROOM_AMENITY',
        department: 'Housekeeping',
        issueDate: new Date().toISOString().split('T')[0],
        issuedBy: userId,
        issuedByName: 'E2E Tester',
        notes: 'E2E test issue',
        items: [
          { itemId: seededItemIds['AM-0001'], quantity: 5 },
        ],
      });
      expect(res.status).toBe(201);
      const issue = res.data?.data ?? res.data;
      expect(issue.id).toBeDefined();
      expect(issue.issueNumber).toBeDefined();
    });

    it('should reject issue exceeding stock', async () => {
      const res = await client.post('/stock/issues', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_HN,
        issueType: 'OTHER',
        issueDate: new Date().toISOString().split('T')[0],
        issuedBy: userId,
        items: [
          { itemId: seededItemIds['AM-0001'], quantity: 999999 },
        ],
      });
      // Should fail with insufficient stock
      expect(res.status).toBe(400);
    });

    it('should allow issue with forceOverride', async () => {
      // Create a test item with known low stock
      const itemCode = `E2E-OVR-${Date.now()}`;
      const createItem = await client.post('/stock/items', {
        tenantId: TENANT_ID, code: itemCode, name: 'Override Test', category: 'OTHER', unit: 'piece',
      });
      const itemId = (createItem.data?.data ?? createItem.data).id;

      // Receipt with 1 unit
      await client.post('/stock/goods-receipts', {
        tenantId: TENANT_ID, hotelId: HOTEL_HN, warehouseId,
        receiptDate: new Date().toISOString().split('T')[0],
        receivedBy: userId,
        items: [{ itemId, quantity: 1, unitPrice: 1000 }],
      });

      // Issue 5 (exceeds) with override
      const res = await client.post('/stock/issues', {
        tenantId: TENANT_ID, hotelId: HOTEL_HN,
        issueType: 'OTHER',
        issueDate: new Date().toISOString().split('T')[0],
        issuedBy: userId,
        forceOverride: true,
        overrideAuthorizedBy: userId,
        items: [{ itemId, quantity: 5 }],
      });
      expect(res.status).toBe(201);
      const issue = res.data?.data ?? res.data;
      expect(issue.isOverride).toBe(true);
    });
  });

  describe('GET /stock/issues', () => {
    it('should list stock issues', async () => {
      const res = await client.get('/stock/issues', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
      const issues = res.data?.data ?? res.data ?? [];
      expect(issues.length).toBeGreaterThan(0);
    });

    it('should filter by issueType', async () => {
      const res = await client.get('/stock/issues', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN, issueType: 'ROOM_AMENITY' },
      });
      expect(res.status).toBe(200);
    });
  });

  // ─── Stock Adjustments ───

  describe('POST /stock/adjustments', () => {
    it('should create a damage adjustment', async () => {
      const res = await client.post('/stock/adjustments', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_HN,
        adjustmentType: 'DAMAGE',
        adjustmentDate: new Date().toISOString().split('T')[0],
        performedBy: userId,
        performedByName: 'E2E Tester',
        notes: 'E2E damage test',
        items: [
          { itemId: seededItemIds['AM-0001'], quantityChange: -2, reason: 'E2E test damage' },
        ],
      });
      expect(res.status).toBe(201);
      const adj = res.data?.data ?? res.data;
      expect(adj.id).toBeDefined();
    });
  });

  describe('GET /stock/adjustments', () => {
    it('should list adjustments', async () => {
      const res = await client.get('/stock/adjustments', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
    });
  });

  // ─── Alerts ───

  describe('GET /stock/alerts/low-stock', () => {
    it('should return low stock alerts', async () => {
      const res = await client.get('/stock/alerts/low-stock', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
    });
  });
});
