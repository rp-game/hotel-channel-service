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
});
