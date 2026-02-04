# ENDPOINT #26 Analysis: GET /payment/onepay/config

**Status:** 🔴 **CRITICAL - ARCHITECTURAL ISSUE**
**Priority:** Fix to establish proper service pattern
**Complexity:** Low (1 file, simple pattern)
**Category:** OnePay Integration Configuration

---

## 1. Issue Summary

This endpoint **directly reads from environment variables and returns hardcoded response**, violating the architectural pattern of using services and NATS communication for all business logic.

### Current Problem
```typescript
@Get('onepay/config')
@ApiOperation({ summary: 'Get OnePay payment configuration (webhook mode detection)' })
async getOnePayConfig() {
  // ❌ BUG: Directly reads environment variables
  // ❌ BUG: No service call (should be on payment-service)
  // ❌ BUG: Hardcoded response format
  const webhookMode = !!process.env.ONEPAY_RETURN_URL;
  return {
    success: true,
    data: {
      webhookMode,
      returnUrl: process.env.ONEPAY_RETURN_URL || null,
    },
  };
}
```

### Issues
1. ❌ **No Service Pattern:** Should call `paymentService.getOnePayConfig()`
2. ❌ **Hardcoded Logic:** Response format hardcoded in controller
3. ❌ **No NATS:** Should use NATS messaging to payment-service
4. ❌ **No Contract:** No NATS contract defined
5. ❌ **No Error Handling:** If reading from env fails, no error response
6. ❌ **Missing Tenant Context:** No tenantId/hotelId isolation
7. ⚠️ **Sensitive Config Leak:** Returns raw URL from environment

---

## 2. Layer-by-Layer Current State

### LAYER 1: Controller
**File:** `/api-gateway/src/payment/payment.controller.ts` (Lines 722-752)

✅ **Decorators:** Proper RBAC with @Resource and @Action
❌ **Logic:** Hardcoded in controller, no service call
❌ **Pattern:** Violates service-first architecture

### LAYER 2: Service
**Status:** ❌ **NO SERVICE METHOD EXISTS**

Should have:
```typescript
async getOnePayConfig(tenantId: string, hotelId: string) {
  // Call NATS pattern: 'onepay.config'
}
```

**Current:** No implementation

### LAYER 3: NATS Contract
**Status:** ❌ **NOT DEFINED**

Missing:
- `GetOnePayConfigNatsRequest`
- `GetOnePayConfigNatsResponse`
- NATS pattern definition: `onepay.config`

### LAYER 4: Payment Service Handler
**Status:** ❌ **NOT IMPLEMENTED**

Should have NATS handler:
```typescript
@MessagePattern('onepay.config')
async getOnePayConfig(@Payload() payload: GetOnePayConfigNatsRequest)
```

### LAYER 5: Configuration Source
**Status:** 🟡 **PARTIAL**

Environment variables exist:
- `ONEPAY_RETURN_URL` (set by docker-compose)
- Other OnePay config (unknown if exists)

But should be stored in database with tenant scoping.

---

## 3. Data Flow Analysis

```
CURRENT (BROKEN):
  GET /payment/onepay/config
  ↓
  Controller.getOnePayConfig()
  ↓
  Hardcoded response {success: true, data: {...}}
  ↓
  No service call, no NATS, no database query
  ✅ Works, but violates architecture

PROPER (SHOULD BE):
  GET /payment/onepay/config?tenantId=XXX&hotelId=YYY
  ↓
  Controller extracts tenantId/hotelId
  ↓
  Controller calls paymentService.getOnePayConfig(tenantId, hotelId)
  ↓
  Service sends NATS: pattern='onepay.config', payload={tenantId, hotelId, ...}
  ↓
  Payment Service handler receives request
  ↓
  Handler queries database for OnePay config by tenantId
  ↓
  Returns configuration with proper error handling
  ↓
  Response back to frontend
```

---

## 4. Problems with Current Approach

### Problem 1: Missing Multi-Tenant Isolation
- ❌ No tenantId/hotelId validation
- ❌ Configuration is shared globally from env
- ❌ Can't have different OnePay configs per tenant
- ❌ No database scoping

