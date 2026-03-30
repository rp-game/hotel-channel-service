/**
 * E2E tests: Stock Catalog (Items + Suppliers) + Warehouses
 *
 * Items and Suppliers are tenant-level (no hotelId).
 * Warehouses have scope: HOTEL or CHAIN.
 *
 * Seed data:
 *   - Chain Owner: manager@grandhotelchain.com / abc@1234
 *   - Hotel Manager: manager@grandhotelhanoi.com / abc@1234
 *   - TenantId:  550e8400-e29b-41d4-a716-446655440001
 *   - Hotel HN:  550e8400-e29b-41d4-a716-446655440010
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';
const CHAIN_OWNER_EMAIL = 'manager@grandhotelchain.com';
const CHAIN_OWNER_PASSWORD = 'abc@1234';
const HOTEL_MANAGER_EMAIL = 'manager@grandhotelhanoi.com';
const HOTEL_MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_HN = '550e8400-e29b-41d4-a716-446655440010';

describe('Stock Catalog & Warehouse (e2e)', () => {
  let chainClient: AxiosInstance;
  let hotelClient: AxiosInstance;
  let createdItemId: string;
  let createdSupplierId: string;
  let createdWarehouseId: string;

  beforeAll(async () => {
    // Login as CHAIN_OWNER
    chainClient = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    const chainLogin = await chainClient.post('/auth/login', {
      email: CHAIN_OWNER_EMAIL, password: CHAIN_OWNER_PASSWORD,
    });
    expect(chainLogin.status).toBe(200);
    chainClient.defaults.headers.common['Authorization'] = `Bearer ${chainLogin.data.accessToken}`;

    // Login as HOTEL_MANAGER
    hotelClient = axios.create({ baseURL: BASE_URL, validateStatus: () => true });
    const hotelLogin = await hotelClient.post('/auth/login', {
      email: HOTEL_MANAGER_EMAIL, password: HOTEL_MANAGER_PASSWORD,
    });
    expect(hotelLogin.status).toBe(200);
    hotelClient.defaults.headers.common['Authorization'] = `Bearer ${hotelLogin.data.accessToken}`;
  });

  // ─── Items (tenant-level) ───

  describe('GET /stock/items', () => {
    it('should list items by tenantId (no hotelId)', async () => {
      const res = await chainClient.get('/stock/items', {
        params: { tenantId: TENANT_ID, isActive: true },
      });
      expect(res.status).toBe(200);
      const items = res.data?.data ?? res.data ?? [];
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThan(0);
    });

    it('should filter by category', async () => {
      const res = await chainClient.get('/stock/items', {
        params: { tenantId: TENANT_ID, category: 'AMENITY' },
      });
      expect(res.status).toBe(200);
      const items = res.data?.data ?? res.data ?? [];
      expect(items.every((i: any) => i.category === 'AMENITY')).toBe(true);
    });

    it('should search by name', async () => {
      const res = await chainClient.get('/stock/items', {
        params: { tenantId: TENANT_ID, search: 'Coca' },
      });
      expect(res.status).toBe(200);
      const items = res.data?.data ?? res.data ?? [];
      expect(items.length).toBeGreaterThan(0);
      expect(items[0].name.toLowerCase()).toContain('coca');
    });
  });

  describe('POST /stock/items', () => {
    it('should create a new item (tenant-level)', async () => {
      const code = `E2E-${Date.now()}`;
      const res = await chainClient.post('/stock/items', {
        tenantId: TENANT_ID,
        code,
        name: 'E2E Test Item',
        category: 'OTHER',
        unit: 'piece',
        reorderLevel: 10,
      });
      expect(res.status).toBe(201);
      const item = res.data?.data ?? res.data;
      expect(item.id).toBeDefined();
      expect(item.code).toBe(code);
      expect(item.tenantId).toBe(TENANT_ID);
      createdItemId = item.id;
    });

    it('should reject duplicate code', async () => {
      const res = await chainClient.post('/stock/items', {
        tenantId: TENANT_ID,
        code: 'AM-0001', // exists in seeder
        name: 'Duplicate',
        category: 'AMENITY',
        unit: 'piece',
      });
      expect(res.status).toBe(409);
    });
  });

  describe('GET /stock/items/:id', () => {
    it('should get item detail', async () => {
      expect(createdItemId).toBeDefined();
      const res = await chainClient.get(`/stock/items/${createdItemId}`, {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
      const item = res.data?.data ?? res.data;
      expect(item.id).toBe(createdItemId);
    });
  });

  describe('PUT /stock/items/:id', () => {
    it('should update item', async () => {
      expect(createdItemId).toBeDefined();
      const res = await chainClient.put(`/stock/items/${createdItemId}`, {
        tenantId: TENANT_ID,
        id: createdItemId,
        name: 'E2E Updated Item',
        reorderLevel: 20,
      });
      expect(res.status).toBe(200);
      const item = res.data?.data ?? res.data;
      expect(item.name).toBe('E2E Updated Item');
      expect(item.reorderLevel).toBe(20);
    });
  });

  describe('DELETE /stock/items/:id', () => {
    it('should soft-delete item', async () => {
      expect(createdItemId).toBeDefined();
      const res = await chainClient.delete(`/stock/items/${createdItemId}`, {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
    });
  });

  // ─── Suppliers (tenant-level) ───

  describe('GET /stock/suppliers', () => {
    it('should list suppliers by tenantId', async () => {
      const res = await chainClient.get('/stock/suppliers', {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
      const suppliers = res.data?.data ?? res.data ?? [];
      expect(Array.isArray(suppliers)).toBe(true);
      expect(suppliers.length).toBeGreaterThan(0);
    });
  });

  describe('POST /stock/suppliers', () => {
    it('should create a new supplier', async () => {
      const res = await chainClient.post('/stock/suppliers', {
        tenantId: TENANT_ID,
        name: `E2E Supplier ${Date.now()}`,
        phone: '0900000000',
      });
      expect(res.status).toBe(201);
      const supplier = res.data?.data ?? res.data;
      expect(supplier.id).toBeDefined();
      createdSupplierId = supplier.id;
    });
  });

  describe('DELETE /stock/suppliers/:id', () => {
    it('should soft-delete supplier', async () => {
      expect(createdSupplierId).toBeDefined();
      const res = await chainClient.delete(`/stock/suppliers/${createdSupplierId}`, {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
    });
  });

  // ─── Warehouses ───

  describe('GET /stock/warehouses', () => {
    it('should list hotel warehouses', async () => {
      const res = await chainClient.get('/stock/warehouses', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
      const warehouses = res.data?.data ?? res.data ?? [];
      expect(Array.isArray(warehouses)).toBe(true);
      expect(warehouses.length).toBeGreaterThan(0);
      expect(warehouses.every((w: any) => w.scope === 'HOTEL')).toBe(true);
    });

    it('should list chain warehouses', async () => {
      const res = await chainClient.get('/stock/warehouses', {
        params: { tenantId: TENANT_ID, scope: 'CHAIN' },
      });
      expect(res.status).toBe(200);
      const warehouses = res.data?.data ?? res.data ?? [];
      expect(warehouses.length).toBeGreaterThan(0);
      expect(warehouses.every((w: any) => w.scope === 'CHAIN')).toBe(true);
    });
  });

  describe('POST /stock/warehouses', () => {
    it('should create a hotel warehouse', async () => {
      const res = await chainClient.post('/stock/warehouses', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_HN,
        name: `E2E Warehouse ${Date.now()}`,
        scope: 'HOTEL',
      });
      expect(res.status).toBe(201);
      const wh = res.data?.data ?? res.data;
      expect(wh.id).toBeDefined();
      expect(wh.scope).toBe('HOTEL');
      createdWarehouseId = wh.id;
    });

    it('should create a chain warehouse', async () => {
      const res = await chainClient.post('/stock/warehouses', {
        tenantId: TENANT_ID,
        name: `E2E Chain WH ${Date.now()}`,
        scope: 'CHAIN',
        location: 'E2E City',
      });
      expect(res.status).toBe(201);
      const wh = res.data?.data ?? res.data;
      expect(wh.scope).toBe('CHAIN');
      expect(wh.location).toBe('E2E City');
    });
  });

  describe('PUT /stock/warehouses/:id', () => {
    it('should update warehouse name and location', async () => {
      expect(createdWarehouseId).toBeDefined();
      const res = await chainClient.put(`/stock/warehouses/${createdWarehouseId}`, {
        tenantId: TENANT_ID,
        id: createdWarehouseId,
        name: 'E2E Warehouse Updated',
        location: 'Updated Location',
      });
      expect(res.status).toBe(200);
      const wh = res.data?.data ?? res.data;
      expect(wh.name).toBe('E2E Warehouse Updated');
    });
  });

  describe('DELETE /stock/warehouses/:id', () => {
    it('should soft-delete warehouse', async () => {
      expect(createdWarehouseId).toBeDefined();
      const res = await chainClient.delete(`/stock/warehouses/${createdWarehouseId}`, {
        params: { tenantId: TENANT_ID },
      });
      expect(res.status).toBe(200);
    });

    it('should no longer appear in list after deletion', async () => {
      const res = await chainClient.get('/stock/warehouses', {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
      });
      expect(res.status).toBe(200);
      const warehouses = res.data?.data ?? res.data ?? [];
      const found = warehouses.find((w: any) => w.id === createdWarehouseId);
      expect(found).toBeUndefined();
    });
  });

  // ─── Stock Take ───

  describe('Stock Take', () => {
    let stockTakeId: string;
    let seedItemId: string;

    beforeAll(async () => {
      // Get a seed item and its current stock level
      const res = await chainClient.get('/stock/items', {
        params: { tenantId: TENANT_ID, isActive: true, limit: 1 },
      });
      const items = res.data?.data ?? res.data ?? [];
      seedItemId = items[0]?.id;
    });

    let seedItemSystemQty = 0;

    describe('POST /stock/takes', () => {
      it('should create a stock take (DRAFT)', async () => {
        expect(seedItemId).toBeDefined();
        // Get system qty first to avoid stock overflow on approve
        const itemRes = await chainClient.get(`/stock/items/${seedItemId}`, {
          params: { tenantId: TENANT_ID },
        });
        const item = itemRes.data?.data ?? itemRes.data;
        seedItemSystemQty = Number(item?.currentStock ?? 100);
        // Use systemQty - 1 to create small -1 variance within warehouse limits
        const actualQuantity = Math.max(0, seedItemSystemQty - 1);

        const res = await chainClient.post('/stock/takes', {
          tenantId: TENANT_ID,
          hotelId: HOTEL_HN,
          takeDate: new Date().toISOString().split('T')[0],
          category: 'AMENITY',
          performedByName: 'E2E Tester',
          items: [{ itemId: seedItemId, actualQuantity }],
        });
        expect(res.status).toBe(201);
        const take = res.data?.data ?? res.data;
        expect(take.id).toBeDefined();
        expect(take.status).toBe('DRAFT');
        expect(take.takeNumber).toMatch(/^ST-/);
        stockTakeId = take.id;
      });

      it('should reject stock take with missing required fields', async () => {
        const res = await chainClient.post('/stock/takes', {
          tenantId: TENANT_ID,
          hotelId: HOTEL_HN,
          // missing takeDate and items
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    });

    describe('GET /stock/takes', () => {
      it('should list stock takes for hotel', async () => {
        const res = await chainClient.get('/stock/takes', {
          params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
        });
        expect(res.status).toBe(200);
        const takes = res.data?.data ?? res.data ?? [];
        expect(Array.isArray(takes)).toBe(true);
        expect(takes.length).toBeGreaterThan(0);
      });
    });

    describe('GET /stock/takes/:id', () => {
      it('should get stock take detail with items', async () => {
        expect(stockTakeId).toBeDefined();
        const res = await chainClient.get(`/stock/takes/${stockTakeId}`, {
          params: { tenantId: TENANT_ID, hotelId: HOTEL_HN },
        });
        expect(res.status).toBe(200);
        const take = res.data?.data ?? res.data;
        expect(take.id).toBe(stockTakeId);
        expect(Array.isArray(take.items)).toBe(true);
        expect(take.items.length).toBeGreaterThan(0);
        expect(take.items[0].systemQuantity).toBeDefined();
        expect(Number(take.items[0].actualQuantity)).toBe(Math.max(0, seedItemSystemQty - 1));
        expect(take.items[0].variance).toBeDefined();
      });
    });

    describe('POST /stock/takes/:id/approve', () => {
      it('should approve the stock take', async () => {
        expect(stockTakeId).toBeDefined();
        const res = await chainClient.post(`/stock/takes/${stockTakeId}/approve`, {
          tenantId: TENANT_ID,
          hotelId: HOTEL_HN,
          id: stockTakeId,
          approvedBy: '650e8400-e29b-41d4-a716-446655440052',
          approvedByName: 'E2E Approver',
        });
        expect(res.status).toBeLessThan(300);
        const take = res.data?.data ?? res.data;
        expect(take.status).toBe('APPROVED');
        expect(take.approvedAt).toBeDefined();
      });

      it('should reject approving an already-approved stock take', async () => {
        const res = await chainClient.post(`/stock/takes/${stockTakeId}/approve`, {
          tenantId: TENANT_ID,
          hotelId: HOTEL_HN,
          id: stockTakeId,
          approvedBy: '650e8400-e29b-41d4-a716-446655440052',
          approvedByName: 'E2E Approver',
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
      });
    });
  });
});
