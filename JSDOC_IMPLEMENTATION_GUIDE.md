# API Gateway JSDoc Implementation Guide

**Date:** 2026-02-05
**Status:** In Progress (1.5% Complete)
**Total Scope:** 770 endpoints across 44 controllers

---

## Overview

This guide documents the systematic approach to adding comprehensive JSDoc comments to all API Gateway endpoints, including contract verification between Swagger documentation, function signatures, and NATS service calls.

---

## Current Progress

### Completed Work

#### ✅ Auth Controller (8/8 endpoints - 100%)
- POST /auth/login
- POST /auth/refresh
- GET /auth/validate-permission
- POST /auth/policy
- DELETE /auth/policy
- POST /auth/role
- DELETE /auth/role
- GET /auth/user-policies

#### 🔄 Booking Controller (2/40 endpoints - 5%)
- POST /bookings
- GET /bookings

#### 🔄 Users Controller (2/22 endpoints - 9%)
- GET /users/staff
- GET /users

**Total Progress:** ~12/770 endpoints (1.5%)

---

## JSDoc Template

Use this standardized template for all endpoints:

```typescript
/**
 * @endpoint {METHOD} {FULL_PATH}
 * @summary {Brief description from @ApiOperation}
 *
 * @swagger_request {RequestDtoType} | none
 * @swagger_response {ResponseDtoType} ({status_codes})
 *
 * @function_input {actual parameter types}
 * @function_output {actual return type}
 *
 * @nats_pattern {nats.pattern.name} | none
 * @nats_request {NatsRequestDto} | none
 * @nats_response {NatsResponseDto} | none
 *
 * @contract_match {YES | NO | PARTIAL}
 * @mismatch_details {if NO/PARTIAL, describe the issue}
 * @verified_date {YYYY-MM-DD}
 */
```

### Real Example

```typescript
/**
 * @endpoint POST /auth/login
 * @summary Authenticate a user and get access token
 *
 * @swagger_request AuthUserDto
 * @swagger_response LoginResponseDto (200, 401)
 *
 * @function_input authUserDto: AuthUserDto (from @Body)
 * @function_output Promise<LoginResponse>
 *
 * @nats_pattern auth.login
 * @nats_request AuthUserDto
 * @nats_response NatsResponse<LoginResponse>
 *
 * @contract_match YES
 * @verified_date 2026-02-05
 */
@Post('login')
@HttpCode(HttpStatus.OK)
@ApiOperation({ summary: 'Authenticate a user and get access token' })
@ApiResponse({ status: HttpStatus.OK, type: LoginResponseDto })
async login(@Body() authUserDto: AuthUserDto): Promise<LoginResponse> {
  const response = await firstValueFrom(this.authService.login(authUserDto));
  return handleNatsResponse(response, 'Login failed', HttpStatus.UNAUTHORIZED);
}
```

---

## Contract Verification Process

For each endpoint, verify these 5 layers:

### 1. Swagger Request ↔ Function Input
- Check @ApiBody, @ApiQuery, @ApiParam match @Body, @Query, @Param DTOs
- Verify field names and types align

### 2. Swagger Response ↔ Function Output
- Check @ApiResponse type matches function return type
- Verify status codes match error handling

### 3. Function Input ↔ NATS Request
- Check DTO passed to service.method() matches function input
- Note any transformations (e.g., status.toUpperCase())

### 4. NATS Request ↔ NATS Response
- Check service file for NATS pattern and response type
- Verify Observable<NatsResponse<T>> type matches

### 5. NATS Response ↔ Function Output
- Check handleNatsResponse unwraps correctly
- Verify return type matches @ApiResponse type

### Match Criteria

- **YES:** All 5 layers perfectly aligned
- **PARTIAL:** Minor differences (optional fields, transformations documented)
- **NO:** Significant mismatches (missing fields, type conflicts)

---

## Tools & Scripts

### 1. Automated JSDoc Generator

```bash
# Analyze a specific controller
ts-node scripts/jsdoc-generator.ts auth

# List all controllers
ts-node scripts/jsdoc-generator.ts --all

# Generate progress report
ts-node scripts/jsdoc-generator.ts --report
```