### Problem 2: Configuration Not Persistent
- ❌ Stored only in environment variables
- ❌ Changes require restart
- ❌ No audit trail of changes
- ❌ Can't update via API

### Problem 3: Architectural Inconsistency
- ❌ Other payment endpoints use NATS pattern
- ❌ This endpoint breaks the pattern
- ❌ Makes codebase harder to understand
- ❌ Different error handling patterns

### Problem 4: Information Disclosure
- ⚠️ Returns raw URL from environment
- ⚠️ Webhook URL exposed via API
- ⚠️ Should mask sensitive information

### Problem 5: No Error Handling
- ❌ No try/catch
- ❌ No validation
- ❌ No NATS error response
- ❌ Returns hardcoded success even if config missing

---

## 5. Fix Options

### OPTION A: Quick Service Wrapper (Minimal)
**Effort:** 30 minutes | **Risk:** Low | **Completeness:** Medium

Wrap existing logic in service method without DB changes:

```typescript
// Step 1: Create service method
async getOnePayConfig(tenantId: string, hotelId: string) {
  const webhookMode = !!process.env.ONEPAY_RETURN_URL;
  return {
    webhookMode,
    returnUrl: process.env.ONEPAY_RETURN_URL || null,
  };
}

// Step 2: Update controller
async getOnePayConfig(@Query() query: any, @Req() req: any) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
  const response = await this.paymentService.getOnePayConfig(tenantId, hotelId);
  return { success: true, data: response };
}
```

**Pros:**
- ✅ Quick implementation
- ✅ Establishes service pattern
- ✅ Easy to test
- ✅ No breaking changes

**Cons:**
- ⚠️ Still uses environment variables
- ⚠️ No multi-tenant persistence
- ⚠️ No NATS communication

---

### OPTION B: Proper Service Pattern (Recommended)
**Effort:** 1-2 hours | **Risk:** Low | **Completeness:** High

Add NATS communication and service pattern:

```typescript
// Step 1: Create contract
export interface GetOnePayConfigNatsRequest {
  tenantId: string;
  hotelId: string;
}

export interface GetOnePayConfigData {
  webhookMode: boolean;
  returnUrl?: string;
  merchantId?: string;
  accessKey?: string;
}

export type GetOnePayConfigNatsResponse = NatsResponse<GetOnePayConfigData>;
```

```typescript
// Step 2: Create service method
async getOnePayConfig(tenantId: string, hotelId: string) {
  const result = await firstValueFrom(
    this.paymentClient.send<GetOnePayConfigNatsResponse, GetOnePayConfigNatsRequest>(
      'onepay.config',
      { tenantId, hotelId }
    )
  );
  return result;
}
```

```typescript
// Step 3: Create NATS handler
@MessagePattern('onepay.config')
async getOnePayConfig(@Payload() payload: GetOnePayConfigNatsRequest): Promise<NatsResponse> {
  try {
    this.logger.log(`Getting OnePay config for tenant: ${payload.tenantId}`);

    // For now, use environment variables
    // Later can query database for tenant-specific config
    const config = {
      webhookMode: !!process.env.ONEPAY_RETURN_URL,
      returnUrl: process.env.ONEPAY_RETURN_URL || undefined,
      merchantId: process.env.ONEPAY_MERCHANT_ID,
      accessKey: process.env.ONEPAY_ACCESS_KEY,
    };

    return NatsResponseHelper.success(config);
  } catch (error) {
    this.logger.error(`Failed to get OnePay config: ${error.message}`);
    return NatsResponseHelper.error(error.message);
  }
}
```

**Pros:**
- ✅ Proper service architecture
- ✅ NATS communication established
- ✅ Contract defines interface
- ✅ Ready for future database migration
- ✅ Consistent with other endpoints
- ✅ Proper error handling

**Cons:**
- ⚠️ More code to write
- ⚠️ Requires contract changes

---

### OPTION C: Full Database Persistence (Comprehensive)
**Effort:** 2-3 hours | **Risk:** Medium | **Completeness:** Excellent

OPTION B + database storage:

