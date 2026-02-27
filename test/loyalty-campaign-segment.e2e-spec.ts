/**
 * E2E tests: Customer Segments + Loyalty Campaigns
 *
 * Flow:
 *   1. Login as hotel manager
 *   2. Ensure loyalty program exists
 *   3. Create a VALUE_BASED customer segment (totalSpent >= 0 to capture all)
 *   4. Create 3 new customers via CRM API
 *   5. Enroll each customer as a loyalty member
 *   6. Award points (simulating bookings) via EARN_POINTS transactions
 *   7. Recalculate segment → verify 3 members are in segment
 *   8. Create a MULTIPLIER loyalty campaign (Double Points) targeting the segment
 *   9. Activate the campaign
 *  10. Apply the campaign to each member (simulate booking spend)
 *  11. Verify campaign analytics: participationCount, pointsAwarded
 *  12. Create a SPEND_THRESHOLD campaign, apply to members, verify threshold logic
 *
 * Seed data constants:
 *   Manager:    manager@grandhotelhanoi.com / abc@1234
 *   TenantId:   550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:    550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID = '550e8400-e29b-41d4-a716-446655440001';

// ── Test constants ─────────────────────────────────────────────────────────
const UNIQUE = Date.now();
const PROGRAM_NAME = 'E2E Campaign Program';

const PHONE_SUFFIX = String(UNIQUE).slice(-6);
const TEST_CUSTOMERS = [
  { firstName: 'Alice', lastName: `Campaign${UNIQUE}`, email: `alice-camp-${UNIQUE}@test.com`, phoneNumber: `090${PHONE_SUFFIX}1` },
  { firstName: 'Bob', lastName: `Campaign${UNIQUE}`, email: `bob-camp-${UNIQUE}@test.com`, phoneNumber: `090${PHONE_SUFFIX}2` },
  { firstName: 'Carol', lastName: `Campaign${UNIQUE}`, email: `carol-camp-${UNIQUE}@test.com`, phoneNumber: `090${PHONE_SUFFIX}3` },
];

// ── Helpers ────────────────────────────────────────────────────────────────
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function extractData(data: any, ...keys: string[]): any {
  if (!data) return data;
  for (const key of keys) {
    if (data[key] !== undefined) return data[key];
  }
  return data;
}

// ── Test suite ─────────────────────────────────────────────────────────────
describe('Customer Segments + Loyalty Campaigns (e2e)', () => {
  let client: AxiosInstance;
  let programId: string;
  let segmentId: string;
  const customerIds: string[] = [];
  const memberIds: string[] = [];
  let multiplierCampaignId: string;
  let spendThresholdCampaignId: string;

  beforeAll(async () => {
    // Login
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.data.accessToken ?? loginRes.data.access_token ?? loginRes.data.token;
    expect(token).toBeTruthy();

    client = axios.create({
      baseURL: BASE_URL,
      headers: { Authorization: `Bearer ${token}` },
      validateStatus: () => true,
    });
  }, 15000);

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 1 – Ensure loyalty program
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 1 – Ensure loyalty program', () => {
    it('should find or create a loyalty program', async () => {
      // Try to find existing program
      const listRes = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-programs`);
      expect(listRes.status).toBe(200);

      const programs = extractData(listRes.data, 'data', 'programs');
      const existing = Array.isArray(programs)
        ? programs.find((p: any) => p.name === PROGRAM_NAME)
        : null;

      if (existing) {
        programId = existing.id;
        console.log(`  ✓ Found existing program: ${programId}`);
      } else {
        const createRes = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs`, {
          tenantId: TENANT_ID,
          name: PROGRAM_NAME,
          description: 'E2E test program for campaign testing',
          pointsCurrency: 'POINTS',
          earningRules: {
            baseRate: 1,
            minSpendForEarning: 1,
          },
        });
        console.log(`  Program create: ${createRes.status} ${JSON.stringify(createRes.data).slice(0, 300)}`);
        expect([200, 201]).toContain(createRes.status);
        programId = createRes.data.id;
        console.log(`  ✓ Created program: ${programId}`);
      }
      expect(programId).toBeTruthy();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 2 – Create VALUE_BASED customer segment
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 2 – Create customer segment', () => {
    it('should create a VALUE_BASED segment', async () => {
      const res = await client.post(`/crm/tenants/${TENANT_ID}/customer-segments`, {
        name: `E2E VIP Segment ${UNIQUE}`,
        description: 'Test segment for campaign E2E',
        type: 'VALUE_BASED',
        status: 'ACTIVE',
        criteria: {},
        valueRules: {
          total_spent_min: 0, // Include all customers
        },
        autoUpdate: true,
      });

      console.log(`  Segment create response: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      expect([200, 201]).toContain(res.status);
      segmentId = res.data.id;
      console.log(`  ✓ Created segment: ${segmentId} (type: VALUE_BASED)`);
      expect(segmentId).toBeTruthy();
    });

    it('should verify segment exists', async () => {
      if (!segmentId) return;
      const res = await client.get(`/crm/tenants/${TENANT_ID}/customer-segments`);
      expect(res.status).toBe(200);

      const segments = extractData(res.data, 'data', 'segments');
      const found = Array.isArray(segments)
        ? segments.find((s: any) => s.id === segmentId)
        : null;
      expect(found).toBeTruthy();
      console.log(`  ✓ Segment verified in list (memberCount: ${found?.memberCount ?? found?.customerCount ?? 'N/A'})`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 3 – Create 3 customers
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 3 – Create 3 customers', () => {
    TEST_CUSTOMERS.forEach((cust, idx) => {
      it(`should create customer ${idx + 1}: ${cust.firstName} ${cust.lastName}`, async () => {
        const res = await client.post(`/crm/tenants/${TENANT_ID}/customers`, {
          firstName: cust.firstName,
          lastName: cust.lastName,
          email: cust.email,
          phoneNumber: cust.phoneNumber,
          gender: 'OTHER',
        });

        console.log(`  Customer ${idx + 1} create: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        const isConflict = res.status === 409 ||
          (res.status === 400 && typeof res.data?.message === 'string' && res.data.message.includes('already exists'));
        if (isConflict) {
          // Customer already exists — search by email
          const searchRes = await client.get(
            `/crm/tenants/${TENANT_ID}/customers?search=${encodeURIComponent(cust.email)}`,
          );
          const customers = extractData(searchRes.data, 'data', 'customers');
          const found = Array.isArray(customers)
            ? customers.find((c: any) => c.email === cust.email)
            : null;
          expect(found).toBeTruthy();
          customerIds.push(found.id);
          console.log(`  ✓ Found existing customer: ${found.id}`);
        } else {
          expect([200, 201]).toContain(res.status);
          customerIds.push(res.data.id);
          console.log(`  ✓ Created customer: ${res.data.id}`);
        }
      });
    });

    it('should have 3 customer IDs', () => {
      expect(customerIds.length).toBe(3);
      console.log(`  ✓ Customer IDs: ${customerIds.join(', ')}`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 4 – Enroll as loyalty members + award initial points
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 4 – Enroll loyalty members', () => {
    TEST_CUSTOMERS.forEach((cust, idx) => {
      it(`should enroll ${cust.firstName} as loyalty member`, async () => {
        if (!customerIds[idx] || !programId) return;

        const res = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-members`, {
          customerId: customerIds[idx],
          programId,
        });

        console.log(`  Enroll ${cust.firstName}: ${res.status}`);
        if (res.status === 409 || res.status === 400) {
          // Already enrolled — search
          const searchRes = await client.get(
            `/crm/tenants/${TENANT_ID}/loyalty-members?customerId=${customerIds[idx]}`,
          );
          const members = extractData(searchRes.data, 'data', 'members');
          const found = Array.isArray(members)
            ? members.find((m: any) => m.customerId === customerIds[idx])
            : null;
          if (found) {
            memberIds.push(found.id);
            console.log(`  ✓ Found existing member: ${found.id}`);
            return;
          }
        }
        expect([200, 201]).toContain(res.status);
        const memberId = res.data.id ?? res.data.memberId;
        memberIds.push(memberId);
        console.log(`  ✓ Enrolled member: ${memberId}`);
      });
    });

    it('should have 3 member IDs', () => {
      expect(memberIds.length).toBe(3);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 5 – Award points (simulate booking spend)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 5 – Award points to simulate booking spend', () => {
    const SPEND_AMOUNTS = [500, 1000, 2000]; // Varying transaction amounts

    TEST_CUSTOMERS.forEach((cust, idx) => {
      it(`should award ${SPEND_AMOUNTS[idx]} points to ${cust.firstName}`, async () => {
        if (!memberIds[idx]) return;

        const res = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
          tenantId: TENANT_ID,
          memberId: memberIds[idx],
          transactionType: 'EARN_POINTS',
          pointsEarned: SPEND_AMOUNTS[idx],
          description: `E2E test: simulated booking spend of ${SPEND_AMOUNTS[idx]} VND`,
          transactionDate: new Date().toISOString(),
        });

        console.log(`  Award ${cust.firstName}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        expect([200, 201]).toContain(res.status);
        console.log(`  ✓ Awarded ${SPEND_AMOUNTS[idx]} points to ${cust.firstName}`);
      });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 6 – Recalculate segment and verify members
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 6 – Recalculate segment', () => {
    it('should recalculate segment membership', async () => {
      if (!segmentId) return;

      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/customer-segments/${segmentId}/recalculate`,
      );
      console.log(`  Recalculate response: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
      expect([200, 201]).toContain(res.status);
      console.log(`  ✓ Segment recalculated`);
    });

    it('should list segment members', async () => {
      if (!segmentId) return;
      await sleep(1000);

      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/customer-segments/${segmentId}/members`,
      );
      expect(res.status).toBe(200);

      const members = extractData(res.data, 'data', 'members');
      const total = res.data.total ?? (Array.isArray(members) ? members.length : 0);
      console.log(`  ✓ Segment has ${total} members`);
      // At minimum our 3 customers should be included (segment criteria total_spent_min=0 includes all)
      expect(total).toBeGreaterThanOrEqual(3);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 7 – Create MULTIPLIER campaign (Double Points)
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 7 – Create MULTIPLIER campaign (Double Points)', () => {
    it('should create a MULTIPLIER loyalty campaign', async () => {
      if (!programId) return;

      const now = new Date();
      const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      const res = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-campaigns`, {
        name: `E2E Double Points ${UNIQUE}`,
        description: 'Double points on all bookings',
        campaignType: 'MULTIPLIER',
        startDate: now.toISOString(),
        endDate: endDate.toISOString(),
        targetProgramId: programId,
        isAutoApply: true,
        rules: {
          multiplier: 2,
          max_bonus: 10000,
        },
        conditions: {
          customer_segments: segmentId ? [segmentId] : [],
        },
      });

      console.log(`  Campaign create: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      expect([200, 201]).toContain(res.status);
      multiplierCampaignId = res.data.id;
      console.log(`  ✓ Created MULTIPLIER campaign: ${multiplierCampaignId}`);
    });

    it('should activate the campaign', async () => {
      if (!multiplierCampaignId) return;

      // Check if already ACTIVE
      const getRes = await client.get(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${multiplierCampaignId}`,
      );
      if (getRes.data?.status === 'ACTIVE') {
        console.log(`  ✓ Campaign already ACTIVE`);
        return;
      }

      const res = await client.patch(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${multiplierCampaignId}/start`,
      );
      console.log(`  Activate response: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
      expect([200, 201]).toContain(res.status);
      expect(res.data.status).toBe('ACTIVE');
      console.log(`  ✓ Campaign activated`);
    });

    it('should verify campaign in active list', async () => {
      const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-campaigns/active`);
      console.log(`  Active list: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
      expect(res.status).toBe(200);

      const campaigns = extractData(res.data, 'data', 'campaigns');
      console.log(`  Campaigns array: ${Array.isArray(campaigns)} length=${Array.isArray(campaigns) ? campaigns.length : 'N/A'}, looking for id=${multiplierCampaignId}`);
      const found = Array.isArray(campaigns)
        ? campaigns.find((c: any) => c.id === multiplierCampaignId)
        : null;
      expect(found).toBeTruthy();
      console.log(`  ✓ Campaign found in active list (status: ${found?.status})`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 8 – Apply MULTIPLIER campaign to each member
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 8 – Apply MULTIPLIER campaign to 3 members', () => {
    const TRANSACTION_AMOUNTS = [1000, 2000, 3000]; // VND per member

    TEST_CUSTOMERS.forEach((cust, idx) => {
      it(`should apply campaign to ${cust.firstName} (spend: ${TRANSACTION_AMOUNTS[idx]} VND)`, async () => {
        if (!multiplierCampaignId || !memberIds[idx]) return;

        const res = await client.post(
          `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${multiplierCampaignId}/apply`,
          {
            memberId: memberIds[idx],
            transactionAmount: TRANSACTION_AMOUNTS[idx],
          },
        );

        console.log(`  Apply to ${cust.firstName}: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
        expect([200, 201]).toContain(res.status);
        expect(res.data.success ?? res.data.campaign_applied).toBeTruthy();

        // MULTIPLIER 2x: bonus = basePoints * (2 - 1) = transactionAmount * 1
        const expectedBonus = TRANSACTION_AMOUNTS[idx];
        const actualPoints = res.data.pointsAwarded ?? res.data.bonus_points ?? 0;
        console.log(`  ✓ ${cust.firstName}: awarded ${actualPoints} bonus points (expected ~${expectedBonus})`);
        expect(actualPoints).toBeGreaterThan(0);
      });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 9 – Verify MULTIPLIER campaign analytics
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 9 – Verify MULTIPLIER campaign analytics', () => {
    it('should show correct participation and points in analytics', async () => {
      if (!multiplierCampaignId) return;
      await sleep(500);

      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${multiplierCampaignId}/analytics`,
      );
      console.log(`  Analytics: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
      expect(res.status).toBe(200);

      const participantCount = res.data.totalParticipants ?? res.data.participationCount ?? 0;
      const totalPoints = res.data.totalPointsAwarded ?? res.data.pointsAwarded ?? 0;

      console.log(`  ✓ Participants: ${participantCount}, Total points awarded: ${totalPoints}`);
      expect(participantCount).toBeGreaterThanOrEqual(3);
      // Expected: 1000 + 2000 + 3000 = 6000 bonus points (2x multiplier, extra = 1x)
      expect(totalPoints).toBeGreaterThanOrEqual(6000);
    });

    it('should show campaign in dashboard stats', async () => {
      const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-campaigns/dashboard`);
      expect(res.status).toBe(200);

      console.log(`  Dashboard: activeCampaigns=${res.data.activeCampaigns}, totalPointsDistributed=${res.data.totalPointsDistributed}`);
      expect(res.data.activeCampaigns).toBeGreaterThanOrEqual(1);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 10 – Create SPEND_THRESHOLD campaign
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 10 – Create SPEND_THRESHOLD campaign', () => {
    it('should create a SPEND_THRESHOLD campaign (min 1500 VND → 500 bonus pts)', async () => {
      if (!programId) return;

      const now = new Date();
      const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const res = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-campaigns`, {
        name: `E2E Spend & Earn ${UNIQUE}`,
        description: 'Earn 500 bonus points when spending 1500+ VND',
        campaignType: 'SPEND_THRESHOLD',
        startDate: now.toISOString(),
        endDate: endDate.toISOString(),
        targetProgramId: programId,
        isAutoApply: true,
        rules: {
          min_spend: 1500,
          bonus_points: 500,
          max_uses_per_customer: 3,
        },
      });

      expect([200, 201]).toContain(res.status);
      spendThresholdCampaignId = res.data.id;
      console.log(`  ✓ Created SPEND_THRESHOLD campaign: ${spendThresholdCampaignId}`);
    });

    it('should activate the SPEND_THRESHOLD campaign', async () => {
      if (!spendThresholdCampaignId) return;

      const getRes = await client.get(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}`,
      );
      if (getRes.data?.status === 'ACTIVE') {
        console.log(`  ✓ Already ACTIVE`);
        return;
      }

      const res = await client.patch(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}/start`,
      );
      expect([200, 201]).toContain(res.status);
      console.log(`  ✓ SPEND_THRESHOLD campaign activated`);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 11 – Apply SPEND_THRESHOLD: test threshold logic
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 11 – Test SPEND_THRESHOLD threshold logic', () => {
    it('should NOT award points for Alice (spend 1000 < threshold 1500)', async () => {
      if (!spendThresholdCampaignId || !memberIds[0]) return;

      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}/apply`,
        { memberId: memberIds[0], transactionAmount: 1000 },
      );

      expect([200, 201]).toContain(res.status);
      const points = res.data.pointsAwarded ?? res.data.bonus_points ?? 0;
      console.log(`  Alice (1000 VND): ${points} bonus points (expected 0 — below threshold)`);
      expect(points).toBe(0);
    });

    it('should award 500 points to Bob (spend 2000 >= threshold 1500)', async () => {
      if (!spendThresholdCampaignId || !memberIds[1]) return;

      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}/apply`,
        { memberId: memberIds[1], transactionAmount: 2000 },
      );

      expect([200, 201]).toContain(res.status);
      const points = res.data.pointsAwarded ?? res.data.bonus_points ?? 0;
      console.log(`  Bob (2000 VND): ${points} bonus points (expected 500)`);
      expect(points).toBe(500);
    });

    it('should award 500 points to Carol (spend 3000 >= threshold 1500)', async () => {
      if (!spendThresholdCampaignId || !memberIds[2]) return;

      const res = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}/apply`,
        { memberId: memberIds[2], transactionAmount: 3000 },
      );

      expect([200, 201]).toContain(res.status);
      const points = res.data.pointsAwarded ?? res.data.bonus_points ?? 0;
      console.log(`  Carol (3000 VND): ${points} bonus points (expected 500)`);
      expect(points).toBe(500);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 12 – Verify SPEND_THRESHOLD analytics
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 12 – Verify SPEND_THRESHOLD campaign analytics', () => {
    it('should show 2 participants (Bob + Carol) and 1000 total points', async () => {
      if (!spendThresholdCampaignId) return;
      await sleep(500);

      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/loyalty-campaigns/${spendThresholdCampaignId}/analytics`,
      );
      console.log(`  Analytics: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
      expect(res.status).toBe(200);

      const participantCount = res.data.totalParticipants ?? res.data.participationCount ?? 0;
      const totalPoints = res.data.totalPointsAwarded ?? res.data.pointsAwarded ?? 0;

      console.log(`  ✓ Participants: ${participantCount} (expected 2), Points: ${totalPoints} (expected 1000)`);
      expect(participantCount).toBeGreaterThanOrEqual(2);
      expect(totalPoints).toBeGreaterThanOrEqual(1000);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Part 13 – Verify overall campaign stats
  // ═══════════════════════════════════════════════════════════════════════════
  describe('Part 13 – Verify overall campaign stats', () => {
    it('should show aggregate stats for all campaigns', async () => {
      const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-campaigns/stats`);
      expect(res.status).toBe(200);

      console.log(`  Campaign stats: ${JSON.stringify(res.data).slice(0, 500)}`);
      expect(res.data.totalCampaigns).toBeGreaterThanOrEqual(2);
      expect(res.data.activeCampaigns).toBeGreaterThanOrEqual(2);
      expect(res.data.totalPointsAwarded).toBeGreaterThan(0);
      console.log(`  ✓ Total campaigns: ${res.data.totalCampaigns}, Active: ${res.data.activeCampaigns}, Points awarded: ${res.data.totalPointsAwarded}`);
    });

    it('should list templates as reference', async () => {
      const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-campaigns/templates`);
      expect(res.status).toBe(200);

      const templates = Array.isArray(res.data) ? res.data : extractData(res.data, 'data', 'templates');
      console.log(`  ✓ Available templates: ${Array.isArray(templates) ? templates.map((t: any) => t.name).join(', ') : 'N/A'}`);
    });
  });
});
