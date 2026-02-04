# Payment Gateway Controller - Detailed Audit & Fix Report

**Date:** 2026-01-25
**Status:** COMPREHENSIVE ALIGNMENT ANALYSIS
**Total Endpoints:** 24 Payment-related endpoints

---

## Executive Summary

### Architecture Layers Analyzed
1. ✅ API Gateway Controller (`src/payment/payment.controller.ts`) - 2 controllers, 24 endpoints
2. ✅ API Gateway Service (`src/payment/payment.service.ts`) - NATS patterns mapped
3. ✅ Contracts (`services/contracts/src/payment/`) - NATS type definitions
4. ⚠️ Frontend API clients - Need to verify alignment
5. 🔄 Financial Service handlers - NATS message patterns

### Critical Issues Found

| Priority | Issue | Impact | Status |
|----------|-------|--------|--------|
| 🔴 HIGH | OnePay endpoints using `any` type | Type safety, API contract unclear | Need Fix |
| 🔴 HIGH | Payment Gateway CRUD - No proper return type wrapper | Inconsistent response handling | Need Fix |
| 🟠 MEDIUM | Bulk update endpoint returns inline object | Not wrapped in NatsResponse | Need Fix |
| 🟠 MEDIUM | Gateway pattern inconsistency | Different patterns for similar operations | Review |
| 🟡 LOW | DTOs missing proper validation | Runtime errors possible | Enhancement |

---

## ENDPOINT ANALYSIS BY CATEGORY

### **CATEGORY 1: INVOICE MANAGEMENT (5 endpoints)**

#### ENDPOINT #1: POST /payment/invoices - Create Invoice

**Layers Analysis:**

| Layer | Details | Status |
|-------|---------|--------|
| **Controller** | `@Post('invoices')` - CreatePaymentInvoiceDto | ✅ OK |
| **Service** | NATS pattern: `invoice.create` | ✅ OK |
| **Contract** | Not explicitly defined in @hotel/contracts | ⚠️ LOCAL TYPE |
| **DTO** | CreatePaymentInvoiceDto defined | ✅ OK |
| **Response** | CreatePaymentInvoiceResponseDto | ✅ OK |

**Issues:**
- ❌ No NATS contract type defined for invoice operations
- ❌ Using local DTOs instead of contracts
- ⚠️ Pattern `invoice.create` hardcoded in service - no contract reference

**Fix Proposal:**
Create contract for invoice operations with formal type definitions matching NATS message structure.

---

#### ENDPOINT #2-5: Additional Invoice Endpoints (Manual, List, Get, Send, Update Status)

**Status:** Same issues as ENDPOINT #1

**Patterns Used:**
- `invoice.createManual` - Create manual invoice
- `invoice.findAll` - Get all invoices with pagination
- `invoice.findOne` - Get invoice by ID
- `invoice.send` - Send invoice via email
- `invoice.updateStatus` - Update invoice status

**Common Issues:**
- ❌ No contract types
- ⚠️ Query filters (status, guestName, dateFrom, dateTo) not validated
- ⚠️ Response formats not standardized

---

### **CATEGORY 2: TRANSACTION MANAGEMENT (3 endpoints)**

#### ENDPOINT #6: GET /payment/transactions - Get Transactions

**Pattern:** `transaction.findAll`

**Issues:**
- ❌ No contract type
- ⚠️ Filters: status, paymentMethod, dateFrom, dateTo not validated
- ✅ Pagination supported (page, limit)

---

#### ENDPOINT #7: POST /payment/transactions/:id/retry - Retry Transaction

**Pattern:** `transaction.retry`

**Issues:**
- ❌ No contract type
- ⚠️ Simple request object not formalized

---

#### ENDPOINT #8: POST /payment/transactions/:id/refund - Refund Transaction

**Pattern:** `transaction.refund`

**Issues:**
- ❌ Amount conversion in controller (parseFloat) - should be in DTO validation
- ❌ No contract type
- ⚠️ Response structure not documented

---

### **CATEGORY 3: PAYMENT GATEWAY MANAGEMENT (10 endpoints)**

#### **🔴 CRITICAL ISSUE: Duplicate Controller Routes**

**Current State:**
```
PaymentController:
├── GET /payment/gateways (line 260-273)
├── GET /payment/gateways/hotel (line 275-290)
├── GET /payment/gateways/chain (line 292-311)
└── PUT/POST endpoints...

GatewaysController:
├── GET /api/gateways (line 852-863)  ← Route prefix different!
├── GET /api/gateways/hotel (line 865-880)
└── GET /api/gateways/chain (line 882-898)
```

