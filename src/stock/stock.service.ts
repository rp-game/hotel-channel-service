import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import type {
  FindItemsRequest,
  FindOneItemRequest,
  CreateItemRequest,
  UpdateItemRequest,
  DeleteItemRequest,
  FindSuppliersRequest,
  FindOneSupplierRequest,
  CreateSupplierRequest,
  UpdateSupplierRequest,
  DeleteSupplierRequest,
  CreateGoodsReceiptRequest,
  FindGoodsReceiptsRequest,
  FindOneGoodsReceiptRequest,
  CreateStockIssueRequest,
  IssueSupplyKitRequest,
  FindStockIssuesRequest,
  FindOneStockIssueRequest,
  BatchStockIssueRequest,
  CreateStockAdjustmentRequest,
  FindStockAdjustmentsRequest,
  FindOneStockAdjustmentRequest,
  FindSupplyKitsRequest,
  FindOneSupplyKitRequest,
  CreateSupplyKitRequest,
  UpdateSupplyKitRequest,
  DeleteSupplyKitRequest,
  GetLowStockAlertsRequest,
  GetExpiryAlertsRequest,
  InOutBalanceRequest,
  LowStockReportRequest,
  CostPerRoomNightRequest,
  DepartmentCostRequest,
  MovementDetailRequest,
  SupplierHistoryRequest,
  SubmitMinibarCheckRequest,
  GetMinibarStatusRequest,
  GetMinibarHistoryRequest,
  CreateWarehouseRequest,
  UpdateWarehouseRequest,
  FindWarehousesRequest,
  DeleteWarehouseRequest,
  GetItemWarehouseStockRequest,
  CreateStockTransferRequest,
  FindStockTransfersRequest,
  FindOneStockTransferRequest,
  CreateInterHotelTransferRequest,
  FindInterHotelTransfersRequest,
  FindOneInterHotelTransferRequest,
  ApproveInterHotelTransferRequest,
  ShipInterHotelTransferRequest,
  ReceiveInterHotelTransferRequest,
  RejectInterHotelTransferRequest,
  CreateRequisitionRequest,
  FindRequisitionsRequest,
  FindOneRequisitionRequest,
  SubmitRequisitionRequest,
  ApproveRequisitionRequest as ApproveRequisitionRequestDto,
  FulfillRequisitionRequest,
  RejectRequisitionRequest as RejectRequisitionRequestDto,
  ChainStockOverviewRequest,
  HotelOverviewRequest,
  MinibarRevenueRequest,
  VarianceReportRequest,
  ExpiryReportRequest,
  CreateStockTakeRequest,
  FindStockTakesRequest,
  FindOneStockTakeRequest,
  ApproveStockTakeRequest,
  CreateMinibarTemplateRequest,
  UpdateMinibarTemplateRequest,
  FindMinibarTemplatesRequest,
  FindOneMinibarTemplateRequest,
  DeleteMinibarTemplateRequest,
} from '@hotel/contracts/stock';

