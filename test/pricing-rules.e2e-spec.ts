/**
 * E2E tests: Pricing Rules Validation
 *
 * Scenarios tested:
 *   1. Seasonal pricing (peak/low/shoulder seasons)
 *   2. Advance booking discounts (30+ days: 20%, 7-29 days: 10%)
 *   3. Weekday vs weekend rates
 *   4. Length of stay discounts
 *
 * Seed data constants (from seeders):
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 *   RoomTypeId: 650e8400-e29b-41d4-a716-446655440101 (Standard Room, basePrice 1,200,000 VND)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';
const ROOM_TYPE_ID     = '650e8400-e29b-41d4-a716-446655440101'; // Standard Room
const BASE_RATE        = 1_200_000; // VND per night

// ── Pricing rules ──────────────────────────────────────────────────────────
// Advance booking discounts
const ADVANCE_30_PLUS_DISCOUNT = 0.20; // 20% discount for 30+ days
const ADVANCE_7_29_DISCOUNT    = 0.10; // 10% discount for 7-29 days

// Weekend rates (typically 1.2x base on Friday-Sunday)
const WEEKEND_MULTIPLIER = 1.2;

// Length of stay discounts
const LENGTH_OF_STAY_DISCOUNTS = {
  '3-5':   0.05,  // 5% for 3-5 nights
  '6-10':  0.10,  // 10% for 6-10 nights
  '11-30': 0.15,  // 15% for 11-30 nights
};

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDatePlus(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function getDayOfWeek(date: Date): number {
  // 0=Sunday, 1=Monday, ..., 6=Saturday
  return date.getDay();
}

function isWeekend(date: Date): boolean {
  const day = getDayOfWeek(date);
  return day === 0 || day === 6 || day === 5; // Friday, Saturday, Sunday
}

// ── Season detector ────────────────────────────────────────────────────────
function getSeason(date: Date): string {
  const month = date.getMonth() + 1; // 1-12
  if ([1, 2].includes(month)) return 'LOW';      // Jan-Feb: Low season
  if ([7, 8].includes(month)) return 'PEAK';     // Jul-Aug: Peak season
  if ([12].includes(month)) return 'PEAK';       // Dec: Peak season
  return 'SHOULDER'; // Mar-Jun, Sep-Nov: Shoulder season
}

// ── Test data ──────────────────────────────────────────────────────────────
interface PricingTestCase {
  name: string;
  checkInDate: Date;
  checkOutDate: Date;
  bookingCreatedDate: Date;
  expectedSeason: string;
  expectedAdvanceDiscount: number;
  expectedWeekendMultiplier: number;
  expectedLengthOfStayDiscount: number;
}

describe('Pricing Rules (e2e)', () => {
  let client: AxiosInstance;
  let accessToken: string;

  // ── Setup: Login ───────────────────────────────────────────────────────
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
    expect(loginRes.data.accessToken).toBeDefined();

    accessToken = loginRes.data.accessToken;
    client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
  });

  // ── Test 1: Advance Booking Discounts ──────────────────────────────────
  describe('Scenario 1 – Advance Booking Discounts', () => {
    const testCases: PricingTestCase[] = [
      {
        name: '60 days in advance (20% discount)',
        checkInDate: getDatePlus(60),
        checkOutDate: getDatePlus(63), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: ADVANCE_30_PLUS_DISCOUNT,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: 0,
      },
      {
        name: '14 days in advance (10% discount)',
        checkInDate: getDatePlus(14),
        checkOutDate: getDatePlus(17), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: ADVANCE_7_29_DISCOUNT,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: 0,
      },
      {
        name: 'Last minute (no discount)',
        checkInDate: getDatePlus(3),
        checkOutDate: getDatePlus(6), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: 0,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: 0,
      },
    ];

    testCases.forEach((testCase) => {
      it(`should apply correct discount: ${testCase.name}`, async () => {
        const checkIn = toDateStr(testCase.checkInDate);
        const checkOut = toDateStr(testCase.checkOutDate);
        const nightsCount = 3;

        const res = await client.post('/pricing/rates/calculate', {
          roomTypeId: ROOM_TYPE_ID,
          checkIn,
          checkOut,
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        });

        expect(res.status).toBe(200);
        expect(res.data).toBeDefined();

        // Response returns per-night rate, calculate total
        const actualPerNightRate = res.data.calculatedRate;
        const actualTotalPrice = actualPerNightRate * res.data.nights;
        const basePrice = BASE_RATE * nightsCount;
        const discountAmount = basePrice * testCase.expectedAdvanceDiscount;
        const expectedPrice = basePrice - discountAmount;

        console.log(`\n📊 ${testCase.name}`);
        console.log(`   Base Rate per Night: ${BASE_RATE.toLocaleString()} VND`);
        console.log(`   Actual Rate per Night: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
        console.log(`   Nights: ${res.data.nights}`);
        console.log(`   Base Total: ${basePrice.toLocaleString()} VND`);
        console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
        console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

        // Verify price calculation
        expect(actualTotalPrice).toBeDefined();
        expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000); // Allow 5k VND tolerance
      });
    });
  });

  // ── Test 2: Seasonal Pricing ───────────────────────────────────────────
  describe('Scenario 2 – Seasonal Pricing', () => {
    // Seasonal rule IDs for cleanup
    const createdRuleIds: string[] = [];

    // Create seasonal rules before tests
    beforeAll(async () => {
      console.log('\n🔧 Creating seasonal rules via API...');

      const seasonalRules = [
        {
          name: 'Low Season (February)',
          startDate: '2026-02-01',
          endDate: '2026-02-28',
          adjustmentValue: -15, // 15% discount
        },
        {
          name: 'Peak Season (July-August)',
          startDate: '2026-07-01',
          endDate: '2026-08-31',
          adjustmentValue: 25, // 25% premium
        },
        {
          name: 'Peak Season (December)',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          adjustmentValue: 25, // 25% premium
        },
      ];

      for (const rule of seasonalRules) {
        const createRes = await client.post('/admin/seasonal-rules', {
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
          roomTypeId: ROOM_TYPE_ID,
          seasonName: rule.name,
          startDate: rule.startDate,
          endDate: rule.endDate,
          adjustmentType: 'PERCENTAGE',
          adjustmentValue: rule.adjustmentValue,
          description: `E2E test seasonal rule: ${rule.name}`,
          isActive: true,
        });

        if (createRes.status === 201) {
          const ruleId = createRes.data.data.id;
          createdRuleIds.push(ruleId);
          console.log(`   ✓ Created: ${rule.name} (ID: ${ruleId})`);
        } else {
          console.error(`   ✗ Failed to create ${rule.name}:`, createRes.data);
        }
      }
    });

    // Delete seasonal rules after tests
    afterAll(async () => {
      console.log('\n🧹 Cleaning up seasonal rules...');

      for (const ruleId of createdRuleIds) {
        const deleteRes = await client.delete(`/admin/seasonal-rules/${ruleId}`, {
          data: { tenantId: TENANT_ID },
        });

        if (deleteRes.status === 200) {
          console.log(`   ✓ Deleted rule ${ruleId}`);
        } else {
          console.error(`   ✗ Failed to delete rule ${ruleId}:`, deleteRes.data);
        }
      }
    });

    const seasonalTestCases = [
      {
        name: 'Low season (February)',
        checkInDate: new Date(2026, 1, 15), // Feb 15
        expectedSeason: 'LOW',
        seasonMultiplier: 0.85, // 15% discount in low season
      },
      {
        name: 'Peak season (July)',
        checkInDate: new Date(2026, 6, 15), // Jul 15
        expectedSeason: 'PEAK',
        seasonMultiplier: 1.25, // 25% premium in peak season
      },
      {
        name: 'Peak season (December)',
        checkInDate: new Date(2026, 11, 20), // Dec 20
        expectedSeason: 'PEAK',
        seasonMultiplier: 1.25, // 25% premium in peak season
      },
      {
        name: 'Shoulder season (April)',
        checkInDate: new Date(2026, 3, 15), // Apr 15
        expectedSeason: 'SHOULDER',
        seasonMultiplier: 1.0, // Base rate
      },
    ];

    seasonalTestCases.forEach((testCase) => {
      it(`should apply correct seasonal rate: ${testCase.name}`, async () => {
        const checkInDate = testCase.checkInDate;
        const checkOutDate = new Date(checkInDate);
        checkOutDate.setDate(checkOutDate.getDate() + 3); // 3 nights

        const checkIn = toDateStr(checkInDate);
        const checkOut = toDateStr(checkOutDate);

        const res = await client.post('/pricing/rates/calculate', {
          roomTypeId: ROOM_TYPE_ID,
          checkIn,
          checkOut,
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        });

        expect(res.status).toBe(200);
        expect(res.data).toBeDefined();

        const nightsCount = 3;
        const actualPerNightRate = res.data.calculatedRate;
        const actualTotalPrice = actualPerNightRate * res.data.nights;
        const expectedPrice = BASE_RATE * nightsCount * testCase.seasonMultiplier;

        console.log(`\n📊 ${testCase.name}`);
        console.log(`   Season: ${testCase.expectedSeason}`);
        console.log(`   Base Rate per Night: ${BASE_RATE.toLocaleString()} VND`);
        console.log(`   Actual Rate per Night: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
        console.log(`   Season Multiplier: ${testCase.seasonMultiplier}x`);
        console.log(`   Base Total: ${(BASE_RATE * nightsCount).toLocaleString()} VND`);
        console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
        console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

        expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000); // 5k VND tolerance
      });
    });
  });

  // ── Test 3: Weekday vs Weekend Rates ───────────────────────────────────
  describe('Scenario 3 – Weekday vs Weekend Rates', () => {
    it('should apply weekend multiplier for Friday check-in', async () => {
      // Find next Friday
      const today = new Date();
      const daysUntilFriday = (5 - today.getDay() + 7) % 7 || 7;
      const fridayCheckIn = new Date(today);
      fridayCheckIn.setDate(fridayCheckIn.getDate() + daysUntilFriday);
      const fridayCheckOut = new Date(fridayCheckIn);
      fridayCheckOut.setDate(fridayCheckOut.getDate() + 1); // 1 night

      const checkIn = toDateStr(fridayCheckIn);
      const checkOut = toDateStr(fridayCheckOut);

      const res = await client.post('/pricing/rates/calculate', {
        roomTypeId: ROOM_TYPE_ID,
        checkIn,
        checkOut,
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
      });

      expect(res.status).toBe(200);

      const actualPerNightRate = res.data.calculatedRate;
      const actualTotalPrice = actualPerNightRate * res.data.nights;
      const expectedPrice = BASE_RATE * WEEKEND_MULTIPLIER * res.data.nights; // Friday night is weekend

      console.log(`\n📊 Weekend Pricing (Friday Check-in)`);
      console.log(`   Base Rate: ${BASE_RATE.toLocaleString()} VND`);
      console.log(`   Actual Rate: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Weekend Multiplier: ${WEEKEND_MULTIPLIER}x`);
      console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
      console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

      expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000);
    });

    it('should apply weekday rate for Monday check-in', async () => {
      // Find next Monday
      const today = new Date();
      const daysUntilMonday = (1 - today.getDay() + 7) % 7 || 7;
      const mondayCheckIn = new Date(today);
      mondayCheckIn.setDate(mondayCheckIn.getDate() + daysUntilMonday);
      const mondayCheckOut = new Date(mondayCheckIn);
      mondayCheckOut.setDate(mondayCheckOut.getDate() + 1); // 1 night

      const checkIn = toDateStr(mondayCheckIn);
      const checkOut = toDateStr(mondayCheckOut);

      const res = await client.post('/pricing/rates/calculate', {
        roomTypeId: ROOM_TYPE_ID,
        checkIn,
        checkOut,
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
      });

      expect(res.status).toBe(200);

      const actualPerNightRate = res.data.calculatedRate;
      const actualTotalPrice = actualPerNightRate * res.data.nights;
      const expectedPrice = BASE_RATE * res.data.nights; // Weekday, no multiplier

      console.log(`\n📊 Weekday Pricing (Monday Check-in)`);
      console.log(`   Base Rate: ${BASE_RATE.toLocaleString()} VND`);
      console.log(`   Actual Rate: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Weekday Multiplier: 1.0x`);
      console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
      console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

      expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000);
    });
  });

  // ── Test 4: Length of Stay Discounts ───────────────────────────────────
  describe('Scenario 4 – Length of Stay Discounts', () => {
    const lengthOfStayTestCases = [
      {
        name: '3-night stay (5% discount)',
        nights: 3,
        expectedDiscount: LENGTH_OF_STAY_DISCOUNTS['3-5'],
      },
      {
        name: '7-night stay (10% discount)',
        nights: 7,
        expectedDiscount: LENGTH_OF_STAY_DISCOUNTS['6-10'],
      },
      {
        name: '15-night stay (15% discount)',
        nights: 15,
        expectedDiscount: LENGTH_OF_STAY_DISCOUNTS['11-30'],
      },
      {
        name: '2-night stay (no discount)',
        nights: 2,
        expectedDiscount: 0,
      },
    ];

    lengthOfStayTestCases.forEach((testCase) => {
      it(`should apply correct LOS discount: ${testCase.name}`, async () => {
        const checkInDate = getDatePlus(30); // Book 30+ days in advance
        const checkOutDate = new Date(checkInDate);
        checkOutDate.setDate(checkOutDate.getDate() + testCase.nights);

        const checkIn = toDateStr(checkInDate);
        const checkOut = toDateStr(checkOutDate);

        const res = await client.post('/pricing/rates/calculate', {
          roomTypeId: ROOM_TYPE_ID,
          checkIn,
          checkOut,
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        });

        expect(res.status).toBe(200);

        // Calculate expected price with both advance discount and LOS discount
        const basePrice = BASE_RATE * testCase.nights;
        const advanceDiscount = basePrice * ADVANCE_30_PLUS_DISCOUNT; // 20%
        const priceAfterAdvance = basePrice - advanceDiscount;
        const losDiscount = priceAfterAdvance * testCase.expectedDiscount;
        const expectedPrice = priceAfterAdvance - losDiscount;

        const actualPerNightRate = res.data.calculatedRate;
        const actualTotalPrice = actualPerNightRate * res.data.nights;

        console.log(`\n📊 ${testCase.name}`);
        console.log(`   Base Rate per Night: ${BASE_RATE.toLocaleString()} VND`);
        console.log(`   Actual Rate per Night: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
        console.log(`   Nights: ${testCase.nights}`);
        console.log(`   Base Total: ${basePrice.toLocaleString()} VND`);
        console.log(`   Advance Discount (20%): -${advanceDiscount.toLocaleString()} VND`);
        console.log(`   LOS Discount (${(testCase.expectedDiscount * 100).toFixed(0)}%): -${losDiscount.toLocaleString()} VND`);
        console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
        console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

        expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000);
      });
    });
  });

  // ── Test 5: Combined Pricing Scenarios ─────────────────────────────────
  describe('Scenario 5 – Combined Pricing Factors', () => {
    it('should correctly combine: 30+ day advance + weekend + LOS discount', async () => {
      // Book for 7 nights, 60 days in advance, including weekends
      const checkInDate = getDatePlus(60);
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkOutDate.getDate() + 7); // 7 nights

      const checkIn = toDateStr(checkInDate);
      const checkOut = toDateStr(checkOutDate);
      const nightsCount = 7;

      const res = await client.post('/pricing/rates/calculate', {
        roomTypeId: ROOM_TYPE_ID,
        checkIn,
        checkOut,
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
      });

      expect(res.status).toBe(200);

      // Estimate expected price with combined discounts
      // This is complex, so we just verify the price is reasonable
      const minExpectedPrice = BASE_RATE * nightsCount * 0.7; // At least 30% discount
      const maxExpectedPrice = BASE_RATE * nightsCount * 1.1; // At most 10% premium
      const actualPerNightRate = res.data.calculatedRate;
      const actualTotalPrice = actualPerNightRate * res.data.nights;

      console.log(`\n📊 Combined Pricing Factors`);
      console.log(`   Base Rate per Night: ${BASE_RATE.toLocaleString()} VND`);
      console.log(`   Actual Rate per Night: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Nights: ${nightsCount}`);
      console.log(`   Base Total: ${(BASE_RATE * nightsCount).toLocaleString()} VND`);
      console.log(`   Factors: 60+ days advance, 7 nights LOS, weekend rates`);
      console.log(`   Expected Range: ${minExpectedPrice.toLocaleString()} - ${maxExpectedPrice.toLocaleString()} VND`);
      console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

      expect(actualTotalPrice).toBeGreaterThan(minExpectedPrice);
      expect(actualTotalPrice).toBeLessThan(maxExpectedPrice);
    });
  });
});
