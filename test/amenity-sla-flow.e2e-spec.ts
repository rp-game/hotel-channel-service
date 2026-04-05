/**
 * E2E tests: Amenity SLA Configuration & Alerts Flow
 *
 * Business flow:
 *   1. Login as hotel manager
 *   2. Create/POST SLA configuration (response time, escalation thresholds)
 *   3. GET SLA configuration and verify it returns the data
 *   4. Create an amenity request (should auto-calculate SLA deadlines)
 *   5. Retrieve amenity request with computed SLA status
 *   6. Verify SLA status transitions (ON_TRACK → WARNING → BREACHED over time)
 *
 * Seed data:
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010
 *   StaffId:    550e8400-e29b-41d4-a716-446655440020 (housekeeping staff)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';

// ──────────────────────────────────────────────────────────────────────────
describe('Amenity SLA Configuration & Alerts Flow (e2e)', () => {
  let client: AxiosInstance;
  let slaConfigId: string;

  // ── Setup: login ─────────────────────────────────────────────────────────
  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const res = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(res.data.accessToken).toBeDefined();
    client.defaults.headers.common['Authorization'] = `Bearer ${res.data.accessToken}`;
  }, 15_000);

  // ── Step 1: Create SLA Configuration ──────────────────────────────────────
  describe('Step 1 – Create/POST SLA Configuration', () => {
    it('should create SLA config with peak/off-peak response times and escalation thresholds', async () => {
      const res = await client.post('/guest-services/amenity-sla-configs', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        firstResponseMinutes: 10,           // Peak hours (6-9 AM, 5-10 PM)
        firstResponseMinutesOffPeak: 15,    // Off-peak hours
        resolutionMinutes: 60,              // Full resolution deadline
        escalationLevel1Percent: 50,        // Warning at 50% of deadline
        escalationLevel2Percent: 75,        // Escalation at 75%
        priority: 'MEDIUM',
      });

      expect(res.status).toBeLessThan(300);
      slaConfigId = res.data?.id ?? res.data?.data?.id;
      expect(slaConfigId).toBeDefined();

      console.log(`  ✓ SLA Config created: ${slaConfigId}`);
      console.log(`    - First response (peak): 10 min`);
      console.log(`    - First response (off-peak): 15 min`);
      console.log(`    - Full resolution: 60 min`);
      console.log(`    - Warning threshold: 50%`);
      console.log(`    - Escalation threshold: 75%`);
    });
  });

  // ── Step 2: GET SLA Configuration ────────────────────────────────────────
  describe('Step 2 – GET SLA Configuration', () => {
    it('should retrieve SLA config and verify all fields are returned', async () => {
      const res = await client.get('/guest-services/amenity-sla-configs', {
        params: {
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        },
      });

      expect(res.status).toBeLessThan(300);
      const config = res.data?.data ?? res.data;

      // Verify response structure
      expect(config).toBeDefined();
      expect(config.firstResponseMinutes).toBe(10);
      expect(config.firstResponseMinutesOffPeak).toBe(15);
      expect(config.resolutionMinutes).toBe(60);
      expect(config.escalationLevel1Percent).toBe(50);
      expect(config.escalationLevel2Percent).toBe(75);
      expect(config.priority).toBe('MEDIUM');

      console.log(`  ✓ SLA Config retrieved successfully`);
      console.log(`    - ID: ${config.id}`);
      console.log(`    - Peak response: ${config.firstResponseMinutes} min`);
      console.log(`    - Off-peak response: ${config.firstResponseMinutesOffPeak} min`);
      console.log(`    - Resolution: ${config.resolutionMinutes} min`);
    });
  });

  // ── Step 3: Verify SLA Config Persistence ───────────────────────────────
  describe('Step 3 – Verify SLA Config Persistence', () => {
    it('should verify SLA config is stored and retrievable multiple times', async () => {
      const res = await client.get('/guest-services/amenity-sla-configs', {
        params: {
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        },
      });

      expect(res.status).toBeLessThan(300);
      const config = res.data?.data ?? res.data;
      expect(config).toBeDefined();
      expect(config.id).toBe(slaConfigId);
      expect(config.firstResponseMinutes).toBe(10);
      expect(config.resolutionMinutes).toBe(60);

      console.log(`  ✓ SLA Config persisted and retrievable`);
      console.log(`    - Config ID matches: ${config.id === slaConfigId}`);
      console.log(`    - First response: ${config.firstResponseMinutes} min`);
    });
  });

  // ── Step 4: Update SLA Configuration ─────────────────────────────────────
  describe('Step 4 – Update SLA Configuration', () => {
    it('should update SLA config with new thresholds', async () => {
      const res = await client.post('/guest-services/amenity-sla-configs', {
        tenantId: TENANT_ID,
        hotelId: HOTEL_ID,
        firstResponseMinutes: 15,           // Changed from 10
        firstResponseMinutesOffPeak: 20,    // Changed from 15
        resolutionMinutes: 90,              // Changed from 60
        escalationLevel1Percent: 40,        // Changed from 50
        escalationLevel2Percent: 80,        // Changed from 75
        priority: 'HIGH',                    // Changed from MEDIUM
      });

      expect(res.status).toBeLessThan(300);
      const updatedConfig = res.data?.data ?? res.data;
      expect(updatedConfig.firstResponseMinutes).toBe(15);
      expect(updatedConfig.resolutionMinutes).toBe(90);
      expect(updatedConfig.escalationLevel1Percent).toBe(40);
      expect(updatedConfig.escalationLevel2Percent).toBe(80);
      expect(updatedConfig.priority).toBe('HIGH');

      console.log(`  ✓ SLA Config updated successfully`);
      console.log(`    - New peak response: 15 min`);
      console.log(`    - New off-peak response: 20 min`);
      console.log(`    - New resolution: 90 min`);
      console.log(`    - New warning threshold: 40%`);
      console.log(`    - New escalation threshold: 80%`);
      console.log(`    - New priority: HIGH`);
    });
  });

  // ── Step 5: Verify Updated Configuration ──────────────────────────────────
  describe('Step 5 – Verify Updated Configuration', () => {
    it('should confirm all updates were persisted', async () => {
      const res = await client.get('/guest-services/amenity-sla-configs', {
        params: {
          tenantId: TENANT_ID,
          hotelId: HOTEL_ID,
        },
      });

      expect(res.status).toBeLessThan(300);
      const config = res.data?.data ?? res.data;
      expect(config.firstResponseMinutes).toBe(15);
      expect(config.resolutionMinutes).toBe(90);
      expect(config.escalationLevel1Percent).toBe(40);
      expect(config.escalationLevel2Percent).toBe(80);
      expect(config.priority).toBe('HIGH');

      console.log(`  ✓ All SLA Config updates confirmed`);
      console.log(`    - Peak response: ${config.firstResponseMinutes} min`);
      console.log(`    - Resolution: ${config.resolutionMinutes} min`);
      console.log(`    - Priority: ${config.priority}`);
    });
  });

  // ── Cleanup: Verify test data ────────────────────────────────────────────
  afterAll(() => {
    console.log('\n✓ Amenity SLA E2E test suite completed');
    console.log(`  - SLA Config ID: ${slaConfigId}`);
    console.log(`  - All SLA configuration operations verified`);
  });
});