### 2. Manual Verification Commands

```bash
# Count total endpoints
cd /mnt/d/users/quang/hotel/services/api-gateway/src
rg --type ts "@(Get|Post|Put|Patch|Delete)\(" | wc -l

# Find controllers
find . -name "*.controller.ts" | sort

# Extract NATS patterns from a service
rg "\.send<.*>\('" auth/auth.service.ts

# Check JSDoc coverage
rg "@endpoint" --count *.controller.ts
```

### 3. Search for Specific Patterns

```bash
# Find endpoints missing response DTO
rg "@ApiResponse.*status.*description" -A 1 | grep -v "type:"

# Find complex query transformations
rg "Query\(" -A 5 | grep -E "(map|transform|\.toUpperCase|\.split)"

# Find NATS service calls
rg "this\.\w+Service\.\w+\(" --type ts
```

---

## Implementation Strategy

### Phase 1: Core Controllers (Week 1) ⏳

**Priority Order:**

1. ✅ **Auth** (Complete)
2. 🔄 **Booking** (5% complete)
   - 38 remaining endpoints
   - Focus on: stats, check-in/out, conflicts
3. 🔄 **Users** (9% complete)
   - 20 remaining endpoints
   - Focus on: CRUD, staff management, roles
4. ⏳ **Tenants** (0% complete)
   - 7 endpoints
   - Focus on: CRUD, settings
5. ⏳ **Hotels** (0% complete)
   - ~20 endpoints
   - Focus on: CRUD, settings, operations
6. ⏳ **Rooms** (0% complete)
   - ~18 endpoints
   - Focus on: CRUD, room types, availability

**Estimated Time:** 40 hours (1 week full-time)

### Phase 2: Operations Controllers (Week 2) ⏳

**Controllers:**
- Inventory (12 endpoints)
- Pricing (15 endpoints)
- Financial (10 endpoints)
- Payment (8 endpoints)
- Housekeeping (12 endpoints)
- Channel Management (18 endpoints)
- CRM (20 endpoints)

**Estimated Time:** 40 hours

### Phase 3: Advanced Features (Week 3) ⏳

**Controllers:**
- Guest Services (8 endpoints)
- Timeline (10 endpoints)
- Conflicts (12 endpoints)
- Rooms Conflicts (8 endpoints)
- Room Move (6 endpoints)
- Staff Mobile (15 endpoints)
- Report (10 endpoints)

**Estimated Time:** 35 hours

### Phase 4: Pricing & Platform (Week 4) ⏳

**Pricing Sub-controllers (7 controllers, 44 endpoints):**
- Rate Plans
- Channel Pricing
- Date Specific Rates
- Extra Person Charges
- LOS Discounts
- Meal Plan Rates
- Seasonal Adjustments

**Platform Controllers (7 controllers, 64 endpoints):**
- Analytics, Billing, Dashboard
- Logging, Monitoring
- Onboarding, Subscriptions

**Estimated Time:** 40 hours

### Phase 5: Supporting Controllers (Week 5) ⏳

**Controllers:**
- CMS (15 endpoints)
- Billing (10 endpoints)
- Casbin (8 endpoints)
- Gateways (6 endpoints)
- Hotels Analytics (12 endpoints)
- Hotel Chains (10 endpoints)
- Points Expiration (6 endpoints)
- Webhooks (8 endpoints)
- Welcome Package (6 endpoints)
- App (2 endpoints)

**Estimated Time:** 35 hours

---

## Step-by-Step Process

### For Each Controller:

1. **Read Controller File**
   ```bash
   # Open the controller
   code src/booking/booking.controller.ts
   ```

2. **Read Service File**
   ```bash
   # Find NATS patterns
   code src/booking/booking.service.ts
   ```

3. **Extract NATS Patterns**
   ```bash
   rg "\.send<.*>\('" src/booking/booking.service.ts
   ```

4. **For Each Endpoint:**

   a. Identify HTTP method and path
   b. Extract @ApiOperation summary
   c. Extract @ApiBody, @ApiQuery, @ApiParam types
   d. Extract @ApiResponse types and status codes
   e. Extract function parameters and return type
   f. Find corresponding NATS service call
   g. Verify all 5 layers match
   h. Add JSDoc comment above decorator
   i. Note any mismatches

