export interface BoxLabelInfo {
  id: string;
  boxNumber: string;
  sku: string;
  productName: string;
  upc: string;
  quantity: number;
  casePack: number;
  boxDimension: string;
  caseWeightLbs: number;
  pickingLocation: string;
  area: string;
  status: string;
  createTime: string;
  mainImageUrl?: string;
  logs: BoxLabelLog[];
}

export interface BoxLabelLog {
  id: string;
  boxNumber: string;
  action: string;
  qtyChange: number;
  qtyBefore: number;
  qtyAfter: number;
  remark: string;
  createTime: string;
  operatorName: string;
}

export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
  ok?: boolean;
}

export interface TodayBoxStats {
  boxes: number;
  skus: number;
  units: number;
}

export interface BoxLabelSkuInfo {
  sku: string;
  productName: string;
  barcode: string;
  casePack: number | null;
  boxDim: string | null;
  caseWeightLbs: number | null;
  pickingLocation: string | null;
}

export interface PageResult<T> {
  records: T[];
  total: number;
  size?: number;
  current?: number;
  pages?: number;
}

export interface WarehouseLocation {
  id?: string | null;
  sku?: string | null;
  productName?: string | null;
  warehouse?: string | null;
  customer?: string | null;
  location?: string | null;
  area?: string | null;
  stockProperty?: string | null;
  totalStock?: number | null;
  availableInventory?: number | null;
  lockedInventory?: number | null;
  source?: 'location' | 'skuDetail' | 'picking';
}

export interface LocationInventorySummary {
  id?: string | null;
  sku: string;
  description?: string | null;
  mainImageUrl?: string | null;
  hdeTotalStock?: number | null;
  chinaInventory?: number | null;
  chinaInTransit?: number | null;
  status?: string | null;
}

export interface InventoryCasePack {
  casePack?: number | null;
  unitDimension?: string | null;
  boxDimension?: string | null;
  unitWeightOz?: string | null;
  caseWeightLbs?: string | null;
}

export interface InventoryHealth {
  percentage?: string | null;
  color?: string | null;
  bep?: number | null;
  quantity?: number | null;
  totalShipped?: number | null;
  ageDays?: number | null;
}

export interface FbaInventoryDetail {
  sellerSku?: string | null;
  asin?: string | null;
  afnFulfillableQuantity?: number | null;
  pendingTransshipmentQuantity?: number | null;
  afnReservedQuantity?: number | null;
  pendingCustomerOrderQuantity?: number | null;
  fcProcessingQuantity?: number | null;
}

export interface InventorySkuDetail {
  sku: string;
  brand?: string | null;
  upc?: string | null;
  description?: string | null;
  category?: string | null;
  productType?: string | null;
  mainImageUrl?: string | null;
  hdeTotalStock?: number | null;
  fbaStock?: number | null;
  reserves?: number | null;
  chinaInventory?: number | null;
  chinaInTransit?: number | null;
  fbaTotalStock?: number | null;
  fbaActualInTransitInventory?: number | null;
  fbtStock?: number | null;
  sales1Day?: number | null;
  sales7Day?: number | null;
  sales30Day?: number | null;
  fbaSales1Day?: number | null;
  fbaSales7Day?: number | null;
  fbaSales30Day?: number | null;
  skuHealth?: InventoryHealth | null;
  locations?: WarehouseLocation[] | null;
  casePack?: InventoryCasePack | null;
  fbaDetails?: FbaInventoryDetail[] | null;
}

export interface InventoryLookupResult {
  query: string;
  sku: string;
  boxInfo?: BoxLabelSkuInfo | null;
  summary?: LocationInventorySummary | null;
  locations: WarehouseLocation[];
  detail?: InventorySkuDetail | null;
}
