import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, 
  IsUUID, 
  IsOptional, 
  IsEnum, 
  IsBoolean, 
  IsNumber, 
  IsDateString,
  Min
} from 'class-validator';

export enum SubscriptionPlan {
  BASIC = 'BASIC',
  PREMIUM = 'PREMIUM',
  ENTERPRISE = 'ENTERPRISE'
}

export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  CANCELED = 'CANCELED',
  UNPAID = 'UNPAID',
  INCOMPLETE = 'INCOMPLETE',
  INCOMPLETE_EXPIRED = 'INCOMPLETE_EXPIRED',
  TRIALING = 'TRIALING',
  PAUSED = 'PAUSED'
}

export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL'
}

// Create subscription DTO
export class CreatePlatformSubscriptionDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Subscription plan', enum: SubscriptionPlan })
  @IsEnum(SubscriptionPlan)
  plan: SubscriptionPlan;

  @ApiProperty({ description: 'Billing cycle', enum: BillingCycle })
  @IsEnum(BillingCycle)
  billingCycle: BillingCycle;

  @ApiPropertyOptional({ description: 'Stripe customer ID' })
  @IsOptional()
  @IsString()
  stripeCustomerId?: string;

  @ApiPropertyOptional({ description: 'Stripe price ID' })
  @IsOptional()
  @IsString()
  stripePriceId?: string;

  @ApiPropertyOptional({ description: 'Trial end date' })
  @IsOptional()
  @IsDateString()
  trialEndsAt?: string;

  @ApiPropertyOptional({ description: 'Plan template ID' })
  @IsOptional()
  @IsUUID()
  planTemplateId?: string;

  @ApiPropertyOptional({ description: 'Current period start' })
  @IsOptional()
  @IsDateString()
  currentPeriodStart?: string;
}

// Update subscription DTO
export class UpdatePlatformSubscriptionDto {
  @ApiPropertyOptional({ description: 'Subscription plan', enum: SubscriptionPlan })
  @IsOptional()
  @IsEnum(SubscriptionPlan)
  plan?: SubscriptionPlan;

  @ApiPropertyOptional({ description: 'Subscription status', enum: SubscriptionStatus })
  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;

  @ApiPropertyOptional({ description: 'Billing cycle', enum: BillingCycle })
  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @ApiPropertyOptional({ description: 'Hotel limit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hotelLimit?: number;

  @ApiPropertyOptional({ description: 'Room limit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  roomLimit?: number;

  @ApiPropertyOptional({ description: 'User limit' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  userLimit?: number;

  @ApiPropertyOptional({ description: 'Advanced reporting feature' })
  @IsOptional()
  @IsBoolean()
  advancedReporting?: boolean;

  @ApiPropertyOptional({ description: 'API access feature' })
  @IsOptional()
  @IsBoolean()
  apiAccess?: boolean;

  @ApiPropertyOptional({ description: 'White label feature' })
  @IsOptional()
  @IsBoolean()
  whiteLabel?: boolean;

  @ApiPropertyOptional({ description: 'Cancel at period end' })
  @IsOptional()
  @IsBoolean()
  cancelAtPeriodEnd?: boolean;
}

// Change subscription plan DTO
export class ChangeSubscriptionPlanDto {
  @ApiProperty({ description: 'New subscription plan', enum: SubscriptionPlan })
  @IsEnum(SubscriptionPlan)
  newPlan: SubscriptionPlan;

  @ApiPropertyOptional({ description: 'New billing cycle', enum: BillingCycle })
  @IsOptional()
  @IsEnum(BillingCycle)
  newBillingCycle?: BillingCycle;

  @ApiPropertyOptional({ description: 'Apply change immediately' })
  @IsOptional()
  @IsBoolean()
  immediate?: boolean;
}

// Create plan template DTO
export class CreatePlanTemplateDto {
  @ApiProperty({ description: 'Plan type identifier' })
  @IsString()
  planType: string;

  @ApiProperty({ description: 'Plan name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Plan description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Monthly price' })
  @IsNumber()
  @Min(0)
  monthlyPrice: number;

  @ApiProperty({ description: 'Annual price' })
  @IsNumber()
  @Min(0)
  annualPrice: number;

  @ApiPropertyOptional({ description: 'Hotel limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  hotelLimit?: number;

  @ApiPropertyOptional({ description: 'Room limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  roomLimit?: number;

  @ApiPropertyOptional({ description: 'User limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  userLimit?: number;

  @ApiPropertyOptional({ description: 'Advanced reporting feature' })
  @IsOptional()
  @IsBoolean()
  advancedReporting?: boolean;

  @ApiPropertyOptional({ description: 'API access feature' })
  @IsOptional()
  @IsBoolean()
  apiAccess?: boolean;

  @ApiPropertyOptional({ description: 'White label feature' })
  @IsOptional()
  @IsBoolean()
  whiteLabel?: boolean;

  @ApiPropertyOptional({ description: 'Features JSON string' })
  @IsOptional()
  @IsString()
  features?: string;

  @ApiPropertyOptional({ description: 'Display order' })
  @IsOptional()
  @IsNumber()
  displayOrder?: number;

  @ApiPropertyOptional({ description: 'Popular plan flag' })
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;
}

// Update plan template DTO
export class UpdatePlanTemplateDto {
  @ApiPropertyOptional({ description: 'Plan name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Plan description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Monthly price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyPrice?: number;

  @ApiPropertyOptional({ description: 'Annual price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  annualPrice?: number;

  @ApiPropertyOptional({ description: 'Hotel limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  hotelLimit?: number;

  @ApiPropertyOptional({ description: 'Room limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  roomLimit?: number;

  @ApiPropertyOptional({ description: 'User limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  userLimit?: number;

  @ApiPropertyOptional({ description: 'Advanced reporting feature' })
  @IsOptional()
  @IsBoolean()
  advancedReporting?: boolean;

  @ApiPropertyOptional({ description: 'API access feature' })
  @IsOptional()
  @IsBoolean()
  apiAccess?: boolean;

  @ApiPropertyOptional({ description: 'White label feature' })
  @IsOptional()
  @IsBoolean()
  whiteLabel?: boolean;

  @ApiPropertyOptional({ description: 'Features JSON string' })
  @IsOptional()
  @IsString()
  features?: string;

  @ApiPropertyOptional({ description: 'Display order' })
  @IsOptional()
  @IsNumber()
  displayOrder?: number;

  @ApiPropertyOptional({ description: 'Popular plan flag' })
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;

  @ApiPropertyOptional({ description: 'Plan status' })
  @IsOptional()
  @IsString()
  status?: string;
}