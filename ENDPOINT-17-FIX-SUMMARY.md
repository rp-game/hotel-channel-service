# ENDPOINT #17 Fix Summary: PUT /payment/gateways/bulk-update

**Status:** ✅ **COMPLETE (OPTION B - Proper Service Pattern)**
**Fixed:** 🔴 Critical issue - Fake/hardcoded response → ✅ Real database updates
**Implementation Date:** Today

---

## Issue Fixed

### Before (Broken ❌)
```typescript
async bulkUpdatePaymentGateways(@Body() bulkUpdateData: any, @Req() req: any) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkUpdateData);

  // ❌ Returns hardcoded response WITHOUT updating anything
  return {
    success: true,
    message: 'Bulk update request received',
    data: { updatedCount: bulkUpdateData.gatewayIds?.length || 0 },
  };
}
```

**Problem:** User thinks gateways are updated, but database is unchanged

### After (Fixed ✅)
```typescript
async bulkUpdatePaymentGateways(@Body() bulkUpdateData: any, @Req() req: any) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkUpdateData);
  const { gatewayIds, ...updates } = bulkUpdateData;

  // ✅ Validates input
  if (!gatewayIds || !Array.isArray(gatewayIds) || gatewayIds.length === 0) {
    return error response;
  }

  // ✅ Calls service which uses NATS
  const response = await this.paymentService.bulkUpdatePaymentGateways(
    tenantId,
    hotelId,
    gatewayIds,
    updates,
  );

  // ✅ Returns actual result with update counts and per-gateway errors
  return handleNatsResponse(response, ...);
}
```

**Result:** Gateways are actually updated, client receives accurate response

---

## Changes Made

### 1. Contract Layer ✅
**File:** `services/contracts/src/payment/nats/gateway-inheritance.nats.ts`

**Added 5 new types:**

```typescript
// Update fields interface
export interface BulkGatewayUpdateFields {
  isActive?: boolean;
  merchantId?: string;
  apiKey?: string;
  secretKey?: string;
  webhookUrl?: string;
  currency?: string;
  paymentMethods?: string[];
  configuration?: Record<string, any>;
}

// NATS request
export interface BulkUpdatePaymentGatewayNatsRequest {
  tenantId: string;
  hotelId?: string;
  gatewayIds: string[];
  updates: BulkGatewayUpdateFields;
}

// Per-gateway result
export interface BulkUpdateGatewayResult {
  gatewayId: string;
  success: boolean;
  error?: string;
  errorCode?: string;
}

// Response data
export interface BulkUpdateGatewayResponseData {
  updatedCount: number;
  skippedCount: number;
  errors: BulkUpdateGatewayResult[];
}

// Response type
export type BulkUpdatePaymentGatewayNatsResponse = NatsResponse<BulkUpdateGatewayResponseData>;
```

---

### 2. API Gateway Service ✅
**File:** `api-gateway/src/payment/payment.service.ts`

**Added imports:**
```typescript
import {
  BulkUpdatePaymentGatewayNatsRequest,
  BulkUpdatePaymentGatewayNatsResponse,
  BulkGatewayUpdateFields,
} from '@hotel/contracts/payment';
```

**Added method:**
```typescript
/**
 * Bulk update multiple payment gateways
 * Pattern: gateway.bulk-update
 */
async bulkUpdatePaymentGateways(
  tenantId: string,
  hotelId: string | undefined,
  gatewayIds: string[],
  updates: BulkGatewayUpdateFields,
): Promise<BulkUpdatePaymentGatewayNatsResponse> {
  try {
    const payload: BulkUpdatePaymentGatewayNatsRequest = {
      tenantId,
      hotelId,
      gatewayIds,
      updates,
    };

    const result = await firstValueFrom(
      this.paymentClient.send<BulkUpdatePaymentGatewayNatsResponse, BulkUpdatePaymentGatewayNatsRequest>(
        'gateway.bulk-update',
        payload,
      ),
    );
    return result;
  } catch (error) {
    this.logger.error(`Failed to bulk update payment gateways: ${(error as Error).message}`);
    throw error;
  }
}
```

---

### 3. API Gateway Controller ✅
**File:** `api-gateway/src/payment/payment.controller.ts` (Lines 397-456)

**Changes:**
- ❌ Removed: Hardcoded response
- ✅ Added: Input validation (gatewayIds required and non-empty)
- ✅ Added: Service method call
- ✅ Updated: Swagger schema to include actual response fields (updatedCount, skippedCount, errors)
- ✅ Added: Proper error handling via handleNatsResponse

