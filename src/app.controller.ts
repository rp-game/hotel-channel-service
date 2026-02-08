import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /**
   * @endpoint GET /
   * @summary Health check endpoint
   *
   * @swagger_request none
   * @swagger_response string (200)
   *
   * @function_input none
   * @function_output string
   *
   * @nats_pattern none
   * @nats_request none
   * @nats_response none
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Direct string return, no NATS communication
   */
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
