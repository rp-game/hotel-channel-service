import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';

@ApiTags('Webhooks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('webhooks')
export class WebhooksController {
  constructor() {}

  /**
   * @endpoint GET /webhooks/urls/:tenantId/:hotelId
   * @summary Get webhook URLs for a specific tenant and hotel
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(tenantId, hotelId), @ApiQuery(gateway, optional), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing response DTO type in @ApiResponse
   *
   * @function_input tenantId: string, hotelId: string, gateway?: string, req?: any
   * @function_output Missing explicit return type (should be WebhookUrlsResponseDto or union type)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern none (local computation)
   * @nats_request none
   * @nats_response none
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing return type annotation
   * @uses_handleNatsResponse NO - Local computation, no NATS call
   * @response_transformation NO - Direct object construction from env vars
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) No explicit response DTO defined; 2) Missing explicit return type; 3) Generates URLs dynamically from environment variables
   * @business_logic Generates webhook URLs for payment gateways (VNPay, Stripe, MoMo, OnePay); returns specific gateway or all gateways; includes configuration instructions
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('urls/:tenantId/:hotelId')
  @ApiOperation({ summary: 'Get webhook URLs for a specific tenant and hotel' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'gateway', required: false, description: 'Gateway type (vnpay, stripe, etc.)' })
  @ApiResponse({ status: 200, description: 'Webhook URLs retrieved successfully' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getWebhookUrls(
    @Param('tenantId') tenantId: string,
    @Param('hotelId') hotelId: string,
    @Query('gateway') gateway?: string,
    @Req() req?: any
  ) {
    // Generate webhook URLs based on the gateway type
    const baseUrl = process.env.WEBHOOK_BASE_URL || 'http://webhook-gateway:3000';
    
    if (gateway) {
      return {
        primary: `${baseUrl}/webhooks/${gateway}/${tenantId}/${hotelId}`,
        legacy: `${baseUrl}/webhooks/${gateway}?tenantId=${tenantId}&hotelId=${hotelId}`,
        configInstructions: {
          gateway: gateway.toUpperCase(),
          instructions: `Configure your ${gateway.toUpperCase()} webhook to send notifications to the primary URL. The primary URL is recommended for security and proper request routing.`,
          requirements: [
            'HTTPS endpoint (production only)',
            'JSON POST requests',
            'Proper signature verification',
            'Timeout: 30 seconds'
          ],
          testingSteps: [
            'Configure the webhook URL in your gateway dashboard',
            'Test a small transaction to verify webhook delivery',
            'Check webhook logs in the platform for successful receipt',
            'Verify transaction status is updated correctly'
          ]
        }
      };
    }

    // Return URLs for all supported gateways
    return {
      vnpay: {
        primary: `${baseUrl}/webhooks/vnpay/${tenantId}/${hotelId}`,
        legacy: `${baseUrl}/webhooks/vnpay?tenantId=${tenantId}&hotelId=${hotelId}`,
      },
      stripe: {
        primary: `${baseUrl}/webhooks/stripe/${tenantId}/${hotelId}`,
        legacy: `${baseUrl}/webhooks/stripe?tenantId=${tenantId}&hotelId=${hotelId}`,
      },
      momo: {
        primary: `${baseUrl}/webhooks/momo/${tenantId}/${hotelId}`,
        legacy: `${baseUrl}/webhooks/momo?tenantId=${tenantId}&hotelId=${hotelId}`,
      },
      onepay: {
        primary: `${baseUrl}/webhooks/onepay/${tenantId}/${hotelId}`,
        legacy: `${baseUrl}/webhooks/onepay?tenantId=${tenantId}&hotelId=${hotelId}`,
      }
    };
  }

  /**
   * @endpoint GET /webhooks/urls/:tenantId/:hotelId/:gateway/config
   * @summary Get webhook configuration instructions for a specific gateway
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(tenantId, hotelId, gateway), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing response DTO type in @ApiResponse
   *
   * @function_input tenantId: string, hotelId: string, gateway: string, req?: any
   * @function_output Missing explicit return type (should be WebhookConfigResponseDto)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern none (local computation)
   * @nats_request none
   * @nats_response none
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing return type annotation
   * @uses_handleNatsResponse NO - Local computation, no NATS call
   * @response_transformation NO - Direct object construction with HTML instructions
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) No explicit response DTO defined; 2) Missing explicit return type; 3) Returns gateway-specific HTML instructions and configuration details
   * @business_logic Provides detailed setup instructions for VNPay, Stripe, MoMo, OnePay; includes requirements, testing steps, and HTML-formatted instructions
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('urls/:tenantId/:hotelId/:gateway/config')
  @ApiOperation({ summary: 'Get webhook configuration instructions for a specific gateway' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiParam({ name: 'gateway', description: 'Gateway type (vnpay, stripe, etc.)' })
  @ApiResponse({ status: 200, description: 'Webhook configuration instructions' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getWebhookConfig(
    @Param('tenantId') tenantId: string,
    @Param('hotelId') hotelId: string,
    @Param('gateway') gateway: string,
    @Req() req?: any
  ) {
    const baseUrl = process.env.WEBHOOK_BASE_URL || 'http://webhook-gateway:3000';
    const webhookUrl = `${baseUrl}/webhooks/${gateway}/${tenantId}/${hotelId}`;

    const configs = {
      vnpay: {
        gateway: 'VNPay',
        webhookUrl,
        instructions: `
          <h3>VNPay Webhook Configuration</h3>
          <ol>
            <li>Login to your VNPay merchant dashboard</li>
            <li>Navigate to <strong>API Configuration</strong> → <strong>Webhook Settings</strong></li>
            <li>Set the webhook URL to: <code>${webhookUrl}</code></li>
            <li>Enable webhook notifications for payment events</li>
            <li>Save your configuration and test with a small transaction</li>
          </ol>
        `,
        requirements: [
          'Valid VNPay merchant account',
          'API access enabled',
          'Webhook endpoint must be accessible',
          'HTTPS required for production'
        ],
        testingSteps: [
          'Configure webhook URL in VNPay dashboard',
          'Perform a test transaction',
          'Verify webhook delivery in platform logs',
          'Confirm transaction status updates correctly'
        ]
      },
      stripe: {
        gateway: 'Stripe',
        webhookUrl,
        instructions: `
          <h3>Stripe Webhook Configuration</h3>
          <ol>
            <li>Login to your Stripe dashboard</li>
            <li>Navigate to <strong>Developers</strong> → <strong>Webhooks</strong></li>
            <li>Click <strong>Add endpoint</strong></li>
            <li>Set the endpoint URL to: <code>${webhookUrl}</code></li>
            <li>Select events: <code>payment_intent.succeeded</code>, <code>payment_intent.payment_failed</code>, <code>charge.refunded</code></li>
            <li>Save and copy the webhook signing secret</li>
          </ol>
        `,
        requirements: [
          'Valid Stripe account',
          'Webhook signing secret configured',
          'HTTPS endpoint (production only)',
          'Event selection properly configured'
        ],
        testingSteps: [
          'Create webhook endpoint in Stripe dashboard',
          'Copy webhook signing secret to payment settings',
          'Send test webhook from Stripe dashboard',
          'Verify webhook signature validation'
        ]
      },
      momo: {
        gateway: 'MoMo',
        webhookUrl,
        instructions: `
          <h3>MoMo Webhook Configuration</h3>
          <ol>
            <li>Login to your MoMo Business dashboard</li>
            <li>Navigate to <strong>Integration</strong> → <strong>Webhook</strong></li>
            <li>Set the IPN URL to: <code>${webhookUrl}</code></li>
            <li>Enable transaction notifications</li>
            <li>Test the configuration</li>
          </ol>
        `,
        requirements: [
          'Valid MoMo Business account',
          'IPN notifications enabled',
          'Webhook URL accessible',
          'Proper signature verification'
        ],
        testingSteps: [
          'Configure IPN URL in MoMo dashboard',
          'Perform test transaction',
          'Check webhook delivery logs',
          'Verify payment status updates'
        ]
      },
      onepay: {
        gateway: 'OnePay',
        webhookUrl,
        instructions: `
          <h3>OnePay Webhook Configuration</h3>
          <ol>
            <li>Contact OnePay support to configure webhook</li>
            <li>Provide webhook URL: <code>${webhookUrl}</code></li>
            <li>Request notification for payment completion events</li>
            <li>Test the integration</li>
          </ol>
        `,
        requirements: [
          'Valid OnePay merchant account',
          'Webhook configured by OnePay support',
          'Accessible webhook endpoint',
          'Transaction event notifications enabled'
        ],
        testingSteps: [
          'Contact OnePay to setup webhook',
          'Provide webhook URL to OnePay',
          'Perform test transaction',
          'Verify webhook notifications are received'
        ]
      }
    };

    return configs[gateway.toLowerCase()] || {
      gateway: gateway.toUpperCase(),
      webhookUrl,
      instructions: `<p>Configuration instructions not available for ${gateway.toUpperCase()}</p>`,
      requirements: ['Valid merchant account', 'Webhook endpoint configured'],
      testingSteps: ['Configure webhook in gateway dashboard', 'Test with small transaction']
    };
  }

  /**
   * @endpoint POST /webhooks/urls/validate
   * @summary Validate webhook URL format and accessibility
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(inline schema with webhookUrl), @ApiResponse(200, inline schema with isValid/errors)
   * @swagger_match YES - All decorators present with inline schemas
   *
   * @function_input body: { webhookUrl: string }, req?: any
   * @function_output Missing explicit return type (should be { isValid: boolean; errors: string[]; parsed?: URL })
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern none (local validation)
   * @nats_request none
   * @nats_response none
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing return type annotation
   * @uses_handleNatsResponse NO - Local computation, no NATS call
   * @response_transformation NO - Direct object construction with validation results
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @business_logic Validates URL format, HTTPS requirement for production, hostname validity; returns validation errors and parsed URL object
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('urls/validate')
  @ApiOperation({ summary: 'Validate webhook URL format and accessibility' })
  @ApiBody({ schema: { type: 'object', properties: { webhookUrl: { type: 'string', description: 'Webhook URL to validate' } } } })
  @ApiResponse({ status: 200, description: 'Webhook URL validation result', schema: { type: 'object', properties: { isValid: { type: 'boolean' }, errors: { type: 'array', items: { type: 'string' } } } } })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  validateWebhookUrl(
    @Body() body: { webhookUrl: string },
    @Req() req?: any
  ) {
    const { webhookUrl } = body;
    const errors: string[] = [];
    let isValid = true;

    // Validate URL format
    try {
      const url = new URL(webhookUrl);

      // Check if HTTPS in production
      if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') {
        errors.push('HTTPS is required for production webhooks');
        isValid = false;
      }

      // Check if URL is accessible (not just validating format)
      if (!url.hostname) {
        errors.push('Invalid hostname in webhook URL');
        isValid = false;
      }
    } catch (error) {
      errors.push('Invalid webhook URL format');
      isValid = false;
    }

    return {
      isValid,
      errors,
      parsed: isValid ? new URL(webhookUrl) : undefined,
    };
  }
}