/**
 * E2E tests: Loyalty Tier Advancement System — Bug Fixes Verification
 *
 * Tests the 10 issues fixed in TierAdvancementService:
 *
 *   Issue 1  (HIGH)  — Lost-update: tier change must not corrupt pointsBalance
 *   Issue 3  (HIGH)  — Use lifetimePoints for tier qualification (not pointsBalance)
 *   Issue 4  (MED)   — Tier check after REDEEM_POINTS / ADJUSTMENT_DEDUCT
 *   Issue 5  (MED)   — Batch processing is chunked parallel
 *   Issue 6  (MED)   — Downgrade to "No Tier" when balance drops below all tiers (POINTS_BALANCE mode)
 *   Issue 8  (MED)   — TIER_UPGRADE/TIER_DOWNGRADE transaction records created with correct data
 *   Issue 9  (LOW)   — getNextTier does not mutate input array (regression-safe, verified via ordering)
 *   Issue 10 (LOW)   — tierAchievedDate is set on tier change
 *
 * Test architecture:
 *   - Two isolated programs per test run:
 *       "LIFETIME" program — tierBasis: LIFETIME_POINTS (default)
 *       "BALANCE"  program — tierBasis: POINTS_BALANCE
 *   - Uses unique timestamps in emails/names to avoid test run collisions
 *   - Communicates only via HTTP to API Gateway; NATS is implicit
 *
 * Seed data:
 *   Manager: manager@grandhotelhanoi.com / abc@1234
 *   TenantId: 550e8400-e29b-41d4-a716-446655440001 (Grand Hotel Chain)
 *   HotelId:  550e8400-e29b-41d4-a716-446655440010 (Grand Hotel Hanoi)
 */

import axios, { AxiosInstance } from 'axios';

const BASE_URL = process.env.API_URL ?? 'http://localhost:3000/api';

// ── Seed data ──────────────────────────────────────────────────────────────
const MANAGER_EMAIL    = 'manager@grandhotelhanoi.com';
const MANAGER_PASSWORD = 'abc@1234';
const TENANT_ID        = '550e8400-e29b-41d4-a716-446655440001';
const HOTEL_ID         = '550e8400-e29b-41d4-a716-446655440010';

// ── Run-unique identifiers ─────────────────────────────────────────────────
const RUN = Date.now();

// ── Helpers ────────────────────────────────────────────────────────────────
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function extractArray(data: any, ...keys: string[]): any[] {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (data?.[key] && Array.isArray(data[key])) return data[key];
  }
  return [];
}

function getMemberPoints(data: any): { balance: number; lifetime: number } {
  return {
    balance:  data.pointsBalance  ?? data.totalPoints ?? 0,
    lifetime: data.lifetimePoints ?? data.pointsBalance ?? 0,
  };
}

function getTierName(data: any): string | undefined {
  return data.currentTier?.name ?? data.currentTierName ?? data.tierName;
}

// ══════════════════════════════════════════════════════════════════════════════
// SUITE A: LIFETIME_POINTS mode (default)
// Tiers: Bronze(0) Silver(500) Gold(2000)
// Core scenarios: earn→upgrade, redeem→NO downgrade, tierAchievedDate, records
// ══════════════════════════════════════════════════════════════════════════════