```typescript
// Step 1: Create OnePayConfig entity
@Entity('onepay_configs')
export class OnePayConfig extends BaseEntity {
  @Column()
  tenantId: string;

  @Column()
  webhookMode: boolean;

  @Column({ nullable: true })
  returnUrl: string;

  @Column()
  merchantId: string;

  @Column()
  accessKey: string;
}
```

```typescript
// Step 2: Create service to query database
async getOnePayConfig(tenantId: string): Promise<OnePayConfig> {
  const config = await this.onePayConfigRepository.findOne({
    where: { tenantId }
  });

  if (!config) {
    // Return defaults from environment if not in database
    return {
      webhookMode: !!process.env.ONEPAY_RETURN_URL,
      returnUrl: process.env.ONEPAY_RETURN_URL,
      merchantId: process.env.ONEPAY_MERCHANT_ID,
      accessKey: process.env.ONEPAY_ACCESS_KEY,
    };
  }

  return config;
}
```

```typescript
// Step 3: Add update endpoint to change config
@Post('onepay/config')
async updateOnePayConfig(@Body() dto: UpdateOnePayConfigDto, @Req() req: any) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req);
  const response = await this.paymentService.updateOnePayConfig(tenantId, dto);
  return { success: true, data: response };
}
```

**Pros:**
- ✅ Full multi-tenant support
- ✅ Persistent configuration
- ✅ API-driven config updates
- ✅ Audit trail possible
- ✅ Can vary per tenant

**Cons:**
- ⚠️ Requires database migration
- ⚠️ More complex implementation
- ⚠️ Need to handle defaults/fallbacks

---

## 6. Comparison

| Aspect | Option A | Option B | Option C |
|--------|----------|----------|----------|
| **Service Pattern** | ✅ Yes | ✅ Yes | ✅ Yes |
| **NATS Communication** | ❌ No | ✅ Yes | ✅ Yes |
| **Contract Defined** | ❌ No | ✅ Yes | ✅ Yes |
| **Multi-Tenant Support** | ❌ No | ✅ Yes | ✅ Yes |
| **Persistent Config** | ❌ No | ❌ No | ✅ Yes |
| **API Config Updates** | ❌ No | ❌ No | ✅ Yes |
| **Time Required** | 30 min | 1-2 hrs | 2-3 hrs |
| **Breaking Changes** | ❌ No | ❌ No | ⚠️ Possible |
| **Production Ready** | ⚠️ Minimal | ✅ Yes | ✅ Yes |

---

## 7. Recommended Path

**Phase 1 (TODAY):** Implement **OPTION B** (Proper Service Pattern)
- ✅ Fixes architectural inconsistency
- ✅ Establishes NATS communication
- ✅ Defines contract
- ✅ Ready for Phase 2

**Phase 2 (NEXT SPRINT):** Implement **OPTION C** (Database Persistence)
- ✅ Add OnePayConfig entity
- ✅ Migrate config to database
- ✅ Add update endpoints
- ✅ Remove env variable dependencies

---

## 8. Implementation Checklist (OPTION B)

- [ ] Add contract types to `/services/contracts/src/payment/nats/onepay.nats.ts`
  - `GetOnePayConfigNatsRequest`
  - `GetOnePayConfigData`
  - `GetOnePayConfigNatsResponse`

- [ ] Update API Gateway Service
  - Import contract types
  - Add `getOnePayConfig(tenantId, hotelId)` method
  - Send NATS request with contract types

- [ ] Update API Gateway Controller
  - Extract tenantId/hotelId
  - Call service method instead of hardcoded logic
  - Remove hardcoded response

- [ ] Update Payment Service NATS Handler
  - Add `@MessagePattern('onepay.config')`
  - Use contract types
  - Implement business logic
  - Add proper error handling

- [ ] Build & Test
  - Verify contract compilation
  - Test endpoint returns correct config
  - Test error handling

---

## Which option would you like me to implement?

1. **OPTION A** - Quick service wrapper (minimal)
2. **OPTION B** - Proper service pattern (recommended)
3. **OPTION C** - Full database persistence (comprehensive)
4. **Different endpoint** - Skip this for now
5. **Other** - Different approach

Your decision: **_______**