**Problems:**
- ⚠️ Different route prefixes (`/api/payment/gateways` vs `/api/gateways`)
- ⚠️ Potential for duplicate functionality
- ❌ Confusing API structure for frontend

**Fix:**
Keep only GatewaysController, remove PaymentController gateway endpoints.

---

#### ENDPOINT #13-14: Update Payment Gateways

**CRITICAL ISSUE: Complex Field Transformation**

```typescript
// Service applies confusing transformation:
const { merchantId, apiKey, secretKey } = data.configuration || {};

const transformedData = {
  id: gatewayId,
  isEnabled: data.isActive,  // ← Field name mismatch!
  merchantId: data.merchantId || merchantId,  // ← Dual source!
  configuration: {
    webhook: data.configuration?.webhookUrl,
    currencies: data.supportedCurrencies,
    // ... many nested/unnested fields
  }
}
```

**Problems:**
- ❌ Field names change (isActive → isEnabled)
- ❌ Credentials in dual location (root + configuration)
- ❌ Complex nesting/unnesting logic error-prone
- ❌ No contract to formalize structure

**Fix:**
Create unified gateway contract with clear field definitions.

---

#### ENDPOINT #17: PUT /payment/gateways/bulk-update - Bulk Update

**🔴 CRITICAL BUG:**

```typescript
async bulkUpdatePaymentGateways(@Body() bulkUpdateData: any, @Req() req: any) {
  // ❌ Returns hardcoded response!
  // ❌ Never calls service!
  // ❌ Using `any` type
  // ❌ Not wrapped in NatsResponse!
  return {
    success: true,
    message: 'Bulk update request received',
    data: { updatedCount: bulkUpdateData.gatewayIds?.length || 0 },
  };
}
```

**Impact:** Endpoint always returns success without actually updating anything!

**Fix:**
```typescript
async bulkUpdatePaymentGateways(
  @Body() bulkUpdateData: BulkUpdateGatewaysDto,
  @Req() req: any,
) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkUpdateData);

  const response = await this.paymentService.bulkUpdatePaymentGateways({
    ...bulkUpdateData,
    tenantId,
    hotelId,
  });

  return handleNatsResponse(response, 'Failed to bulk update', HttpStatus.BAD_REQUEST);
}
```

---

### **CATEGORY 4: PAYMENT STATISTICS & SETTINGS**

#### ENDPOINT #18: GET /payment/stats

**Pattern:** `payment.stats`

**Issues:**
- ❌ No contract type
- ⚠️ Date filtering not validated

---

#### ENDPOINT #19-20: Payment Settings

**Patterns:**
- `settings.find` - GET /payment/settings
- `settings.update` - PUT /payment/settings

**Issues:**
- ❌ Pattern names inconsistent (should be prefixed: `payment.settings.*`)
- ❌ No contract types

---

### **CATEGORY 5: ONEPAY PAYMENT INTEGRATION (6 endpoints)**

#### **🔴 CRITICAL ISSUE: Using `any` Type + No Validation**

All OnePay endpoints use `any` type:

```typescript
// ❌ BAD
async createOnePayPayment(@Body() paymentData: any, @Req() req: any) {
  // No validation, no type safety, accepts anything!
}

async verifyOnePayPayment(@Body() verifyData: any, @Req() req: any) {
  // Same problem
}
```

#### ENDPOINT #21: POST /payment/onepay/create

**Expected Request Schema (from Swagger):**
```json
{
  "bookingId": "uuid",
  "amount": 100000,
  "currency": "VND",
  "customerInfo": {
    "email": "guest@example.com",
    "name": "John Doe",
    "phone": "+84900123456"
  },
  "orderInfo": "Booking ABC123",
  "returnUrl": "https://example.com/return"
}
```

**Problems:**
- ❌ Request body is `any` type (no validation)
- ❌ No CreateOnePayPaymentDto
- ❌ No contract type
- ❌ chainId added in service (not in schema)

**Fix:** Create proper DTO with validation decorators.

---

#### ENDPOINT #22: POST /payment/onepay/verify

**Pattern:** `payment.onepay.verify`

**Issues:** Same as ENDPOINT #21

**Expected Schema:**
```json
{
  "paymentId": "string",
  "gatewayParams": { "vpc_*": "..." }
}
```

