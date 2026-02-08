# JSDoc Contract Verification - Quick Start

## TL;DR

**Goal:** Add JSDoc comments to all 770 endpoints across 44 controllers
**Progress:** ~12/770 (1.5%) ✅
**Time Needed:** ~5 weeks full-time

---

## 🚀 Quick Start (5 Minutes)

### 1. See What's Done

```bash
cd /mnt/d/users/quang/hotel/services/api-gateway

# View completed examples
cat src/auth/auth.controller.ts | less

# Check progress
ts-node scripts/jsdoc-generator.ts --report
```

### 2. Pick a Controller

```bash
# List all controllers
ts-node scripts/jsdoc-generator.ts --all

# Start with tenants (easiest, only 7 endpoints)
code src/tenants/tenants.controller.ts
code src/tenants/tenants.service.ts
```

### 3. Add JSDoc to One Endpoint

**Before:**
```typescript
@Get()
@ApiOperation({ summary: 'Get all tenants' })
async getAllTenants(@Query('status') status?: string) {
  // ...
}
```

**After:**
```typescript
/**
 * @endpoint GET /tenants
 * @summary Get all tenants with optional filters
 *
 * @swagger_request none
 * @swagger_response TenantResponseDto[] (200)
 *
 * @function_input status?: string (from @Query)
 * @function_output Promise<TenantResponseDto[]>
 *
 * @nats_pattern tenant.findAll
 * @nats_request { status? }
 * @nats_response NatsResponse<TenantResponseDto[]>
 *
 * @contract_match YES
 * @verified_date 2026-02-05
 */
@Get()
@ApiOperation({ summary: 'Get all tenants' })
async getAllTenants(@Query('status') status?: string) {
  // ...
}
```

### 4. Find NATS Pattern

```bash
# Extract NATS patterns from service file
rg "\.send<.*>\('" src/tenants/tenants.service.ts
```

Example output:
```
tenant.findAll
tenant.findOne
tenant.create
tenant.update
tenant.delete
```

### 5. Verify Contract Match

Check these 5 things:

✅ Swagger Request ↔ Function Input
✅ Swagger Response ↔ Function Output
✅ Function Input ↔ NATS Request
✅ NATS Request ↔ NATS Response
✅ NATS Response ↔ Function Output

If all match → `@contract_match YES`
If minor issues → `@contract_match PARTIAL`
If major issues → `@contract_match NO`

---

## 📋 JSDoc Template (Copy-Paste)

```typescript
/**
 * @endpoint {METHOD} {PATH}
 * @summary {DESCRIPTION}
 *
 * @swagger_request {TYPE} | none
 * @swagger_response {TYPE} ({CODES})
 *
 * @function_input {PARAMS}
 * @function_output {RETURN_TYPE}
 *
 * @nats_pattern {PATTERN} | none
 * @nats_request {TYPE} | none
 * @nats_response {TYPE} | none
 *
 * @contract_match YES | PARTIAL | NO
 * @mismatch_details {IF_NEEDED}
 * @verified_date 2026-02-05
 */
```

---

## 🎯 Recommended Order

### Start Here (Easiest)
1. ✅ **Auth** (8 endpoints) - DONE
2. **Tenants** (7 endpoints) - 30 min
3. **App** (2 endpoints) - 10 min

### Then Do (Medium)
4. **Users** (22 endpoints) - 2 hours
5. **Hotels** (20 endpoints) - 2 hours
6. **Rooms** (18 endpoints) - 2 hours

### Save for Later (Complex)
7. **Booking** (40 endpoints) - 4 hours
8. **Channel Management** (18 endpoints) - 2 hours
9. **CRM** (20 endpoints) - 2 hours

---

## 🔍 Common Patterns

### Pattern 1: Standard CRUD

```typescript
/**
 * @endpoint POST /tenants
 * @summary Create a new tenant
 *
 * @swagger_request CreateTenantDto
 * @swagger_response TenantResponseDto (201, 400)
 *
 * @function_input createTenantDto: CreateTenantDto (from @Body)
 * @function_output Promise<TenantResponseDto>
 *
 * @nats_pattern tenant.create
 * @nats_request CreateTenantDto
 * @nats_response NatsResponse<TenantResponseDto>
 *
 * @contract_match YES
 * @verified_date 2026-02-05
 */
```

### Pattern 2: Query Filters

```typescript
/**
 * @endpoint GET /tenants
 * @summary Get all tenants with filters
 *
 * @swagger_request none
 * @swagger_response TenantResponseDto[] (200)
 *
 * @function_input country?: string, city?: string, status?: string (from @Query)
 * @function_output Promise<TenantResponseDto[]>
 *
 * @nats_pattern tenant.findAll
 * @nats_request { country?, city?, status? }
 * @nats_response NatsResponse<TenantResponseDto[]>
 *
 * @contract_match YES
 * @verified_date 2026-02-05
 */
```

### Pattern 3: With Transformation

```typescript
/**
 * @endpoint GET /bookings
 * @summary Get bookings with status filter
 *
 * @swagger_request none
 * @swagger_response BookingDto[] (200)
 *
 * @function_input status?: string (from @Query)
 * @function_output Promise<BookingDto[]>
 *
 * @nats_pattern booking.findAll
 * @nats_request { status: STATUS_ENUM (uppercase) }
 * @nats_response NatsResponse<BookingDto[]>
 *
 * @contract_match PARTIAL
 * @mismatch_details Status query param transformed to uppercase before NATS call
 * @verified_date 2026-02-05
 */
```