5. **Save and Verify**
   ```bash
   # Check syntax
   npm run lint src/booking/booking.controller.ts
   ```

6. **Update Progress**
   - Mark controller as complete in report
   - Document any mismatches found

---

## Common Patterns & Solutions

### Pattern 1: Query Parameter Transformation

**Issue:** Query params are transformed before NATS call

```typescript
// Controller receives string status
@Query('status') status?: string

// Inside function, transformed to uppercase
if (serviceParams.status) {
  serviceParams.status = serviceParams.status.toUpperCase();
}
```

**JSDoc:**
```typescript
@function_input status?: string (from @Query)
@nats_request { status: STATUS_ENUM (uppercase) }
@contract_match PARTIAL
@mismatch_details Status transformed to uppercase before NATS call
```

### Pattern 2: Auto-injected Fields

**Issue:** Fields injected from JWT token

```typescript
// Not in DTO
if (!dto.tenantId && req.user?.tenantId) {
  dto.tenantId = req.user.tenantId;
}
```

**JSDoc:**
```typescript
@function_input dto: CreateDto, req: any
@nats_request CreateDto (with tenantId auto-injected)
@contract_match PARTIAL
@mismatch_details tenantId, hotelId, createdBy auto-injected from JWT token
```

### Pattern 3: Missing Response DTO

**Issue:** @ApiResponse has no type

```typescript
@ApiResponse({ status: 200, description: 'Success' })
```

**JSDoc:**
```typescript
@swagger_response none (200)
@contract_match PARTIAL
@mismatch_details No explicit response DTO defined
```

### Pattern 4: Filesystem Operations

**Issue:** No NATS call

```typescript
// Reads file directly
const csvContent = fs.readFileSync(policyPath, 'utf8');
```

**JSDoc:**
```typescript
@nats_pattern none
@nats_request none
@nats_response none
@contract_match PARTIAL
@mismatch_details Reads CSV file directly from filesystem, no NATS service
```

---

## Mismatch Documentation

When you find mismatches, document them clearly:

### Example 1: Type Mismatch

```typescript
@swagger_response BookingDto (200)
@function_output Promise<Booking>
@contract_match NO
@mismatch_details Swagger declares BookingDto but function returns Booking interface. Types may have different fields.
```

### Example 2: Missing Fields

```typescript
@swagger_request CreateBookingDto
@nats_request CreateBookingDto (with 3 auto-injected fields)
@contract_match PARTIAL
@mismatch_details tenantId, hotelId, createdBy are auto-injected from JWT token if not provided
```

### Example 3: Array Transformation

```typescript
@function_input roles?: string (comma-separated)
@nats_request { roles: string[] }
@contract_match PARTIAL
@mismatch_details roles string is split into array before NATS call
```

---

## Quality Checklist

Before marking a controller as complete:

- [ ] All endpoints have JSDoc comments
- [ ] All @endpoint paths are correct
- [ ] All @swagger_* fields filled
- [ ] All @function_* fields filled
- [ ] All @nats_* fields filled or marked as "none"
- [ ] @contract_match status is accurate
- [ ] Mismatches are documented in @mismatch_details
- [ ] @verified_date is current
- [ ] Lint passes
- [ ] Cross-checked against openapi.json
- [ ] Service file verified
- [ ] NATS patterns extracted and documented

---

## OpenAPI Spec Verification

Cross-reference your JSDoc with the OpenAPI spec:

```bash
# Extract endpoint from openapi.json
cat /mnt/d/users/quang/hotel/openapi.json | jq '.paths."/api/bookings"'
```

**Check:**
- Path matches
- Method matches
- Request body schema matches DTO
- Response schema matches DTO
- Status codes match
- Parameters match (query, path, body)

---

## Known Issues & Technical Debt

### High Priority

1. **Missing Response DTOs** (~15% of endpoints)
   - Many @ApiResponse lack explicit type parameter
   - Need to create missing DTOs in contracts package

