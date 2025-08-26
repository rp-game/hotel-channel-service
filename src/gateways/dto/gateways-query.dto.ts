import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsUUID, IsBoolean } from 'class-validator';

export class BaseGatewaysQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetPaymentGatewaysQueryDto extends BaseGatewaysQueryDto {
  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetHotelPaymentGatewaysQueryDto extends BaseGatewaysQueryDto {
  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetChainPaymentGatewaysQueryDto extends BaseGatewaysQueryDto {
  @ApiPropertyOptional({ description: 'Chain ID' })
  @IsOptional()
  @IsUUID()
  chainId?: string;

  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}