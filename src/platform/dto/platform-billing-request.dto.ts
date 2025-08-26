import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, 
  IsUUID, 
  IsOptional, 
  IsEnum, 
  IsNumber, 
  IsDateString,
  IsEmail,
  IsArray,
  ValidateNested,
  Min
} from 'class-validator';
import { Type } from 'class-transformer';

export enum InvoiceType {
  SUBSCRIPTION = 'SUBSCRIPTION',
  OVERAGE = 'OVERAGE',
  ONE_TIME = 'ONE_TIME',
  CREDIT_NOTE = 'CREDIT_NOTE'
}

export enum InvoiceItemType {
  SUBSCRIPTION = 'SUBSCRIPTION',
  OVERAGE = 'OVERAGE',
  ONE_TIME_FEE = 'ONE_TIME_FEE',
  DISCOUNT = 'DISCOUNT',
  TAX = 'TAX',
  CREDIT = 'CREDIT'
}

export enum PaymentMethodType {
  CARD = 'CARD',
  BANK_ACCOUNT = 'BANK_ACCOUNT',
  PAYPAL = 'PAYPAL',
  APPLE_PAY = 'APPLE_PAY',
  GOOGLE_PAY = 'GOOGLE_PAY'
}

// Create invoice item DTO
export class CreateInvoiceItemDto {
  @ApiProperty({ description: 'Invoice item type', enum: InvoiceItemType })
  @IsEnum(InvoiceItemType)
  type: InvoiceItemType;

  @ApiProperty({ description: 'Item description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Quantity' })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ description: 'Tax rate' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxRate?: number;

  @ApiPropertyOptional({ description: 'Period start date' })
  @IsOptional()
  @IsDateString()
  periodStart?: string;

  @ApiPropertyOptional({ description: 'Period end date' })
  @IsOptional()
  @IsDateString()
  periodEnd?: string;

  @ApiPropertyOptional({ description: 'Usage metric' })
  @IsOptional()
  @IsString()
  usageMetric?: string;

  @ApiPropertyOptional({ description: 'Usage quantity' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  usageQuantity?: number;
}

// Create platform invoice DTO
export class CreatePlatformInvoiceDto {
  @ApiProperty({ description: 'Subscription ID' })
  @IsUUID()
  subscriptionId: string;

  @ApiProperty({ description: 'Invoice type', enum: InvoiceType })
  @IsEnum(InvoiceType)
  type: InvoiceType;

  @ApiProperty({ description: 'Period start date' })
  @IsDateString()
  periodStart: string;

  @ApiProperty({ description: 'Period end date' })
  @IsDateString()
  periodEnd: string;

  @ApiPropertyOptional({ description: 'Due date' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Tax rate' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxRate?: number;

  @ApiPropertyOptional({ description: 'Discount code' })
  @IsOptional()
  @IsString()
  discountCode?: string;

  @ApiPropertyOptional({ description: 'Invoice description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Invoice items', type: [CreateInvoiceItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];
}

// Create platform payment DTO
export class CreatePlatformPaymentDto {
  @ApiProperty({ description: 'Subscription ID' })
  @IsUUID()
  subscriptionId: string;

  @ApiProperty({ description: 'Payment method type', enum: PaymentMethodType })
  @IsEnum(PaymentMethodType)
  type: PaymentMethodType;

  @ApiPropertyOptional({ description: 'Stripe payment method ID' })
  @IsOptional()
  @IsString()
  stripePaymentMethodId?: string;

  @ApiPropertyOptional({ description: 'Set as default payment method' })
  @IsOptional()
  @IsString()
  isDefault?: boolean;

  @ApiPropertyOptional({ description: 'Billing name' })
  @IsOptional()
  @IsString()
  billingName?: string;

  @ApiPropertyOptional({ description: 'Billing email' })
  @IsOptional()
  @IsEmail()
  billingEmail?: string;

  @ApiPropertyOptional({ description: 'Billing phone' })
  @IsOptional()
  @IsString()
  billingPhone?: string;

  @ApiPropertyOptional({ description: 'Billing address' })
  @IsOptional()
  @IsString()
  billingAddress?: string;

  @ApiPropertyOptional({ description: 'Billing city' })
  @IsOptional()
  @IsString()
  billingCity?: string;

  @ApiPropertyOptional({ description: 'Billing state' })
  @IsOptional()
  @IsString()
  billingState?: string;

  @ApiPropertyOptional({ description: 'Billing postal code' })
  @IsOptional()
  @IsString()
  billingPostalCode?: string;

  @ApiPropertyOptional({ description: 'Billing country' })
  @IsOptional()
  @IsString()
  billingCountry?: string;
}