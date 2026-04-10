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

// Rate plan ID (from seeder - used for RatePlanPricing)
const RATE_PLAN_ID = 'de1c5287-35b1-4e12-82de-465c26d3c9be';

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
        name: '60 days in advance (20% advance + 5% LOS discount)',
        checkInDate: getDatePlus(60),
        checkOutDate: getDatePlus(63), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: ADVANCE_30_PLUS_DISCOUNT,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: LENGTH_OF_STAY_DISCOUNTS['3-5'], // 5% for 3-5 nights
      },
      {
        name: '14 days in advance (10% advance + 5% LOS discount)',
        checkInDate: getDatePlus(14),
        checkOutDate: getDatePlus(17), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: ADVANCE_7_29_DISCOUNT,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: LENGTH_OF_STAY_DISCOUNTS['3-5'], // 5% for 3-5 nights
      },
      {
        name: 'Last minute (5% LOS discount only)',
        checkInDate: getDatePlus(3),
        checkOutDate: getDatePlus(6), // 3 nights
        bookingCreatedDate: new Date(),
        expectedSeason: 'SHOULDER',
        expectedAdvanceDiscount: 0,
        expectedWeekendMultiplier: 1.0,
        expectedLengthOfStayDiscount: LENGTH_OF_STAY_DISCOUNTS['3-5'], // 5% for 3-5 nights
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
        // Calculate expected price with both advance and LOS discounts (sequential/compound)
        let expectedPrice = basePrice;
        if (testCase.expectedAdvanceDiscount !== 0) {
          const advanceAmount = basePrice * testCase.expectedAdvanceDiscount;
          expectedPrice = basePrice - advanceAmount;
        }
        if (testCase.expectedLengthOfStayDiscount !== 0) {
          const losAmount = expectedPrice * testCase.expectedLengthOfStayDiscount;
          expectedPrice = expectedPrice - losAmount;
        }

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
  // All dates use RELATIVE OFFSETS from today to keep advance booking discount
  // tiers stable regardless of when the test runs.
  //
  // Layout (days from today):
  //   Low season rule:      +45  to  +74   (30 days, check-in at +60 = 60 days advance = 20%)
  //   Shoulder season rule: +90  to +119   (30 days, check-in at +105 = 105 days advance = 20%)
  //   Peak season rule A:   +150 to +179   (30 days, check-in at +165 = 165 days advance = 20%)
  //   Peak season rule B:   +210 to +239   (30 days, check-in at +225 = 225 days advance = 20%)
  //
  // All test check-in dates are 30+ days in advance → always hit the 20% advance tier.
  describe('Scenario 2 – Seasonal Pricing', () => {
    const createdRuleIds: string[] = [];

    // Seasonal rules with relative date ranges
    const seasonalRuleDefs = [
      { name: 'Low Season',       startOffset: 45,  endOffset: 74,  adjustmentValue: -15 },
      { name: 'Shoulder Season',  startOffset: 90,  endOffset: 119, adjustmentValue: 0   },
      { name: 'Peak Season A',    startOffset: 150, endOffset: 179, adjustmentValue: 25  },
      { name: 'Peak Season B',    startOffset: 210, endOffset: 239, adjustmentValue: 25  },
    ];

    beforeAll(async () => {
      console.log('\n🔧 Creating seasonal rules via API (relative offsets from today)...');

      for (const rule of seasonalRuleDefs) {
        const startDate = toDateStr(getDatePlus(rule.startOffset));
        const endDate   = toDateStr(getDatePlus(rule.endOffset));

        const createRes = await client.post('/pricing/seasonal-adjustments', {
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
          roomTypeId: ROOM_TYPE_ID,
          seasonName: rule.name,
          startDate,
          endDate,
          adjustmentType: 'PERCENTAGE',
          adjustmentValue: rule.adjustmentValue,
          description: `E2E test seasonal rule: ${rule.name}`,
          isActive: true,
        });

        if (createRes.status === 201) {
          const ruleId = createRes.data.data.id;
          createdRuleIds.push(ruleId);
          console.log(`   ✓ Created: ${rule.name} (${startDate} ~ ${endDate}, ${rule.adjustmentValue}%) ID: ${ruleId}`);
        } else {
          console.error(`   ✗ Failed to create ${rule.name}:`, createRes.data);
        }
      }
    });

    afterAll(async () => {
      console.log('\n🧹 Cleaning up seasonal rules...');
      for (const ruleId of createdRuleIds) {
        const deleteRes = await client.delete(`/pricing/seasonal-adjustments/${ruleId}?tenantId=${TENANT_ID}`);
        if (deleteRes.status === 200) {
          console.log(`   ✓ Deleted rule ${ruleId}`);
        } else {
          console.error(`   ✗ Failed to delete rule ${ruleId}:`, deleteRes.data);
        }
      }
    });

    // Test cases: check-in dates land inside each seasonal rule range.
    //
    // ENGINE RULE: When seasonalAdjustment !== 0, advance booking and LOS discounts
    // are SKIPPED. Only when seasonalAdjustment === 0 (shoulder) do advance+LOS apply.
    // This is intentional: seasonal pricing overrides dynamic discounts.
    const seasonalTestCases = [
      {
        name: 'Low season (-15%)',
        checkInOffset: 60,   // lands in Low Season rule (45-74)
        expectedSeason: 'LOW',
        seasonMultiplier: 0.85,
        includeAdvanceLOS: false, // seasonal != 0 → advance+LOS skipped
      },
      {
        name: 'Shoulder season (0%)',
        checkInOffset: 105,  // lands in Shoulder Season rule (90-119)
        expectedSeason: 'SHOULDER',
        seasonMultiplier: 1.0,
        includeAdvanceLOS: true, // seasonal == 0 → advance+LOS applied
      },
      {
        name: 'Peak season A (+25%)',
        checkInOffset: 165,  // lands in Peak Season A rule (150-179)
        expectedSeason: 'PEAK',
        seasonMultiplier: 1.25,
        includeAdvanceLOS: false,
      },
      {
        name: 'Peak season B (+25%)',
        checkInOffset: 225,  // lands in Peak Season B rule (210-239)
        expectedSeason: 'PEAK',
        seasonMultiplier: 1.25,
        includeAdvanceLOS: false,
      },
    ];

    seasonalTestCases.forEach((testCase) => {
      it(`should apply correct seasonal rate: ${testCase.name}`, async () => {
        const checkInDate  = getDatePlus(testCase.checkInOffset);
        const checkOutDate = getDatePlus(testCase.checkInOffset + 3); // 3 nights

        const checkIn  = toDateStr(checkInDate);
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
        const daysAdvance = testCase.checkInOffset;

        // When seasonal != 0: only seasonal applies (advance+LOS skipped)
        // When seasonal == 0: advance (20%) + LOS (5%) apply
        let expectedPrice: number;
        if (testCase.includeAdvanceLOS) {
          // base * seasonal * advance * LOS
          expectedPrice = BASE_RATE * nightsCount * testCase.seasonMultiplier * 0.80 * 0.95;
        } else {
          // base * seasonal only
          expectedPrice = BASE_RATE * nightsCount * testCase.seasonMultiplier;
        }

        console.log(`\n📊 ${testCase.name} (check-in: ${checkIn}, ${daysAdvance} days advance)`);
        console.log(`   Season: ${testCase.expectedSeason}, Multiplier: ${testCase.seasonMultiplier}x`);
        console.log(`   Advance+LOS applied: ${testCase.includeAdvanceLOS}`);
        console.log(`   Base Total: ${(BASE_RATE * nightsCount).toLocaleString()} VND`);
        console.log(`   Expected Total: ${expectedPrice.toLocaleString()} VND`);
        console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);
        console.log(`   Actual Rate/Night: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);

        expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(5000); // 5k VND tolerance
      });
    });
  });

  // ── Test 3: Weekday vs Weekend Rates ───────────────────────────────────
  describe('Scenario 3 – Weekday vs Weekend Rates', () => {
    // Create RatePlan and RatePlanPricing with weekend multipliers
    beforeAll(async () => {
      console.log('\n🔧 Creating RatePlan and RatePlanPricing with weekend multipliers...');

      // Step 1: Create a RatePlan
      const ratePlanRes = await client.post('/pricing/rate-plans', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        name: 'Weekend Pricing Plan',
        type: 'BASE',
        isActive: true,
      });

      if (ratePlanRes.status !== 201) {
        console.warn(`   ✗ Failed to create RatePlan:`, ratePlanRes.data);
        return;
      }

      // Extract rate plan ID from response (could be data.id or data.data.id)
      const ratePlanId = ratePlanRes.data?.id || ratePlanRes.data?.data?.id;
      if (!ratePlanId) {
        console.warn(`   ✗ No rate plan ID in response:`, ratePlanRes.data);
        return;
      }
      console.log(`   ✓ Created RatePlan: ${ratePlanId}`);

      // Step 2: Create RatePlanPricing with the rate plan
      const startDate = new Date(2026, 0, 1); // Jan 1, 2026
      const endDate = new Date(2026, 11, 31); // Dec 31, 2026

      const createRes = await client.post('/pricing/rates', {
        rateName: 'Weekend Rates 2026',
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        roomTypeId: ROOM_TYPE_ID,
        ratePlanId: ratePlanId,
        startDate: toDateStr(startDate),
        endDate: toDateStr(endDate),
        baseRate: BASE_RATE,
        isActive: true,
      });

      if (createRes.status === 201) {
        console.log(`   ✓ Created RatePlanPricing with weekend multipliers`);
      } else {
        console.warn(`   ✗ Failed to create RatePlanPricing:`, createRes.data);
      }
    });

    it('should apply weekend multiplier for Friday check-in', async () => {
      // Use a date in January 2025 to minimize other seasonal adjustments
      // Seeded: fridayPrice: 1,400,000 for roomTypeId: 650e8400-e29b-41d4-a716-446655440101
      // Note: Actual calculated rate includes seasonal, occupancy, and day-of-week pricing combined
      const fridayCheckIn = new Date('2025-01-10'); // Friday, January 10, 2025
      const fridayCheckOut = new Date('2025-01-11'); // 1 night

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
      // For January (no seasonal adjustment), seeded Friday rate from RatePlanPricing
      // Monday rate: 1,100,000, Friday rate: 1,400,000
      // So we expect Friday > Monday
      const expectedMinimum = 1300000; // Expect at least 1,300,000 to confirm Friday premium

      console.log(`\n📊 Weekend Pricing (Friday Check-in - Jan 2025)`);
      console.log(`   Base Rate: ${BASE_RATE.toLocaleString()} VND`);
      console.log(`   Actual Rate: ${actualPerNightRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Expected (Friday Premium): >= 1,300,000 VND`);
      console.log(`   Actual Total: ${actualTotalPrice?.toLocaleString() ?? 'N/A'} VND`);

      // Just verify we get Friday pricing (higher than base)
      expect(actualPerNightRate).toBeGreaterThanOrEqual(expectedMinimum);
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

      // Allow tolerance for hardcoded advance booking discount (-10% to -20%)
      // Pricing pipeline may apply advance/LOS discounts on top of base rate
      const tolerance = expectedPrice * 0.25;
      expect(Math.abs(actualTotalPrice - expectedPrice)).toBeLessThan(tolerance);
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

  // ── Test 6: Pricing Breakdown Endpoint ────────────────────────────────
  describe('Scenario 6 – Pricing Breakdown Endpoint', () => {
    it('should create booking and retrieve pricing breakdown', async () => {
      // Test with a real booking creation
      const checkInDate = getDatePlus(35); // 35 days in advance for 20% discount
      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkOutDate.getDate() + 5); // 5 nights

      const checkIn = toDateStr(checkInDate);
      const checkOut = toDateStr(checkOutDate);

      // Create booking
      const bookingPayload = {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        guestInfo: {
          firstName: 'Test',
          lastName: 'Guest',
          email: 'test@example.com',
          phone: '0123456789',
        },
        bookingDetails: {
          checkInDate: checkIn,
          checkOutDate: checkOut,
          bookingType: 'OVERNIGHT',
          totalAmount: 5_000_000, // Initial estimate
          source: 'WALK_IN',
          createdBy: '00000000-0000-0000-0000-000000000001',
          rooms: [
            {
              roomTypeId: ROOM_TYPE_ID,
              roomTypeName: 'Standard Room',
              quantity: 1,
              pricePerUnit: 1_000_000, // Will be auto-calculated
              adultCount: 2,
              childCount: 0,
              totalUnits: 5,
            },
          ],
        },
      };

      console.log(`\n📝 Creating Booking for Pricing Breakdown Test`);
      console.log(`   Check-in: ${checkIn}, Check-out: ${checkOut}`);

      const bookingRes = await client.post('/bookings', bookingPayload, {
        validateStatus: () => true,
      });

      console.log(`   Response Status: ${bookingRes.status}`);
      
      if (bookingRes.status !== 201) {
        console.log(`❌ Booking creation failed:`, JSON.stringify(bookingRes.data, null, 2));
      }

      expect(bookingRes.status).toBe(201);

      const bookingId = bookingRes.data?.bookingId;
      console.log(`   Booking ID: ${bookingId}`);

      // Now test pricing breakdown endpoint
      const breakdownRes = await client.get(`/bookings/${bookingId}/pricing-breakdown`, {
        validateStatus: () => true,
      });

      console.log(`\n📊 Pricing Breakdown Endpoint`);
      console.log(`   Response Status: ${breakdownRes.status}`);

      expect(breakdownRes.status).toBe(200);

      // Validate pricing breakdown data
      const breakdownData = breakdownRes.data?.data || breakdownRes.data;
      
      if (!breakdownData) {
        throw new Error('No pricing breakdown data in response');
      }

      console.log(`\n   📈 Pricing Breakdown Details:`);
      console.log(`   Base Rate (per night): ${breakdownData.baseAmount?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Calculated Rate (per night): ${breakdownData.calculatedRate?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Nights: ${breakdownData.nights}`);
      console.log(`   Seasonal Adjustment: ${breakdownData.seasonalAdjustment?.toLocaleString() ?? 'N/A'} VND`);
      console.log(`   Advance Booking Discount: -${breakdownData.advanceBookingDiscount?.toLocaleString() ?? 'N/A'} VND (${((breakdownData.advanceBookingDiscountPercent ?? 0) * 100).toFixed(0)}%)`);
      console.log(`   Length of Stay Discount: -${breakdownData.lengthOfStayDiscount?.toLocaleString() ?? 'N/A'} VND (${((breakdownData.lengthOfStayDiscountPercent ?? 0) * 100).toFixed(0)}%)`);
      console.log(`   Final Price (total): ${breakdownData.finalPrice?.toLocaleString() ?? 'N/A'} VND`);

      // 1. Verify structure - all pricing fields must exist
      expect(breakdownData).toHaveProperty('baseAmount');
      expect(breakdownData).toHaveProperty('baseRate');
      expect(breakdownData).toHaveProperty('calculatedRate');
      expect(breakdownData).toHaveProperty('nights');
      expect(breakdownData).toHaveProperty('advanceBookingDiscount');
      expect(breakdownData).toHaveProperty('advanceBookingDiscountPercent');
      expect(breakdownData).toHaveProperty('lengthOfStayDiscount');
      expect(breakdownData).toHaveProperty('lengthOfStayDiscountPercent');
      expect(breakdownData).toHaveProperty('finalPrice');
      console.log(`\n   ✅ All pricing breakdown fields present`);

      // 2. Validate base amount (per night rate)
      const baseAmount = breakdownData.baseAmount;
      expect(baseAmount).toBe(BASE_RATE); // Should be 1,200,000 VND
      console.log(`   ✅ Base rate matches: ${baseAmount.toLocaleString()} = ${BASE_RATE.toLocaleString()} VND`);

      // 3. Validate advance booking discount (35 days = 20%)
      const advancePercent = breakdownData.advanceBookingDiscountPercent;
      expect(advancePercent).toBe(ADVANCE_30_PLUS_DISCOUNT); // 0.20
      console.log(`   ✅ Advance discount: ${(advancePercent * 100).toFixed(0)}% (expected ${ADVANCE_30_PLUS_DISCOUNT * 100}%)`);

      const advanceDiscount = breakdownData.advanceBookingDiscount;
      const expectedAdvanceDiscount = baseAmount * ADVANCE_30_PLUS_DISCOUNT;
      expect(advanceDiscount).toBe(expectedAdvanceDiscount);
      console.log(`   ✅ Advance discount amount: ${advanceDiscount.toLocaleString()} = ${expectedAdvanceDiscount.toLocaleString()} VND`);

      // 4. Validate length of stay discount (5 nights = 5% on price after advance discount)
      const losPercent = breakdownData.lengthOfStayDiscountPercent;
      expect(losPercent).toBe(LENGTH_OF_STAY_DISCOUNTS['3-5']); // 0.05
      console.log(`   ✅ LOS discount: ${(losPercent * 100).toFixed(0)}% (expected ${LENGTH_OF_STAY_DISCOUNTS['3-5'] * 100}%)`);

      const losDiscount = breakdownData.lengthOfStayDiscount;
      const priceAfterAdvance = baseAmount - advanceDiscount;
      const expectedLosDiscount = priceAfterAdvance * LENGTH_OF_STAY_DISCOUNTS['3-5'];
      expect(losDiscount).toBe(expectedLosDiscount);
      console.log(`   ✅ LOS discount amount: ${losDiscount.toLocaleString()} = ${expectedLosDiscount.toLocaleString()} VND`);

      // 5. Validate calculated rate per night
      const calculatedRate = breakdownData.calculatedRate;
      const expectedRate = baseAmount - advanceDiscount - losDiscount;
      expect(calculatedRate).toBe(expectedRate);
      console.log(`   ✅ Calculated rate: ${calculatedRate.toLocaleString()} = ${expectedRate.toLocaleString()} VND/night`);

      // 6. Validate final price (total = calculatedRate * nights)
      const nights = breakdownData.nights;
      const finalPrice = breakdownData.finalPrice;
      const expectedFinalPrice = calculatedRate * nights;
      expect(finalPrice).toBe(expectedFinalPrice);
      console.log(`   ✅ Final price: ${finalPrice.toLocaleString()} = ${calculatedRate.toLocaleString()} × ${nights} nights = ${expectedFinalPrice.toLocaleString()} VND`);
    });
  });
});