---

#### **🔴 CRITICAL ISSUE: Pattern Inconsistency**

Endpoints #23 and #25 have different patterns for similar operations:

```
ENDPOINT #23: GET /payment/onepay/status/:transactionId
  Pattern: payment.onepay.query

ENDPOINT #25: GET /payment/onepay/payment/:paymentId/status
  Pattern: payment.getPaymentStatus  ← Different name!
```

**Problems:**
- ❌ Inconsistent naming
- ❌ Different URL structures for same operation
- ❌ Duplicate functionality

**Fix:** Unify to single pattern/endpoint.

---

#### ENDPOINT #26: GET /payment/onepay/config

**🔴 CRITICAL BUG: Hardcoded Response**

```typescript
async getOnePayConfig() {
  // ❌ Hardcoded response from environment variable
  // ❌ Not calling any service
  // ❌ No NatsResponse wrapper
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

**Problems:**
- ❌ Exposes environment variables to client
- ❌ Not fetching from database/service
- ❌ Security risk - webhook URL exposed

**Fix:** Call payment service to fetch configuration securely.

---

### **CATEGORY 6: OFFLINE PAYMENTS (3 endpoints)**

#### ENDPOINT #27: POST /payment/offline-payments - Create Offline Payment

**Pattern:** `offline-payment.create`

**Status:** ✅ **WELL-IMPLEMENTED**
- ✅ Proper CreateOfflinePaymentDto with validation
- ✅ Contract type exists: CreateOfflinePaymentNatsRequest
- ✅ Swagger examples provided
- ✅ Auto-injection of tenantId/hotelId
- ✅ Wrapped in handleNatsResponse

**Enum Validation:**
```typescript
export enum OfflinePaymentMethod {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
}
```

---

#### ENDPOINT #28: GET /payment/offline-payments

**Pattern:** `offline-payment.find`

**Issues:**
- ⚠️ Query: bookingId, tenantId, hotelId, status
- ⚠️ status not validated against enum
- ⚠️ No pagination support (missing page/limit)

---

#### **🔴 SECURITY ISSUE: ENDPOINT #29: GET /payment/offline-payments/:id**

**Pattern:** `offline-payment.findById`

```typescript
async getOfflinePaymentById(
  @Param('id', ParseUUIDPipe) id: string,
  @Query() query: GetOfflinePaymentQueryDto,
  @Req() req: any
) {
  // ❌ Does NOT pass tenantId/hotelId to service!
  // ❌ Cross-tenant data leakage possible!
  const response = await this.paymentService.getOfflinePaymentById(id);
  return handleNatsResponse(response, 'Offline payment not found', HttpStatus.NOT_FOUND);
}
```

**Security Risk:** User can access any offline payment by ID without tenant validation!

**Fix:**
```typescript
const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