**New code:**
```typescript
@Put('gateways/bulk-update')
@ApiOperation({ summary: 'Bulk update payment gateways' })
@ApiResponse({
  status: 200,
  description: 'Gateways updated successfully',
  schema: {
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      message: { type: 'string' },
      data: {
        type: 'object',
        properties: {
          updatedCount: { type: 'number' },
          skippedCount: { type: 'number' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                gatewayId: { type: 'string' },
                success: { type: 'boolean' },
                error: { type: 'string' },
                errorCode: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
})
@Resource(CasbinResource.PAYMENT)
@Action(CasbinAction.UPDATE)
async bulkUpdatePaymentGateways(
  @Body() bulkUpdateData: any,
  @Req() req: any,
) {
  const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkUpdateData);
  const { gatewayIds, ...updates } = bulkUpdateData;

  if (!gatewayIds || !Array.isArray(gatewayIds) || gatewayIds.length === 0) {
    return {
      success: false,
      message: 'gatewayIds array is required and must not be empty',
      data: { updatedCount: 0, skippedCount: 0, errors: [] },
    };
  }

  const response = await this.paymentService.bulkUpdatePaymentGateways(
    tenantId,
    hotelId,
    gatewayIds,
    updates,
  );

  return handleNatsResponse(response, 'Failed to bulk update payment gateways', HttpStatus.BAD_REQUEST);
}
```

---

### 4. Payment Service NATS Handler ✅
**File:** `payment-service/src/modules/gateways/gateway-nats.controller.ts`

**Added imports:**
```typescript
import {
  BulkUpdatePaymentGatewayNatsRequest,
  BulkUpdatePaymentGatewayNatsResponse,
  BulkUpdateGatewayResult,
} from '@hotel/contracts/payment/nats';
```

**Added NATS handler (Lines 655-741):**
```typescript
/**
 * Bulk update multiple payment gateways
 * Pattern: gateway.bulk-update
 * Updates multiple gateway configurations at once with error tracking
 */
@MessagePattern('gateway.bulk-update')
async bulkUpdateGateways(@Payload() payload: BulkUpdatePaymentGatewayNatsRequest): Promise<BulkUpdatePaymentGatewayNatsResponse> {
  this.logger.log(
    `NATS bulkUpdateGateways: Tenant ${payload.tenantId}, Hotel ${payload.hotelId}, Updating ${payload.gatewayIds.length} gateways`
  );
  try {
    if (!payload.tenantId) {
      return NatsResponseHelper.error('ID tenant là bắt buộc', 'Tenant ID is required');
    }

    if (!payload.gatewayIds || payload.gatewayIds.length === 0) {
      return NatsResponseHelper.error('Danh sách ID cổng không thể trống', 'Gateway IDs array cannot be empty');
    }

    // Process bulk update
    const results: BulkUpdateGatewayResult[] = [];
    let successCount = 0;

    for (const gatewayId of payload.gatewayIds) {
      try {
        // Verify gateway exists and belongs to tenant
        const existing = await this.settingsService.findOne(gatewayId, payload.tenantId);

        if (!existing) {
          results.push({
            gatewayId,
            success: false,
            error: 'Gateway not found or does not belong to this tenant',
            errorCode: 'GATEWAY_NOT_FOUND',
          });
          continue;
        }

        // Update the gateway
        const updated = await this.settingsService.update(
          gatewayId,
          payload.tenantId,
          payload.updates
        );

        successCount++;
        results.push({
          gatewayId,
          success: true,
        });

        this.logger.log(`Successfully updated gateway ${gatewayId}`);
      } catch (error) {
        this.logger.error(`Failed to update gateway ${gatewayId}: ${(error as Error).message}`);
        results.push({
          gatewayId,
          success: false,
          error: (error as Error).message,
          errorCode: 'UPDATE_FAILED',
        });
      }
    }

    // Filter error results
    const errorResults = results.filter(r => !r.success);

    return NatsResponseHelper.success({
      updatedCount: successCount,
      skippedCount: payload.gatewayIds.length - successCount,
      errors: errorResults,
    });
  } catch (error) {
    this.logger.error(`NATS Failed to bulk update gateways: ${(error as Error).message}`, (error as Error).stack);
    return NatsResponseHelper.error(
      `Không thể cập nhật hàng loạt cổng thanh toán: ${(error as Error).message}`,
      `Failed to bulk update gateways: ${(error as Error).message}`
    );
  }
}
```

---

## Key Features

### ✅ Actual Database Updates
- ✅ For each gateway ID, verifies it exists
- ✅ Confirms gateway belongs to requesting tenant
- ✅ Calls `settingsService.update()` to modify database
- ✅ Tracks success/failure per gateway

