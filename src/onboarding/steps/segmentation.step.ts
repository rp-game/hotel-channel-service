import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, CustomerSegmentYaml } from '../onboarding.interfaces';

@Injectable()
export class SegmentationStep {
  private readonly logger = new Logger(SegmentationStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    segments: CustomerSegmentYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!segments?.length) return;

    for (const segment of segments) {
      try {
        await this.createSegment(segment, ctx);
      } catch (e) {
        ctx.errors.push({
          step: 'segmentation',
          message: `Failed to create segment "${segment.name}": ${e.message}`,
        });
      }
    }
  }

  private async createSegment(
    segment: CustomerSegmentYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    const payload = {
      ...this.mapper.mapCustomerSegment(segment, ctx.tenantId),
      userId: '00000000-0000-0000-0000-000000000000', // system import
    };

    this.logger.log(`Creating customer segment: ${segment.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('crm.segmentation.segments.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
    }

    ctx.created.push({
      step: 'segmentation',
      entityType: 'CustomerSegment',
      id: response.data.id,
      name: segment.name,
    });

    this.logger.log(`Customer segment created: ${segment.name} → ${response.data.id}`);
  }
}