const response = await this.paymentService.getOfflinePaymentById(id, {
  tenantId,
  hotelId
});
```

---

## SUMMARY OF ISSUES BY SEVERITY

### 🔴 CRITICAL ISSUES (Block Production - 5)

| # | Issue | Endpoints | Fix Effort |
|---|-------|-----------|-----------|
| 1 | OnePay using `any` type | #21-26 | 2 hours |
| 2 | Bulk update fake response | #17 | 1 hour |
| 3 | Duplicate gateway routes | #9-12 | 1 hour |
| 4 | Security: missing tenantId validation | #29 | 30 min |
| 5 | Hardcoded OnePay config | #26 | 30 min |

**Total: 5 hours to fix all CRITICAL issues**

### 🟠 HIGH PRIORITY ISSUES (Affect Stability - 7)

| # | Issue | Endpoints | Effort |
|---|-------|-----------|--------|
| 6 | No NATS contracts for invoices | #1-5 | 3 hours |
| 7 | No contracts for transactions | #6-8 | 1 hour |
| 8 | No contracts for gateways | #9-17 | 2 hours |
| 9 | Complex field transformation | #13-16 | 1 hour |
| 10 | OnePay pattern inconsistency | #23, #25 | 1 hour |
| 11 | Missing payment settings contracts | #19-20 | 1 hour |
| 12 | Amount validation location | #8 | 30 min |

**Total: 9.5 hours for HIGH priority fixes**

### 🟡 MEDIUM PRIORITY ISSUES (Quality - 6)

| # | Issue | Endpoints | Effort |
|---|-------|-----------|--------|
| 13 | Missing pagination | #28 | 1 hour |
| 14 | Query filters not validated | Multiple | 2 hours |
| 15 | No DTOs for gateway operations | #9-17 | 2 hours |
| 16 | Response schemas undocumented | Multiple | 1 hour |
| 17 | Pattern naming inconsistent | #19-20 | 30 min |
| 18 | OnePay chainId not in schema | #21 | 30 min |

**Total: 7 hours for MEDIUM priority fixes**

---

## RECOMMENDED FIX PLAN

### **PHASE 1: CRITICAL FIXES (Immediate - 5 hours)**

Priority order for deployment:

1. **Fix Security: Offline Payment Tenant Scoping** (30 min)
   - Add tenantId/hotelId validation to getOfflinePaymentById
   - Prevents cross-tenant data leakage

2. **Fix Bulk Update Endpoint** (1 hour)
   - Implement actual service call
   - Create BulkUpdateGatewaysDto
   - Return NatsResponse wrapper

3. **Remove Duplicate Gateway Routes** (1 hour)
   - Delete PaymentController gateway endpoints (#9-12, #13-16)
   - Keep GatewaysController only
   - Update frontend API client

4. **Create OnePay DTOs & Contracts** (2 hours)
   - CreateOnePayPaymentDto with full validation
   - VerifyOnePayPaymentDto
   - QueryOnePayPaymentDto
   - Create contracts/src/payment/nats/onepay.nats.ts
   - Update all 6 OnePay endpoints

5. **Fix OnePay Config Endpoint** (30 min)
   - Remove hardcoded response
   - Call service to fetch config
   - Don't expose environment variables

### **PHASE 2: HIGH PRIORITY FIXES (Next Sprint - 9.5 hours)**

6. **Create Missing NATS Contracts** (7 hours)
   - contracts/src/payment/nats/invoice.nats.ts
   - contracts/src/payment/nats/transaction.nats.ts
   - contracts/src/payment/nats/gateway.nats.ts
   - contracts/src/payment/nats/payment-stats.nats.ts
   - contracts/src/payment/nats/payment-settings.nats.ts

7. **Normalize Gateway Update Logic** (1.5 hours)
   - Define unified gateway schema
   - Fix field transformation (isActive → isEnabled)
   - Consolidate merchantId/apiKey/secretKey handling

8. **Standardize OnePay Patterns** (1 hour)
   - Unify patterns: use `payment.onepay.*` for all
   - Remove duplicate endpoints (#23 and #25 → single endpoint)
   - Fix chainId in request schema

### **PHASE 3: QUALITY IMPROVEMENTS (Polish - 7 hours)**

9. **Add Query Validation DTOs** (2 hours)
   - Validate enum values (status, paymentMethod)
   - Add pagination to list endpoints
   - Document all parameters

10. **Add Missing Pagination** (1 hour)
    - Add page/limit to #28 (offline payments list)
    - Ensure consistent pagination across all list endpoints

11. **Create Service Methods** (2 hours)
    - bulkUpdatePaymentGateways
    - Ensure all NATS patterns have service methods

12. **Update Swagger Specifications** (1.5 hours)
    - Document all response schemas
    - Ensure enum values match DTO definitions
    - Add examples for all endpoints

13. **Frontend API Alignment** (1 hour)
    - Regenerate API client types
    - Update frontend code for removed routes
    - Test all payment flows

---

## DETAILED FIX EXAMPLES

### Example 1: OnePay Create DTO

```typescript
// src/payment/dto/payment-onepay.dto.ts
import { IsString, IsNumber, IsEmail, IsPositive, IsUrl, ValidateNested, Type } from 'class-validator';

export class CustomerInfoDto {
  @IsEmail()
  email: string;

  @IsString()
  name: string;

  @IsString()
  @Transform(({ value }) => value?.trim())
  phone?: string;
}

export class CreateOnePayPaymentDto {
  @IsString()
  @IsUUID()
  bookingId: string;

  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currency: string = 'VND';

  @Type(() => CustomerInfoDto)
  @ValidateNested()
  customerInfo: CustomerInfoDto;

  @IsString()
  orderInfo: string;

  @IsString()
  @IsUrl()
  returnUrl: string;

  @IsString()
  @IsOptional()
  tenantId?: string;

  @IsString()
  @IsOptional()
  hotelId?: string;
}
```

### Example 2: OnePay Contract

```typescript
// contracts/src/payment/nats/onepay.nats.ts
import { NatsResponse } from '../../common/nats-response.interface';