### Pattern 4: Auto-Injection

```typescript
/**
 * @endpoint POST /bookings
 * @summary Create a booking
 *
 * @swagger_request CreateBookingDto
 * @swagger_response BookingResponseDto (201, 400)
 *
 * @function_input bookingData: CreateBookingDto, req: any (from @Body and @Req)
 * @function_output Promise<BookingResponseDto>
 *
 * @nats_pattern booking.create
 * @nats_request CreateBookingDto (with tenantId, hotelId, createdBy auto-injected)
 * @nats_response NatsResponse<BookingResponseDto>
 *
 * @contract_match PARTIAL
 * @mismatch_details tenantId, hotelId, createdBy auto-injected from JWT token if not provided
 * @verified_date 2026-02-05
 */
```

---

## ⚠️ Watch Out For

### ❌ Missing Response DTO

```typescript
@ApiResponse({ status: 200, description: 'Success' })
// ❌ No type specified!
```

**Fix:** Add explicit type
```typescript
@ApiResponse({ status: 200, description: 'Success', type: MyResponseDto })
```

### ❌ No NATS Service

```typescript
// Reads file directly instead of calling service
const data = fs.readFileSync('policy.csv');
```

**JSDoc:**
```typescript
@nats_pattern none
@contract_match PARTIAL
@mismatch_details Reads CSV file directly from filesystem, no NATS service
```

### ❌ Type Mismatch

```typescript
@ApiResponse({ type: BookingDto })
async getBooking(): Promise<Booking> { // ❌ Different type!
```

**JSDoc:**
```typescript
@contract_match NO
@mismatch_details Swagger declares BookingDto but function returns Booking interface
```

---

## 📊 Progress Tracking

```bash
# Generate latest report
ts-node scripts/jsdoc-generator.ts --report

# Check your controller
ts-node scripts/jsdoc-generator.ts tenants

# Count total documented
rg "@endpoint" src/**/*.controller.ts --count
```

---

## 🆘 Need Help?

### Read These First
1. **JSDOC_IMPLEMENTATION_GUIDE.md** - Full detailed guide
2. **CONTRACT_VERIFICATION_REPORT.md** - Current status & findings
3. **src/auth/auth.controller.ts** - Perfect example

### Common Questions

**Q: What if there's no service file?**
A: Mark as `@nats_pattern none` and note in mismatch_details

**Q: What if types don't match?**
A: Mark as `@contract_match NO` and document the mismatch

**Q: How detailed should mismatch_details be?**
A: Enough for a developer to understand and fix the issue

**Q: Do I need to fix mismatches?**
A: No! Just document them. Fixes come later.

**Q: Can I use AI to help?**
A: Yes, but verify the NATS patterns manually

---

## ✅ Quality Checklist

Before moving to next controller:

- [ ] All endpoints have JSDoc
- [ ] All `@endpoint` paths are correct
- [ ] All `@nats_pattern` verified in service file
- [ ] All `@contract_match` status is accurate
- [ ] Mismatches documented
- [ ] Lint passes: `npm run lint src/[controller-path]`
- [ ] Committed to git

---

## 🏆 Goals

### This Week
- [ ] Complete tenants.controller.ts (7 endpoints)
- [ ] Complete users.controller.ts (22 endpoints)
- [ ] Complete hotels.controller.ts (20 endpoints)
- [ ] Complete rooms.controller.ts (18 endpoints)

**Total:** 67 endpoints → 9% progress

### This Month
- [ ] All Priority 1 controllers (Core)
- [ ] All Priority 2 controllers (Operations)

**Total:** ~350 endpoints → 45% progress

---

## 💡 Pro Tips

1. **Work in batches** - Do all GET endpoints first, then POST, etc.
2. **Copy similar patterns** - CRUD operations are often identical
3. **Use VS Code snippets** - Create snippet for JSDoc template
4. **Verify as you go** - Don't wait until end to check NATS patterns
5. **Take breaks** - This is tedious work, pace yourself

---

## 📦 Files You Created

```
services/api-gateway/
├── CONTRACT_VERIFICATION_REPORT.md       # Main findings report
├── JSDOC_IMPLEMENTATION_GUIDE.md         # Comprehensive guide
├── QUICK_START.md                        # This file!
└── scripts/
    ├── jsdoc-generator.ts                # Automation tool
    └── add-jsdoc-contracts.sh            # Helper script
```

---

## 🚀 Start Now!

```bash
# 1. Open a simple controller
code src/tenants/tenants.controller.ts

# 2. Add JSDoc to first endpoint (use template above)

# 3. Verify NATS pattern
rg "\.send<" src/tenants/tenants.service.ts

# 4. Save and check
npm run lint src/tenants/tenants.controller.ts

# 5. Commit
git add src/tenants/tenants.controller.ts
git commit -m "docs: Add JSDoc to tenants controller GET endpoint"

# 6. Repeat for remaining endpoints
```

---

**You got this!** 💪

Start with one endpoint. Then another. Before you know it, you'll have completed a controller. Then another. Progress compounds!

