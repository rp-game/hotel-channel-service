import {
  Controller,
  Post,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags, ApiQuery, ApiBody } from '@nestjs/swagger';
import { OnboardingService } from './onboarding.service';
import { OnboardingResult } from './onboarding.interfaces';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';

@ApiTags('Onboarding')
@Controller('onboarding')
@Resource('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post('import')
  @Action('import')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data', 'application/x-yaml', 'application/json')
  @ApiOperation({
    summary: 'Import hotel/chain from YAML template',
    description:
      'Accepts a YAML file (multipart upload or raw body) following the onboarding template format. ' +
      'Orchestrates creation across all microservices in one operation.',
  })
  @ApiQuery({ name: 'dryRun', required: false, type: Boolean, description: 'Validate only, do not create entities' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: 'YAML file upload' },
        yaml: { type: 'string', description: 'YAML content as string' },
      },
    },
  })
  async importOnboarding(
    @UploadedFile() file?: Express.Multer.File,
    @Body('yaml') yamlBody?: string,
    @Query('dryRun') dryRun?: string,
  ): Promise<OnboardingResult> {
    // Extract YAML content from file upload or body
    let yamlContent: string;

    if (file) {
      yamlContent = file.buffer.toString('utf-8');
    } else if (yamlBody) {
      yamlContent = yamlBody;
    } else {
      throw new BadRequestException(
        'Provide YAML content either as file upload (field: "file") or in body (field: "yaml")',
      );
    }

    const isDryRun = dryRun === 'true' || dryRun === '1';

    return this.onboardingService.importOnboarding(yamlContent, isDryRun);
  }
}
