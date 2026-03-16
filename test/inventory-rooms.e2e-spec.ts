/**
 * E2E tests: Inventory Rooms CRUD
 *
 * Flow: login as hotel manager → list rooms → create room → list rooms → delete room
 *
 * Seed data (from inventory-service & auth-service seeders):
 *   - Manager:   manager@grandhotelhanoi.com / abc@1234
 *   - TenantId:  550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   - HotelId:   550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   - RoomTypeId:650e8400-e29b-41d4-a716-446655440101 (Standard Room – Grand Hotel Hanoi)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// Seed data constants
const MANAGER_EMAIL = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID = '650e8400-e29b-41d4-a716-446655440101'; // Standard Room – Grand Hotel Hanoi

describe('Inventory Rooms (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;
  let createdRoomId: string;

  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true, // let tests assert status codes manually
    });

    // Login as hotel manager
    const loginRes = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;

    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  describe('POST /auth/login', () => {
    it('should return 401 for wrong password', async () => {
      const res = await client.post('/auth/login', {
        email: MANAGER_EMAIL,
        password: 'wrongpassword',
      });
      expect(res.status).toBe(401);
    });

    it('should login as hotel manager and return access token', async () => {
      const res = await client.post('/auth/login', {
        email: MANAGER_EMAIL,
        password: MANAGER_PASSWORD,
      });
      expect(res.status).toBe(200);
      expect(res.data.accessToken).toBeDefined();
      expect(typeof res.data.accessToken).toBe('string');
    });
  });

  describe('GET /inventory/rooms', () => {
    it('should list rooms for the hotel', async () => {
      const res = await client.get('/inventory/rooms', {
        params: { hotelId: HOTEL_ID, tenantId: TENANT_ID },
      });

      expect(res.status).toBe(200);
      expect(res.data).toBeDefined();

      // Response may be paginated or a plain array
      const rooms = Array.isArray(res.data) ? res.data : res.data.rooms ?? res.data.data ?? [];
      expect(Array.isArray(rooms)).toBe(true);
    });
  });

  describe('POST /inventory/rooms', () => {
    it('should create a new room', async () => {
      const payload = {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        roomNumber: `E2E-${Date.now()}`,
        roomTypeId: ROOM_TYPE_ID,
        floor: 5,
        description: 'E2E test room – auto-created',
        maxOccupancy: 2,
      };

      const res = await client.post('/inventory/rooms', payload);

      expect(res.status).toBe(201);
      expect(res.data).toBeDefined();
      expect(res.data.id).toBeDefined();
      expect(res.data.roomNumber).toBe(payload.roomNumber);
      expect(res.data.floor).toBe(payload.floor);

      createdRoomId = res.data.id;
    });

    it('should reject creation without required fields', async () => {
      const res = await client.post('/inventory/rooms', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        // missing roomNumber, roomTypeId, floor
      });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /inventory/rooms (after create)', () => {
    it('should include the newly created room (verify via GET by ID since list is paginated)', async () => {
      expect(createdRoomId).toBeDefined();

      // List endpoint is paginated (max 50) — verify room exists via direct GET
      const res = await client.get(`/inventory/rooms/${createdRoomId}`, {
        params: { tenantId: TENANT_ID, hotelId: HOTEL_ID },
      });

      expect(res.status).toBe(200);
      const room = res.data.data ?? res.data;
      expect(room.id).toBe(createdRoomId);
    });
  });

  describe('GET /inventory/rooms/:id', () => {
    it('should return the created room by id', async () => {
      expect(createdRoomId).toBeDefined();

      const res = await client.get(`/inventory/rooms/${createdRoomId}`);

      expect(res.status).toBe(200);
      expect(res.data.id).toBe(createdRoomId);
    });
  });

  describe('DELETE /inventory/rooms/:id', () => {
    it('should delete the created room', async () => {
      expect(createdRoomId).toBeDefined();

      const res = await client.delete(`/inventory/rooms/${createdRoomId}`, {
        params: { tenantId: TENANT_ID },
      });

      expect(res.status).toBe(204);
    });

    it('should return 204 or 400 or 404 when deleting already-deleted room', async () => {
      const res = await client.delete(`/inventory/rooms/${createdRoomId}`, {
        params: { tenantId: TENANT_ID },
      });

      expect([204, 400, 404]).toContain(res.status);
    });
  });
});