@Injectable()
export class StockService {
  constructor(
    @Inject('STOCK_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ─── Items ───

  async findItems(payload: FindItemsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.find', payload));
  }

  async findOneItem(payload: FindOneItemRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.findOne', payload));
  }

  async createItem(payload: CreateItemRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.create', payload));
  }

  async updateItem(payload: UpdateItemRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.update', payload));
  }

  async deleteItem(payload: DeleteItemRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.delete', payload));
  }

  // ─── Suppliers ───

  async findSuppliers(payload: FindSuppliersRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.find', payload));
  }

  async findOneSupplier(payload: FindOneSupplierRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.findOne', payload));
  }

  async createSupplier(payload: CreateSupplierRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.create', payload));
  }

  async updateSupplier(payload: UpdateSupplierRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.update', payload));
  }

  async deleteSupplier(payload: DeleteSupplierRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.delete', payload));
  }

  // ─── Goods Receipts ───

  async createGoodsReceipt(payload: CreateGoodsReceiptRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.receipt.create', payload));
  }

  async findGoodsReceipts(payload: FindGoodsReceiptsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.receipt.find', payload));
  }

  async findOneGoodsReceipt(payload: FindOneGoodsReceiptRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.receipt.findOne', payload));
  }

  // ─── Stock Issues ───

  async createStockIssue(payload: CreateStockIssueRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.create', payload));
  }

  async issueSupplyKit(payload: IssueSupplyKitRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.kit', payload));
  }

  async findStockIssues(payload: FindStockIssuesRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.find', payload));
  }

  async findOneStockIssue(payload: FindOneStockIssueRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.findOne', payload));
  }

  async createBatchIssue(payload: BatchStockIssueRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.createBatch', payload));
  }

  // ─── Stock Adjustments ───

  async createStockAdjustment(payload: CreateStockAdjustmentRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.adjustment.create', payload));
  }

  async findStockAdjustments(payload: FindStockAdjustmentsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.adjustment.find', payload));
  }

  async findOneStockAdjustment(payload: FindOneStockAdjustmentRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.adjustment.findOne', payload));
  }

  // ─── Supply Kits ───

  async findSupplyKits(payload: FindSupplyKitsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplyKit.find', payload));
  }

  async findOneSupplyKit(payload: FindOneSupplyKitRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplyKit.findOne', payload));
  }

  async createSupplyKit(payload: CreateSupplyKitRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplyKit.create', payload));
  }

  async updateSupplyKit(payload: UpdateSupplyKitRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplyKit.update', payload));
  }

  async deleteSupplyKit(payload: DeleteSupplyKitRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplyKit.delete', payload));
  }

  // ─── Alerts ───

  async getLowStockAlerts(payload: GetLowStockAlertsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.alert.lowStock', payload));
  }

  async getExpiryAlerts(payload: GetExpiryAlertsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.alert.expiry', payload));
  }

  // ─── Reports ───

  async getInOutBalanceReport(payload: InOutBalanceRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.inOutBalance', payload));
  }

  async getLowStockReport(payload: LowStockReportRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.lowStock', payload));
  }

  async getCostPerRoomNight(payload: CostPerRoomNightRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.costPerRoomNight', payload));
  }

  async getDepartmentCost(payload: DepartmentCostRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.departmentCost', payload));
  }

  async getMovementDetail(payload: MovementDetailRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.movementDetail', payload));
  }

  async getSupplierHistory(payload: SupplierHistoryRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.supplierHistory', payload));
  }

  async getMinibarRevenue(payload: MinibarRevenueRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.minibarRevenue', payload));
  }

  async getVarianceReport(payload: VarianceReportRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.variance', payload));
  }

  async getExpiryReport(payload: ExpiryReportRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.expiry', payload));
  }

  // ─── Minibar ───

  async submitMinibarCheck(payload: SubmitMinibarCheckRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibar.check', payload));
  }

  async getMinibarStatus(payload: GetMinibarStatusRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibar.status', payload));
  }

  async getMinibarHistory(payload: GetMinibarHistoryRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibar.history', payload));
  }

  // ─── Warehouses ───

  async findWarehouses(payload: FindWarehousesRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.find', payload));
  }

  async createWarehouse(payload: CreateWarehouseRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.create', payload));
  }

  async updateWarehouse(payload: UpdateWarehouseRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.update', payload));
  }

  async deleteWarehouse(payload: DeleteWarehouseRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.delete', payload));
  }

  async getWarehouseItems(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.items', payload));
  }

  async getItemWarehouseStock(payload: GetItemWarehouseStockRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.warehouse.stock', payload));
  }

  // ─── Stock Transfers ───

  async findStockTransfers(payload: FindStockTransfersRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.transfer.find', payload));
  }

  async findOneStockTransfer(payload: FindOneStockTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.transfer.findOne', payload));
  }

  async createStockTransfer(payload: CreateStockTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.transfer.create', payload));
  }

  // ─── Inter-Hotel Transfers ───

  async createInterHotelTransfer(payload: CreateInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.create', payload));
  }

  async findInterHotelTransfers(payload: FindInterHotelTransfersRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.find', payload));
  }

  async findOneInterHotelTransfer(payload: FindOneInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.findOne', payload));
  }

  async approveInterHotelTransfer(payload: ApproveInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.approve', payload));
  }

  async shipInterHotelTransfer(payload: ShipInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.ship', payload));
  }

  async receiveInterHotelTransfer(payload: ReceiveInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.receive', payload));
  }

  async rejectInterHotelTransfer(payload: RejectInterHotelTransferRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.interHotelTransfer.reject', payload));
  }

  // ─── Requisitions ───

  async createRequisition(payload: CreateRequisitionRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.create', payload));
  }

  async findRequisitions(payload: FindRequisitionsRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.find', payload));
  }

  async findOneRequisition(payload: FindOneRequisitionRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.findOne', payload));
  }

  async submitRequisition(payload: SubmitRequisitionRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.submit', payload));
  }

  async approveRequisition(payload: ApproveRequisitionRequestDto): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.approve', payload));
  }

  async fulfillRequisition(payload: FulfillRequisitionRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.fulfill', payload));
  }

  async rejectRequisition(payload: RejectRequisitionRequestDto): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.requisition.reject', payload));
  }

  // ─── Dashboard ───

  async getHotelOverview(payload: HotelOverviewRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.hotelOverview', payload));
  }

  async getChainStockOverview(payload: ChainStockOverviewRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.report.chainOverview', payload));
  }

  // ─── Stock Takes ───

  async createStockTake(payload: CreateStockTakeRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.take.create', payload));
  }

  async findStockTakes(payload: FindStockTakesRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.take.find', payload));
  }

  async findOneStockTake(payload: FindOneStockTakeRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.take.findOne', payload));
  }

  async approveStockTake(payload: ApproveStockTakeRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.take.approve', payload));
  }

  // ─── Minibar Templates ───

  async createMinibarTemplate(payload: CreateMinibarTemplateRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibarTemplate.create', payload));
  }

  async findMinibarTemplates(payload: FindMinibarTemplatesRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibarTemplate.find', payload));
  }

  async findOneMinibarTemplate(payload: FindOneMinibarTemplateRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibarTemplate.findOne', payload));
  }

  async updateMinibarTemplate(payload: UpdateMinibarTemplateRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibarTemplate.update', payload));
  }

  async deleteMinibarTemplate(payload: DeleteMinibarTemplateRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibarTemplate.delete', payload));
  }
}