### ✅ Per-Gateway Error Tracking
- ✅ Each gateway gets individual result with success status
- ✅ Failed updates include error message and error code
- ✅ Example errors:
  - `GATEWAY_NOT_FOUND`: Gateway doesn't exist or belongs to different tenant
  - `UPDATE_FAILED`: Database update failed

### ✅ Proper Response Format
- ✅ `updatedCount`: Number of gateways successfully updated
- ✅ `skippedCount`: Number of gateways that failed/were skipped
- ✅ `errors`: Array of detailed error info for failed gateways

### ✅ Input Validation
- ✅ Controller validates `gatewayIds` is non-empty array
- ✅ Handler validates `tenantId` is provided
- ✅ Handler validates `gatewayIds` array is not empty

### ✅ Tenant Isolation
- ✅ Handler verifies each gateway belongs to requesting tenant
- ✅ Cannot update gateways from different tenant
- ✅ Uses `settingsService.findOne(gatewayId, tenantId)` to validate

---

## Response Examples

### Successful Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "updatedCount": 3,
    "skippedCount": 0,
    "errors": []
  }
}
```

### Partial Success Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "updatedCount": 2,
    "skippedCount": 1,
    "errors": [
      {
        "gatewayId": "gateway-2",
        "success": false,
        "error": "Gateway not found or does not belong to this tenant",
        "errorCode": "GATEWAY_NOT_FOUND"
      }
    ]
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Failed to bulk update gateways: Gateway IDs array cannot be empty",
  "data": null
}
```

---

## Testing Checklist

- [ ] **Valid Request:** User can bulk update 3 gateways → All 3 updated successfully
- [ ] **Cross-Tenant Attack:** User tries to update another tenant's gateway → 404 GATEWAY_NOT_FOUND error
- [ ] **Partial Failure:** User updates 3 gateways, 1 doesn't exist → Returns 2 updated, 1 error
- [ ] **Empty Array:** Request with `gatewayIds: []` → Returns validation error
- [ ] **Missing Field:** Request with missing `gatewayIds` → Returns validation error
- [ ] **Database Verification:** After successful update, verify database actually changed
- [ ] **Error Messages:** Verify error messages are helpful and include error codes

---

## Database Impact

- ✅ No schema changes required
- ✅ Uses existing `PaymentSetting` table
- ✅ Updates only specified fields
- ✅ Respects tenant isolation (WHERE tenantId = ...)
- ✅ Each update sets `updatedAt` timestamp

---

## NATS Communication

**Pattern:** `gateway.bulk-update`
**Request Type:** `BulkUpdatePaymentGatewayNatsRequest`
**Response Type:** `BulkUpdatePaymentGatewayNatsResponse`

**Flow:**
```
API Gateway Controller
  ↓
API Gateway Service.bulkUpdatePaymentGateways()
  ↓
NATS send('gateway.bulk-update', payload)
  ↓
Payment Service Handler @MessagePattern('gateway.bulk-update')
  ↓
SettingsService.findOne() + update() loop
  ↓
Database UPDATE statements
  ↓
Return NatsResponse with actual counts
  ↓
API Gateway receives response
  ↓
Return to client with real update results
```

---

## Files Modified

1. ✅ `services/contracts/src/payment/nats/gateway-inheritance.nats.ts`
   - Added 5 contract interfaces (~130 lines)

2. ✅ `api-gateway/src/payment/payment.service.ts`
   - Updated imports
   - Added `bulkUpdatePaymentGateways()` method (~20 lines)

3. ✅ `api-gateway/src/payment/payment.controller.ts`
   - Replaced hardcoded response with service call (~60 lines)
   - Added input validation
   - Updated Swagger schema

4. ✅ `payment-service/src/modules/gateways/gateway-nats.controller.ts`
   - Updated imports
   - Added `bulkUpdateGateways()` NATS handler (~85 lines)

**Total Changes:** 4 files, ~295 lines of code added

---

## Deployment Notes

1. **Build Contract First:**
   ```bash
   cd services/contracts
   npm run build
   npm publish
   ```

2. **Rebuild Services:**
   - `api-gateway` (uses new contract types)
   - `payment-service` (implements new NATS handler)

3. **No Database Migrations Needed**

4. **Backward Compatible:** No breaking changes to existing APIs

---

## Success Metrics

✅ **Before:** Hardcoded "success" response, zero database updates
✅ **After:** Real database updates, actual update counts, per-gateway error tracking

**Impact:** Users can now reliably bulk update payment gateways with confidence that changes are saved

---

**Status:** Ready for testing and deployment ✅
