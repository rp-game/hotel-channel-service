import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { timeout } from 'rxjs/operators';
import {
  AdminDbOperationDto,
  DbOperation,
  DbOperationResultDto,
  DbOperationResponseDto,
} from './dto/admin-db-operation.dto';

@Injectable()
export class PlatformAdminDbService {
  private readonly services = [
    'auth-service',
    'user-service',
    'inventory-service',
    'booking-service',
    'crm-service',
    'pricing-service',
    'payment-service',
    'financial-service',
    'housekeeping-service',
    'channel-service',
    'cms-service',
    'stock-service',
  ];

  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
  ) {}

  async executeDbOperation(
    dto: AdminDbOperationDto,
  ): Promise<DbOperationResponseDto> {
    const startTime = new Date();
    const targetServices = dto.targetService === 'all'
      ? this.services
      : [dto.targetService || 'auth-service'];

    const results: DbOperationResultDto[] = [];
    let completedServices = 0;

    for (const service of targetServices) {
      try {
        const result = await this.executeServiceOperation(service, dto);
        results.push(result);
        if (result.success) completedServices++;
      } catch (error) {
        results.push({
          service,
          operation: dto.operation,
          success: false,
          message: `Failed to execute ${dto.operation} on ${service}`,
          details: { error: error.message },
          timestamp: new Date().toISOString(),
        });
      }
    }

    const allSuccess = results.every((r) => r.success);
    const endTime = new Date();
    const duration = endTime.getTime() - startTime.getTime();

    return {
      success: allSuccess,
      operation: dto.operation,
      totalServices: targetServices.length,
      completedServices,
      results,
      summary: `${dto.operation.toUpperCase()}: ${completedServices}/${targetServices.length} services completed in ${duration}ms`,
      timestamp: new Date().toISOString(),
    };
  }

  private async executeServiceOperation(
    service: string,
    dto: AdminDbOperationDto,
  ): Promise<DbOperationResultDto> {
    const subject = this.buildNatsSubject(service, dto.operation);
    const payload = {
      operation: dto.operation,
      reset: dto.reset ?? false,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await firstValueFrom(
        this.natsClient
          .send(subject, payload)
          .pipe(timeout(30000)), // 30 second timeout
      );

      return {
        service,
        operation: dto.operation,
        success: response.success !== false,
        message: response.message || `${dto.operation} completed successfully`,
        details: response.details,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      throw error;
    }
  }

  private buildNatsSubject(service: string, operation: DbOperation): string {
    // NATS subject pattern: service.db.{operation}
    // Examples:
    //   auth-service.db.migrate
    //   auth-service.db.seed
    //   auth-service.db.migrate_and_seed
    return `${service}.db.${operation}`;
  }
}