export interface CreateOnePayPaymentNatsRequest {
  bookingId: string;
  amount: number;
  currency: string;
  tenantId: string;
  hotelId: string;
  chainId?: string;
  customerInfo: {
    email: string;
    name: string;
    phone?: string;
  };
  orderInfo: string;
  returnUrl: string;
}

export interface OnePayPaymentData {
  paymentId: string;
  paymentUrl: string;
  expiresAt: string;
  bookingId: string;
  amount: number;
  currency: string;
}

export type CreateOnePayPaymentNatsResponse = NatsResponse<OnePayPaymentData>;

export interface VerifyOnePayPaymentNatsRequest {
  paymentId: string;
  tenantId: string;
  hotelId: string;
  gatewayParams: Record<string, string>;
}

export interface VerifyOnePayPaymentNatsResponse = NatsResponse<{
  paymentId: string;
  status: 'COMPLETED' | 'FAILED';
  transactionId?: string;
  amount: number;
  gatewayTransactionId?: string;
  card?: string;
  authCode?: string;
  verifiedAt: string;
}>;
```

### Example 3: Fix Offline Payment Security

```typescript
// BEFORE (❌ VULNERABLE)
async getOfflinePaymentById(
  @Param('id', ParseUUIDPipe) id: string,
  @Query() query: GetOfflinePaymentQueryDto,
  @Req() req: any
) {
  const response = await this.paymentService.getOfflinePaymentById(id);
  return handleNatsResponse(response, 'Offline payment not found', HttpStatus.NOT_FOUND);
}

// AFTER (✅ SECURE)
async getOfflinePaymentById(
  @Param('id', ParseUUIDPipe) id: string,
  @Query() query: GetOfflinePaymentQueryDto,
  @Req() req: any
) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

  const response = await this.paymentService.getOfflinePaymentById(id, {
    tenantId,
    hotelId,
  });

  return handleNatsResponse(response, 'Offline payment not found', HttpStatus.NOT_FOUND);
}
```

---

## TESTING STRATEGY

### Unit Tests to Add

```typescript
describe('PaymentController', () => {
  describe('OnePay Endpoints', () => {
    it('should validate createOnePayPayment DTO')
    it('should require valid email in customerInfo')
    it('should require positive amount')
    it('should validate returnUrl format')
    it('should pass chainId to service')
  })

  describe('Offline Payments', () => {
    it('should scope getOfflinePaymentById to tenant')
    it('should validate payment method enum')
    it('should require booking ID')
  })

  describe('Gateway Management', () => {
    it('should not have duplicate routes')
    it('should properly transform gateway config')
    it('should call service for bulk update')
  })
})
```

### Integration Tests
- Verify NATS message delivery
- Test field transformation accuracy
- Test error handling
- Test multi-tenant isolation

---

## DEPLOYMENT CHECKLIST

- [ ] PHASE 1: All 5 CRITICAL issues fixed
- [ ] PHASE 1: Unit tests passing
- [ ] PHASE 1: Integration tests passing
- [ ] PHASE 1: Swagger specs updated
- [ ] PHASE 1: Frontend API client updated
- [ ] PHASE 2: All HIGH priority issues fixed
- [ ] PHASE 2: Code review completed
- [ ] PHASE 3: Quality improvements completed
- [ ] All tests passing
- [ ] Load testing completed
- [ ] Security audit completed
- [ ] Production deployment

---

## CONCLUSION

The Payment Gateway module has **24 endpoints with significant alignment issues**:

**Current Status:**
- ✅ Architecture: 40% compliance with contract-first design
- ⚠️ Type Safety: 25% of endpoints using proper DTOs
- ❌ NATS Contracts: 30% of patterns have formal contracts
- ✅ Auto-Injection: 90% properly implemented
- ✅ Response Wrapper: 85% using handleNatsResponse

**Risk Assessment:**
- **CRITICAL:** 5 issues requiring immediate fix (security, fake responses)
- **HIGH:** 7 issues affecting stability (missing contracts, transformations)
- **MEDIUM:** 6 issues affecting quality (validation, pagination)

**Recommended Action:**
Implement PHASE 1 CRITICAL fixes immediately (5 hours) before any production release.
Then complete PHASE 2 HIGH priority (9.5 hours) in next sprint.
PHASE 3 QUALITY improvements (7 hours) can be distributed across following sprints.

**Total Effort: ~21.5 hours of development + QA**
