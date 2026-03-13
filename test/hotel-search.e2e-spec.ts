/**
 * E2E tests: Hotel Search by Province
 *
 * Tests the inventory.hotels.search NATS pattern via
 * GET /api/inventory/hotels/search endpoint.
 *
 * Seed data:
 *   Chain 1 (Grand Hotels):  550e8400-e29b-41d4-a716-446655440001
 *     - Grand Hotel Hanoi      (province_id=1, Hà Nội)
 *     - Grand Hotel Sai Gon    (province_id=2, Hồ Chí Minh)
 *     - Grand Hotel Da Nang    (province_id=3, Đà Nẵng)
 *   Chain 2 (Boutique Hotels): 550e8400-e29b-41d4-a716-446655440002
 *     - Boutique Hotel Hoan Kiem  (province_id=1, Hà Nội)
 *     - Boutique Hotel District 1 (province_id=2, Hồ Chí Minh)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const GRAND_CHAIN_ID   = '550e8400-e29b-41d4-a716-446655440001';
const BOUTIQUE_CHAIN_ID = '550e8400-e29b-41d4-a716-446655440002';
const PROVINCE_HANOI   = 1;
const PROVINCE_HCM     = 2;
const PROVINCE_DANANG  = 3;

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}
const futureDate = new Date();
futureDate.setDate(futureDate.getDate() + 30);
const checkIn = toDateStr(futureDate);
const checkOutDate = new Date(futureDate);
checkOutDate.setDate(checkOutDate.getDate() + 2);
const checkOut = toDateStr(checkOutDate);

describe('Hotel Search (e2e)', () => {
  let client: AxiosInstance;

  beforeAll(async () => {
    client = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true,
    });
  });

  // ── 1. Basic search — all hotels in chain ──────────────────────────────
  describe('Search all hotels in chain', () => {
    it('should return all Grand Hotels (3 hotels)', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          adults: 2,
        },
      });

      expect(res.status).toBe(200);
      const data = res.data;
      expect(data).toBeDefined();
      expect(data.hotels).toBeDefined();
      expect(Array.isArray(data.hotels)).toBe(true);
      expect(data.hotels.length).toBe(3);
      expect(data.total).toBe(3);
      expect(data.page).toBe(1);

      // Each hotel should have required fields
      for (const hotel of data.hotels) {
        expect(hotel.id).toBeDefined();
        expect(hotel.name).toBeDefined();
        expect(hotel.address).toBeDefined();
        expect(hotel.city).toBeDefined();
        expect(hotel.checkInTime).toBeDefined();
        expect(hotel.checkOutTime).toBeDefined();
        expect(hotel.currency).toBeDefined();
        expect(typeof hotel.available).toBe('boolean');
        expect(typeof hotel.totalRoomTypes).toBe('number');
        expect(typeof hotel.availableRoomTypes).toBe('number');
        expect(typeof hotel.numberOfNights).toBe('number');
        expect(hotel.numberOfNights).toBe(2);
      }
    });

    it('should return all Boutique Hotels (2 hotels)', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: BOUTIQUE_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBe(200);
      expect(res.data.hotels.length).toBe(2);
      expect(res.data.total).toBe(2);
    });
  });

  // ── 2. Filter by province ──────────────────────────────────────────────
  describe('Filter by province', () => {
    it('should return only Grand Hotel Hanoi when filtering by Hà Nội (province 1)', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          provinceId: PROVINCE_HANOI,
        },
      });

      expect(res.status).toBe(200);
      expect(res.data.hotels.length).toBe(1);
      expect(res.data.total).toBe(1);

      const hotel = res.data.hotels[0];
      expect(hotel.name).toContain('Hanoi');
      expect(hotel.provinceId).toBe(PROVINCE_HANOI);
      expect(hotel.provinceName).toBeDefined();
    });

    it('should return only Grand Hotel Sai Gon when filtering by HCM (province 2)', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          provinceId: PROVINCE_HCM,
        },
      });

      expect(res.status).toBe(200);
      expect(res.data.hotels.length).toBe(1);
      expect(res.data.total).toBe(1);
      expect(res.data.hotels[0].name).toContain('Sai Gon');
      expect(res.data.hotels[0].provinceId).toBe(PROVINCE_HCM);
    });

    it('should return only Grand Hotel Da Nang when filtering by Đà Nẵng (province 3)', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          provinceId: PROVINCE_DANANG,
        },
      });

      expect(res.status).toBe(200);
      expect(res.data.hotels.length).toBe(1);
      expect(res.data.total).toBe(1);
      expect(res.data.hotels[0].name).toContain('Da Nang');
    });

    it('should return 0 hotels when filtering by province with no hotels', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          provinceId: 999, // non-existent province
        },
      });

      expect(res.status).toBe(200);
      expect(res.data.hotels.length).toBe(0);
      expect(res.data.total).toBe(0);
    });
  });

  // ── 3. Pricing fields ─────────────────────────────────────────────────
  describe('Pricing and availability fields', () => {
    it('should include lowestPrice and availability info for hotels with rate plans', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBe(200);

      // At least some hotels should have pricing (seeded rate plans exist for Grand Hotels)
      const hotelsWithPrice = res.data.hotels.filter(
        (h: any) => h.lowestPrice !== null,
      );

      if (hotelsWithPrice.length > 0) {
        const hotel = hotelsWithPrice[0];
        expect(hotel.lowestPrice).toBeGreaterThan(0);
        expect(hotel.lowestPricePerNight).toBeGreaterThan(0);
        expect(hotel.lowestPriceRoomTypeName).toBeDefined();
        expect(typeof hotel.lowestPriceRoomTypeName).toBe('string');
        expect(hotel.available).toBe(true);
        expect(hotel.availableRoomTypes).toBeGreaterThan(0);

        // lowestPrice should be lowestPricePerNight × numberOfNights
        expect(hotel.lowestPrice).toBe(
          hotel.lowestPricePerNight * hotel.numberOfNights,
        );
      }
    });
  });

  // ── 4. Sort order ─────────────────────────────────────────────────────
  describe('Sort order', () => {
    it('should sort by price (default) — available first, then by lowestPrice ASC', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          sortBy: 'price',
        },
      });

      expect(res.status).toBe(200);
      const hotels = res.data.hotels;

      // Available hotels should come before unavailable ones
      let seenUnavailable = false;
      for (const h of hotels) {
        if (!h.available) seenUnavailable = true;
        if (seenUnavailable) expect(h.available).toBe(false);
      }

      // Among available hotels, prices should be ascending
      const availableHotels = hotels.filter((h: any) => h.available && h.lowestPrice !== null);
      for (let i = 1; i < availableHotels.length; i++) {
        expect(availableHotels[i].lowestPrice).toBeGreaterThanOrEqual(
          availableHotels[i - 1].lowestPrice,
        );
      }
    });

    it('should sort by name alphabetically', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          sortBy: 'name',
        },
      });

      expect(res.status).toBe(200);
      const names = res.data.hotels.map((h: any) => h.name);
      const sorted = [...names].sort((a: string, b: string) => a.localeCompare(b));
      expect(names).toEqual(sorted);
    });
  });

  // ── 5. Validation ─────────────────────────────────────────────────────
  describe('Validation', () => {
    it('should fail without checkInDate', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should fail without chainId', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          checkInDate: checkIn,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  // ── 6. Cross-chain isolation ──────────────────────────────────────────
  describe('Cross-chain isolation', () => {
    it('should not return Boutique hotels when searching Grand chain', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: GRAND_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBe(200);
      for (const hotel of res.data.hotels) {
        expect(hotel.name).not.toContain('Boutique');
      }
    });

    it('should not return Grand hotels when searching Boutique chain', async () => {
      const res = await client.get('/inventory/hotels/search', {
        params: {
          chainId: BOUTIQUE_CHAIN_ID,
          checkInDate: checkIn,
          checkOutDate: checkOut,
        },
      });

      expect(res.status).toBe(200);
      for (const hotel of res.data.hotels) {
        expect(hotel.name).not.toContain('Grand');
      }
    });
  });
});
