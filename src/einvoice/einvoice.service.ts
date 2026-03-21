import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { NatsResponse, NatsPaginatedResponse } from '@hotel/contracts/common';
import {
  EINVOICE_PATTERNS,
  CreateEInvoiceNatsRequest,
  CreateEInvoiceFromInvoiceNatsRequest,
  UpdateEInvoiceNatsRequest,
  IssueEInvoiceNatsRequest,
  DeleteEInvoiceNatsRequest,
  FindEInvoicesNatsRequest,
  FindEInvoiceNatsRequest,
  GetEInvoicePdfNatsRequest,
  GetEInvoiceHtmlNatsRequest,
  SaveProviderConfigNatsRequest,
  GetProviderConfigNatsRequest,
  GetProviderConfigStatusNatsRequest,
  DeleteProviderConfigNatsRequest,
  CreateEInvoiceNatsResponse,
  CreateEInvoiceFromInvoiceNatsResponse,
  UpdateEInvoiceNatsResponse,
  IssueEInvoiceNatsResponse,
  DeleteEInvoiceNatsResponse,
  FindEInvoicesNatsResponse,
  FindEInvoiceNatsResponse,
  GetEInvoicePdfNatsResponse,
  GetEInvoiceHtmlNatsResponse,
  SaveProviderConfigNatsResponse,
  GetProviderConfigNatsResponse,
  GetProviderConfigStatusNatsResponse,
  DeleteProviderConfigNatsResponse,
  CancelEInvoiceNatsRequest,
  CancelEInvoiceNatsResponse,
  AdjustEInvoiceNatsRequest,
  AdjustEInvoiceNatsResponse,
  ReplaceEInvoiceNatsRequest,
  ReplaceEInvoiceNatsResponse,
} from '@hotel/contracts/einvoice/nats';

@Injectable()
export class EInvoiceService {
  private readonly logger = new Logger(EInvoiceService.name);

  constructor(@Inject('PAYMENT_SERVICE') private readonly paymentClient: ClientProxy) {}

  async create(req: CreateEInvoiceNatsRequest): Promise<CreateEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<CreateEInvoiceNatsResponse>(EINVOICE_PATTERNS.CREATE, req),
    );
  }

  async createFromInvoice(req: CreateEInvoiceFromInvoiceNatsRequest): Promise<CreateEInvoiceFromInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<CreateEInvoiceFromInvoiceNatsResponse>(EINVOICE_PATTERNS.CREATE_FROM_INVOICE, req),
    );
  }

  async update(req: UpdateEInvoiceNatsRequest): Promise<UpdateEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<UpdateEInvoiceNatsResponse>(EINVOICE_PATTERNS.UPDATE, req),
    );
  }

  async issue(req: IssueEInvoiceNatsRequest): Promise<IssueEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<IssueEInvoiceNatsResponse>(EINVOICE_PATTERNS.ISSUE, req),
    );
  }

  async delete(req: DeleteEInvoiceNatsRequest): Promise<DeleteEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<DeleteEInvoiceNatsResponse>(EINVOICE_PATTERNS.DELETE, req),
    );
  }

  async findAll(req: FindEInvoicesNatsRequest): Promise<FindEInvoicesNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<FindEInvoicesNatsResponse>(EINVOICE_PATTERNS.FIND_ALL, req),
    );
  }

  async findOne(req: FindEInvoiceNatsRequest): Promise<FindEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<FindEInvoiceNatsResponse>(EINVOICE_PATTERNS.FIND_ONE, req),
    );
  }

  async getPdf(req: GetEInvoicePdfNatsRequest): Promise<GetEInvoicePdfNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<GetEInvoicePdfNatsResponse>(EINVOICE_PATTERNS.GET_PDF, req),
    );
  }

  async getHtml(req: GetEInvoiceHtmlNatsRequest): Promise<GetEInvoiceHtmlNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<GetEInvoiceHtmlNatsResponse>(EINVOICE_PATTERNS.GET_HTML, req),
    );
  }

  async saveProviderConfig(req: SaveProviderConfigNatsRequest): Promise<SaveProviderConfigNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<SaveProviderConfigNatsResponse>(EINVOICE_PATTERNS.PROVIDER_CONFIG_SAVE, req),
    );
  }

  async getProviderConfig(req: GetProviderConfigNatsRequest): Promise<GetProviderConfigNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<GetProviderConfigNatsResponse>(EINVOICE_PATTERNS.PROVIDER_CONFIG_GET, req),
    );
  }

  async getConfigStatus(req: GetProviderConfigStatusNatsRequest): Promise<GetProviderConfigStatusNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<GetProviderConfigStatusNatsResponse>(EINVOICE_PATTERNS.PROVIDER_CONFIG_STATUS, req),
    );
  }

  async deleteProviderConfig(req: DeleteProviderConfigNatsRequest): Promise<DeleteProviderConfigNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<DeleteProviderConfigNatsResponse>(EINVOICE_PATTERNS.PROVIDER_CONFIG_DELETE, req),
    );
  }

  async cancel(req: CancelEInvoiceNatsRequest): Promise<CancelEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<CancelEInvoiceNatsResponse>(EINVOICE_PATTERNS.CANCEL, req),
    );
  }

  async adjust(req: AdjustEInvoiceNatsRequest): Promise<AdjustEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<AdjustEInvoiceNatsResponse>(EINVOICE_PATTERNS.ADJUST, req),
    );
  }

  async replace(req: ReplaceEInvoiceNatsRequest): Promise<ReplaceEInvoiceNatsResponse> {
    return firstValueFrom(
      this.paymentClient.send<ReplaceEInvoiceNatsResponse>(EINVOICE_PATTERNS.REPLACE, req),
    );
  }
}