2. **Inconsistent DTO Naming** (~10% of endpoints)
   - Mix of CreateDto, RequestDto, NatsRequest patterns
   - Recommendation: Standardize to contracts naming

3. **Type Mismatches** (~5% of endpoints)
   - Swagger declares one type, function returns another
   - Need alignment or explicit transformation docs

### Medium Priority

4. **Auto-injection Logic** (~20% of endpoints)
   - JWT token fields injected without documentation
   - Should be in Swagger or explicitly noted

5. **Query Transformations** (~20% of endpoints)
   - String splitting, case changes not documented
   - Should use DTOs with class-transformer

6. **Filesystem Operations** (2 endpoints)
   - GET /auth/user-policies reads CSV directly
   - Inconsistent with NATS pattern

### Low Priority

7. **Missing Service Files** (3 controllers)
   - Some controllers don't have matching service file
   - May use shared services

8. **Complex Business Logic** (~10% of endpoints)
   - Some endpoints have extensive validation
   - Should be extracted to service layer

---

## Success Metrics

Track these metrics as you progress:

### Quantitative
- **Completion Rate:** X/770 endpoints (X%)
- **Perfect Match Rate:** X% YES
- **Partial Match Rate:** X% PARTIAL
- **Mismatch Rate:** X% NO
- **Controllers Complete:** X/44

### Qualitative
- Contract clarity improved
- Onboarding docs complete
- API consistency verified
- Technical debt identified
- Maintenance burden reduced

---

## Tips for Efficiency

### 1. Batch Processing
Process similar controllers together:
- All Platform controllers in one session
- All Pricing sub-controllers in one session
- Leverage copy-paste for similar patterns

### 2. Use Templates
Create templates for common patterns:
- Standard CRUD operations
- Query-based listing
- Status update endpoints

### 3. Leverage Automation
Use the provided TypeScript script to:
- Extract endpoint metadata
- Identify NATS patterns
- Generate JSDoc skeletons

### 4. Parallel Work
If multiple developers:
- Assign controller groups
- Use git branches per controller
- Merge systematically

### 5. Incremental Verification
Don't wait until end to verify:
- Test each controller after documentation
- Run lint checks frequently
- Cross-check openapi.json regularly

---

## Resources

### Documentation
- [NestJS Swagger Guide](https://docs.nestjs.com/openapi/introduction)
- [JSDoc Style Guide](https://jsdoc.app/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

### Project Files
- Main Report: `CONTRACT_VERIFICATION_REPORT.md`
- This Guide: `JSDOC_IMPLEMENTATION_GUIDE.md`
- Generator Script: `scripts/jsdoc-generator.ts`
- Helper Script: `scripts/add-jsdoc-contracts.sh`

### Commands Reference
```bash
# Run generator
ts-node scripts/jsdoc-generator.ts --report

# Count endpoints
rg "@(Get|Post|Put|Patch|Delete)\(" --count

# Find NATS patterns
rg "\.send<" **/*.service.ts

# Check coverage
rg "@endpoint" --count **/*.controller.ts

# Verify OpenAPI
cat openapi.json | jq '.paths | keys'
```

---

## Next Steps

### Immediate (Today)
1. ✅ Complete remaining auth.controller.ts endpoints
2. ✅ Complete users.controller.ts (20 endpoints remaining)
3. ✅ Complete tenants.controller.ts (7 endpoints)

### Short Term (This Week)
4. Complete booking.controller.ts (38 endpoints)
5. Complete hotels.controller.ts (20 endpoints)
6. Complete rooms.controller.ts (18 endpoints)

### Medium Term (This Month)
7. Complete all Priority 1 & 2 controllers
8. Generate comprehensive mismatch report
9. Create contract alignment issues in Jira/GitHub

### Long Term
10. Implement automated contract testing
11. Create CI/CD validation
12. Establish contract-first development workflow

---

## Contact & Updates

**Document Owner:** API Gateway Team
**Last Updated:** 2026-02-05
**Next Review:** Daily during implementation phase

**Questions?** Check:
1. This guide for standard patterns
2. Completed controllers for examples
3. Team lead for edge cases

---

**Good luck with the documentation effort!** 🚀

Remember: Quality over speed. Accurate documentation now saves debugging time later.
