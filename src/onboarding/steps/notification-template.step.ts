import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, NotificationTemplateYaml } from '../onboarding.interfaces';

@Injectable()
export class NotificationTemplateStep {
  private readonly logger = new Logger(NotificationTemplateStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    templates: NotificationTemplateYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!templates?.length) return;

    for (const template of templates) {
      try {
        const payload = this.mapper.mapNotificationTemplate(
          template,
          ctx.tenantId,
        );

        this.logger.log(`Creating notification template: ${template.name}`);

        const response = await firstValueFrom(
          this.natsClient.send('notification.template.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'notification-template',
          entityType: 'NotificationTemplate',
          id: response.data.id,
          name: template.name,
          details: { channel: template.channel, provider: template.provider },
        });
      } catch (e) {
        ctx.errors.push({
          step: 'notification-template',
          message: `Failed to create notification template "${template.name}": ${e.message}`,
        });
      }
    }
  }
}
