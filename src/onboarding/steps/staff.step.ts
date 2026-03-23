import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, StaffYaml } from '../onboarding.interfaces';

@Injectable()
export class StaffStep {
  private readonly logger = new Logger(StaffStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    staffList: StaffYaml[],
    ctx: OnboardingContext,
    defaultPassword?: string,
  ): Promise<void> {
    if (!staffList) return;

    for (const staff of staffList) {
      try {
        await this.createStaff(staff, ctx, defaultPassword);
      } catch (e) {
        ctx.errors.push({
          step: 'staff',
          message: `Failed to create staff "${staff.email}": ${e.message}`,
        });
      }
    }
  }

  private resolvePassword(staff: StaffYaml, defaultPassword?: string): { password: string; isRandom: boolean } {
    const raw = staff.password || defaultPassword || 'random';
    if (raw === 'random') {
      return { password: crypto.randomBytes(12).toString('base64url'), isRandom: true };
    }
    return { password: raw, isRandom: false };
  }

  private async createStaff(
    staff: StaffYaml,
    ctx: OnboardingContext,
    defaultPassword?: string,
  ): Promise<void> {
    const { password: tempPassword, isRandom } = this.resolvePassword(staff, defaultPassword);

    const payload = this.mapper.mapStaff(
      staff,
      ctx.tenantId,
      ctx.hotelId,
      tempPassword,
    );

    this.logger.log(`Creating staff: ${staff.email}`);

    const response = await firstValueFrom(
      this.natsClient.send('user.staff.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
    }

    const userId = response.data.data?.id || response.data.id;
    ctx.created.push({
      step: 'staff',
      entityType: 'Staff',
      id: userId,
      name: `${staff.first_name} ${staff.last_name}`,
      details: { email: staff.email, roles: staff.roles, position: staff.position, department: staff.department },
    });

    // Store generated password for response
    ctx.generatedPasswords.push({
      email: staff.email,
      tempPassword,
    });

    this.logger.log(`Staff created: ${staff.email}`);
  }
}