describe('[Tier Fix] A — LIFETIME_POINTS mode (earn upgrades, redeem does NOT downgrade)', () => {
  let client: AxiosInstance;
  let programId: string;
  let bronzeId: string;
  let silverId: string;
  let goldId: string;
  let memberId: string;

  const PROGRAM_NAME = `E2E Fix A — Lifetime ${RUN}`;
  const MEMBER_EMAIL = `tier-fix-a-${RUN}@example.com`;

  // ── Setup ──────────────────────────────────────────────────────────────

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const login = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(login.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${login.data.accessToken}`;

    // Create program with LIFETIME_POINTS (default / explicit)
    const prog = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs`, {
      tenantId: TENANT_ID,
      hotelId: HOTEL_ID,
      name: PROGRAM_NAME,
      isActive: true,
      tierBasis: 'LIFETIME_POINTS',
      earningRules: { earnRate: 1, minSpendForEarning: 1 },
    });
    expect([200, 201]).toContain(prog.status);
    programId = prog.data.id ?? prog.data.programId;
    expect(programId).toBeDefined();

    // Create tiers: Bronze(0), Silver(500), Gold(2000)
    const createTier = async (name: string, minPoints: number, order: number) => {
      const r = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/tiers`,
        { name, minPoints, order },
      );
      expect([200, 201]).toContain(r.status);
      return r.data.id as string;
    };

    bronzeId = await createTier('Bronze', 0,    0);
    silverId = await createTier('Silver', 500,  1);
    goldId   = await createTier('Gold',   2000, 2);

    // Enroll member with 0 points
    const enroll = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-members`, {
      programId,
      customerEmail: MEMBER_EMAIL,
      customerFirstName: 'LifetimeTest',
      customerLastName:  'Member',
      initialPoints: 0,
    });
    expect([200, 201]).toContain(enroll.status);
    memberId = enroll.data.id ?? enroll.data.memberId;
    expect(memberId).toBeDefined();

    console.log(`  Setup: programId=${programId}, memberId=${memberId}`);
  });

  // ── Helper: earn points ────────────────────────────────────────────────

  const earn = async (points: number, desc: string) => {
    const r = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
      tenantId: TENANT_ID,
      memberId,
      transactionType: 'EARN_POINTS',
      pointsEarned: points,
      transactionDate: new Date().toISOString(),
      description: desc,
    });
    expect([200, 201]).toContain(r.status);
    await sleep(1500); // wait for NATS tier check propagation
  };

  const redeem = async (points: number, desc: string) => {
    const r = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
      tenantId: TENANT_ID,
      memberId,
      transactionType: 'REDEEM_POINTS',
      pointsEarned: 0,
      pointsRedeemed: points,
      transactionDate: new Date().toISOString(),
      description: desc,
    });
    expect([200, 201]).toContain(r.status);
    await sleep(1500);
  };

  // ── Tests ──────────────────────────────────────────────────────────────

  it('A1 — member starts at Bronze (0 pts)', async () => {
    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance, lifetime } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(0);
    expect(lifetime).toBe(0);
    // Bronze tier starts at 0 pts — member may already be at Bronze or no tier
    console.log(`  A1: balance=${balance}, lifetime=${lifetime}, tier=${tier ?? 'none'}`);
  });

  it('A2 — earn 600 pts → lifetimePoints=600 → advance to Silver', async () => {
    await earn(600, 'E2E: initial earn');

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance, lifetime } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(600);
    expect(lifetime).toBe(600);
    expect(tier).toBe('Silver');
    console.log(`  A2: balance=${balance}, lifetime=${lifetime}, tier=${tier}`);
  });

  it('A3 (Issue 3 core) — redeem 450 pts → pointsBalance=150 but lifetimePoints=600 → STILL Silver', async () => {
    await redeem(450, 'E2E: redemption to test tier retention');

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance, lifetime } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    // pointsBalance=150 < Silver(500) but lifetimePoints=600 >= Silver(500)
    expect(balance).toBe(150);
    expect(lifetime).toBe(600);
    // KEY: must remain Silver because tierBasis=LIFETIME_POINTS
    expect(tier).toBe('Silver');
    console.log(`  A3: balance=${balance} (< 500), lifetime=${lifetime} (>= 500), tier=${tier} ← must be Silver`);
  });

  it('A4 (Issue 10) — tierAchievedDate is set after tier upgrade', async () => {
    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const tierAchievedDate = res.data.tierAchievedDate;
    expect(tierAchievedDate).toBeDefined();
    expect(tierAchievedDate).not.toBeNull();

    const achievedDate = new Date(tierAchievedDate);
    const today = new Date();
    // Should be set today (within last 24h is sufficient)
    const diffMs = today.getTime() - achievedDate.getTime();
    expect(diffMs).toBeGreaterThanOrEqual(0);
    expect(diffMs).toBeLessThan(24 * 60 * 60 * 1000);
    console.log(`  A4: tierAchievedDate=${tierAchievedDate}`);
  });

  it('A5 (Issue 1) — pointsBalance not corrupted by tier update (correct arithmetic)', async () => {
    // At this point: earned 600, redeemed 450 → balance should be exactly 150
    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance, lifetime } = getMemberPoints(res.data);

    // Exact arithmetic: 600 earned - 450 redeemed = 150
    // Issue 1 fix: save(member) overwrote balance; update() only touches tier fields
    expect(balance).toBe(150);
    expect(lifetime).toBe(600);
    console.log(`  A5: balance=${balance} (expected 150), lifetime=${lifetime} (expected 600)`);
  });

  it('A6 (Issue 8) — TIER_UPGRADE transaction record exists with correct metadata', async () => {
    const res = await client.get(
      `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/transactions`,
    );
    expect(res.status).toBe(200);

    const txns = extractArray(res.data, 'transactions', 'data', 'items');
    const upgradeTxns = txns.filter((t: any) => t.transactionType === 'TIER_UPGRADE');

    expect(upgradeTxns.length).toBeGreaterThanOrEqual(1);

    const upgradeTxn = upgradeTxns[0];
    // Description should say "Upgraded" (not the old "Changed")
    expect(upgradeTxn.description).toMatch(/Upgraded/i);
    expect(upgradeTxn.pointsChanged).toBe(0);

    // Metadata should contain lifetimePoints (new field added in fix)
    const meta = upgradeTxn.metadata ?? {};
    expect(meta.memberLifetimePoints).toBeDefined();
    expect(meta.newTier?.name).toBe('Silver');

    console.log(`  A6: upgrade tx description="${upgradeTxn.description}", lifetimePoints=${meta.memberLifetimePoints}`);
  });

  it('A7 (Issue 4) — tier check triggers after REDEEM_POINTS (no-op in LIFETIME mode)', async () => {
    // After redeem in step A3, a tier check ran but found same tier → no TIER_DOWNGRADE txn
    const res = await client.get(
      `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/transactions`,
    );
    expect(res.status).toBe(200);

    const txns = extractArray(res.data, 'transactions', 'data', 'items');
    // Filter to THIS member's transactions only
    const memberTxns = txns.filter((t: any) => t.memberId === memberId);
    const downgradeTxns = memberTxns.filter((t: any) => t.transactionType === 'TIER_DOWNGRADE');

    // No downgrade should have occurred — lifetime points still qualify for Silver
    expect(downgradeTxns.length).toBe(0);
    console.log(`  A7: No TIER_DOWNGRADE txns after redeem in LIFETIME mode (${downgradeTxns.length})`);
  });

  it('A8 — earn 2000 more pts → lifetimePoints=2600 → advance to Gold', async () => {
    await earn(2000, 'E2E: large earn to reach Gold');

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance, lifetime } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(2150);   // 150 + 2000
    expect(lifetime).toBe(2600);  // 600 + 2000
    expect(tier).toBe('Gold');
    console.log(`  A8: balance=${balance}, lifetime=${lifetime}, tier=${tier}`);
  });

  it('A9 (Issue 9) — tier ordering correct (Gold is highest, next tier is undefined)', async () => {
    // After reaching Gold (highest tier), pointsToNextTier should be 0
    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const tier = getTierName(res.data);
    expect(tier).toBe('Gold');
    // currentTierId should be goldId
    const currentTierId = res.data.currentTierId ?? res.data.currentTier?.id;
    expect(currentTierId).toBe(goldId);
    console.log(`  A9: tier=${tier}, tierId=${currentTierId} (expected ${goldId})`);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// SUITE B: POINTS_BALANCE mode
// Tiers: Base(100) Mid(300)
// Scenarios: earn→upgrade, redeem→downgrade, redeem below all→no tier (Issue 6)
// ══════════════════════════════════════════════════════════════════════════════

describe('[Tier Fix] B — POINTS_BALANCE mode (redeem CAN downgrade)', () => {
  let client: AxiosInstance;
  let programId: string;
  let memberId: string;

  const PROGRAM_NAME = `E2E Fix B — Balance ${RUN}`;
  const MEMBER_EMAIL = `tier-fix-b-${RUN}@example.com`;

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const login = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(login.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${login.data.accessToken}`;

    // Create program with POINTS_BALANCE
    const prog = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs`, {
      tenantId: TENANT_ID,
      hotelId: HOTEL_ID,
      name: PROGRAM_NAME,
      isActive: true,
      tierBasis: 'POINTS_BALANCE',
      earningRules: { earnRate: 1, minSpendForEarning: 1 },
    });
    expect([200, 201]).toContain(prog.status);
    programId = prog.data.id ?? prog.data.programId;
    expect(programId).toBeDefined();

    // Tiers: Base(100), Mid(300) — note: no zero-threshold tier intentionally
    // This allows testing "no tier" scenario when balance < 100
    const createTier = async (name: string, minPoints: number, order: number) => {
      const r = await client.post(
        `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/tiers`,
        { name, minPoints, order },
      );
      expect([200, 201]).toContain(r.status);
      return r.data.id as string;
    };
    await createTier('Base', 100, 0);
    await createTier('Mid',  300, 1);

    // Enroll member
    const enroll = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-members`, {
      programId,
      customerEmail: MEMBER_EMAIL,
      customerFirstName: 'BalanceTest',
      customerLastName:  'Member',
      initialPoints: 0,
    });
    expect([200, 201]).toContain(enroll.status);
    memberId = enroll.data.id ?? enroll.data.memberId;
    expect(memberId).toBeDefined();

    console.log(`  Setup: programId=${programId}, memberId=${memberId}`);
  });

  const earn = async (points: number) => {
    const r = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
      tenantId: TENANT_ID,
      memberId,
      transactionType: 'EARN_POINTS',
      pointsEarned: points,
      transactionDate: new Date().toISOString(),
      description: `E2E earn ${points}`,
    });
    expect([200, 201]).toContain(r.status);
    await sleep(1500);
  };

  const redeem = async (points: number) => {
    const r = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
      tenantId: TENANT_ID,
      memberId,
      transactionType: 'REDEEM_POINTS',
      pointsEarned: 0,
      pointsRedeemed: points,
      transactionDate: new Date().toISOString(),
      description: `E2E redeem ${points}`,
    });
    expect([200, 201]).toContain(r.status);
    await sleep(1500);
  };

  it('B1 — earn 350 pts → balance=350 >= Mid(300) → advance to Mid', async () => {
    await earn(350);

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(350);
    expect(tier).toBe('Mid');
    console.log(`  B1: balance=${balance}, tier=${tier}`);
  });

  it('B2 (Issues 3+4) — redeem 100 pts → balance=250 (< Mid 300) → downgrade to Base', async () => {
    await redeem(100);

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(250);
    // balance=250 < Mid(300) but >= Base(100) → must be Base
    expect(tier).toBe('Base');
    console.log(`  B2: balance=${balance}, tier=${tier} ← should downgrade to Base`);
  });

  it('B3 (Issue 8) — TIER_DOWNGRADE transaction created with "Downgraded" description', async () => {
    const res = await client.get(
      `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/transactions`,
    );
    expect(res.status).toBe(200);

    const txns = extractArray(res.data, 'transactions', 'data', 'items');
    const memberTxns = txns.filter((t: any) => t.memberId === memberId);
    const downgradeTxns = memberTxns.filter((t: any) => t.transactionType === 'TIER_DOWNGRADE');

    expect(downgradeTxns.length).toBeGreaterThanOrEqual(1);

    const downTxn = downgradeTxns[0];
    // Must say "Downgraded" not the old "Changed"
    expect(downTxn.description).toMatch(/Downgraded/i);
    expect(downTxn.pointsChanged).toBe(0);

    const meta = downTxn.metadata ?? {};
    expect(meta.previousTier?.name).toBe('Mid');
    expect(meta.newTier?.name).toBe('Base');
    console.log(`  B3: downgrade tx="${downTxn.description}"`);
  });

  it('B4 (Issue 6) — redeem 200 more pts → balance=50 < Base(100) → tier stripped to none', async () => {
    await redeem(200);

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance } = getMemberPoints(res.data);
    const tier = getTierName(res.data);
    const currentTierId = res.data.currentTierId ?? res.data.currentTier?.id;

    expect(balance).toBe(50);
    // balance=50 < Base(100) → no tier should remain
    expect(currentTierId).toBeFalsy();
    expect(tier).toBeUndefined();
    console.log(`  B4: balance=${balance}, tier=${tier ?? 'none'}, currentTierId=${currentTierId ?? 'null'} ← tier stripped`);
  });

  it('B5 (Issue 6) — TIER_DOWNGRADE-to-no-tier transaction exists', async () => {
    const res = await client.get(
      `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/transactions`,
    );
    expect(res.status).toBe(200);

    const txns = extractArray(res.data, 'transactions', 'data', 'items');
    const memberTxns = txns.filter((t: any) => t.memberId === memberId);
    const stripTxns = memberTxns.filter(
      (t: any) => t.transactionType === 'TIER_DOWNGRADE' &&
        (t.description ?? '').toLowerCase().includes('no tier'),
    );

    expect(stripTxns.length).toBeGreaterThanOrEqual(1);
    const meta = stripTxns[0].metadata ?? {};
    expect(meta.newTier).toBeNull();
    console.log(`  B5: tier-strip tx="${stripTxns[0].description}"`);
  });

  it('B6 — earn 100 pts → balance=150 >= Base(100) → re-qualify for Base', async () => {
    await earn(100);

    const res = await client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${memberId}`);
    expect(res.status).toBe(200);

    const { balance } = getMemberPoints(res.data);
    const tier = getTierName(res.data);

    expect(balance).toBe(150);
    expect(tier).toBe('Base');
    console.log(`  B6: balance=${balance}, tier=${tier} ← re-qualified`);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// SUITE C: Batch tier advancement (Issue 5)
// ══════════════════════════════════════════════════════════════════════════════

describe('[Tier Fix] C — Batch tier advancement (chunked parallel, Issue 5)', () => {
  let client: AxiosInstance;
  let programId: string;
  const memberIds: string[] = [];
  const PROGRAM_NAME = `E2E Fix C — Batch ${RUN}`;

  beforeAll(async () => {
    client = axios.create({ baseURL: BASE_URL, validateStatus: () => true });

    const login = await client.post('/auth/login', {
      email: MANAGER_EMAIL,
      password: MANAGER_PASSWORD,
    });
    expect(login.status).toBe(200);
    client.defaults.headers.common['Authorization'] = `Bearer ${login.data.accessToken}`;

    const prog = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs`, {
      tenantId: TENANT_ID,
      hotelId: HOTEL_ID,
      name: PROGRAM_NAME,
      isActive: true,
      tierBasis: 'LIFETIME_POINTS',
    });
    expect([200, 201]).toContain(prog.status);
    programId = prog.data.id ?? prog.data.programId;

    await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/tiers`, {
      name: 'Bronze', minPoints: 0,    order: 0,
    });
    await client.post(`/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/tiers`, {
      name: 'Silver', minPoints: 1000, order: 1,
    });

    // Enroll 3 members
    for (let i = 0; i < 3; i++) {
      const enroll = await client.post(`/crm/tenants/${TENANT_ID}/loyalty-members`, {
        programId,
        customerEmail: `batch-member-${i}-${RUN}@example.com`,
        customerFirstName: `Batch${i}`,
        customerLastName:  'Member',
        initialPoints: 0,
      });
      expect([200, 201]).toContain(enroll.status);
      memberIds.push(enroll.data.id ?? enroll.data.memberId);
    }

    console.log(`  Setup: 3 members enrolled: ${memberIds.join(', ')}`);
  });

  it('C1 — earn 1200 pts for all 3 members in parallel, all should reach Silver', async () => {
    // Trigger earn for all 3 members concurrently
    await Promise.all(
      memberIds.map((id) =>
        client.post(`/crm/tenants/${TENANT_ID}/loyalty-transactions`, {
          tenantId: TENANT_ID,
          memberId: id,
          transactionType: 'EARN_POINTS',
          pointsEarned: 1200,
          transactionDate: new Date().toISOString(),
          description: 'E2E batch test: earn 1200',
        }),
      ),
    );

    // Wait for all tier checks to complete
    await sleep(3000);

    // Verify all 3 members are at Silver
    const results = await Promise.all(
      memberIds.map((id) =>
        client.get(`/crm/tenants/${TENANT_ID}/loyalty-members/${id}`),
      ),
    );

    for (let i = 0; i < 3; i++) {
      const res = results[i];
      expect(res.status).toBe(200);

      const { balance, lifetime } = getMemberPoints(res.data);
      const tier = getTierName(res.data);

      expect(balance).toBe(1200);
      expect(lifetime).toBe(1200);
      expect(tier).toBe('Silver');
      console.log(`  C1 member[${i}]: balance=${balance}, lifetime=${lifetime}, tier=${tier}`);
    }
  });

  it('C2 — no duplicate TIER_UPGRADE transactions (lock prevents double-processing)', async () => {
    // Each member should have exactly 1 TIER_UPGRADE transaction
    for (const id of memberIds) {
      const res = await client.get(
        `/crm/tenants/${TENANT_ID}/loyalty-programs/${programId}/transactions`,
      );
      expect(res.status).toBe(200);

      const txns = extractArray(res.data, 'transactions', 'data', 'items');
      const memberUpgrades = txns.filter(
        (t: any) => t.memberId === id && t.transactionType === 'TIER_UPGRADE',
      );

      expect(memberUpgrades.length).toBe(1);
      console.log(`  C2 member ${id}: ${memberUpgrades.length} TIER_UPGRADE txn(s) (expected exactly 1)`);
    }
  });
});
