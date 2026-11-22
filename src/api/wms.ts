import client from './client';
import type {ApiResponse} from '../types';

// WMS-NEW (self-built WMS) — backend: /warehouse/* (same login token as the rest of the app)

export interface WmsWarehouse {
  id: string;
  warehouseCode: string;
  warehouseName: string;
}

export interface WmsStep {
  key: string;
  title: string;
  hint: string;
  count: number;
  extra?: string | null;
}

export interface WmsSummary {
  outbound: WmsStep[];
  inbound: WmsStep[];
  care: WmsStep[];
  today: Record<string, number>;
  risk: Record<string, number>;
  attention: {kind: string; level: string; title: string; detail: string}[];
}

export interface WmsHit {
  type: string;
  title: string;
  detail: string;
}

export interface DockRow {
  inventoryId: string;
  skuId: string;
  sku: string;
  productName?: string;
  imageUrl?: string;
  qty: number;
  locationCode: string;
  lpnNo?: string | null;
  inboundNo?: string | null;
  suggest?: string | null;
  flags?: string[];
}

export interface BinOption {
  locationCode: string;
  qtyThere: number;
  pickFace: 'Y' | 'N';
  faceMax?: number | null;
}

export interface WaveRow {
  id: string;
  waveNo: string;
  orderType: string;
  status: string;
  orderCount: number;
  unitCount: number;
}

export interface PickStop {
  locationCode: string;
  sku: string;
  productName?: string;
  lpnNo?: string | null;
  qty: number;
  orders: string[];
}

export interface CountOrder {
  id: string;
  countNo: string;
  scopeText?: string;
  totalLines: number;
  postedLines: number;
  status: string;
}

export interface CountLine {
  id: string;
  locationCode: string;
  sku: string;
  productName?: string;
  lpnNo?: string | null;
  systemQty?: number | null;
  variance?: number | null;
  attempts?: number;
  status: string;
}

export interface RestockTask {
  id: string;
  taskNo: string;
  sku: string;
  productName?: string;
  imageUrl?: string;
  fromLocation?: string;
  fromLpn?: string | null;
  toLocation: string;
  qty: number;
  status: string;
}

/** The backend answers HTTP 200 with code ≠ 200 on business errors: turn those into exceptions with the message. */
async function call<T>(p: Promise<{data: ApiResponse<T>}>): Promise<T> {
  const res = await p;
  if (res.data && res.data.code !== undefined && res.data.code !== 200) {
    throw new Error(res.data.msg || 'Request failed');
  }
  return res.data.data;
}
const get = <T>(url: string, params?: object) => call<T>(client.get(`/warehouse/${url}`, {params}));
const post = <T>(url: string, params?: object, body?: object) =>
  call<T>(client.post(`/warehouse/${url}`, body ?? null, {params}));

/** Error text for an alert / banner. */
export const errorText = (e: any, fallback = 'Something went wrong') =>
  e?.response?.data?.msg || e?.message || fallback;

export const wmsApi = {
  warehouses: () => get<WmsWarehouse[]>('warehouse/list'),
  summary: (warehouseId: string) => get<WmsSummary>('home/summary', {warehouseId}),
  find: (warehouseId: string, code: string) => get<WmsHit[]>('home/scan', {warehouseId, code}),
  resolveSku: (code: string) => get<{id: string; sku: string; productName?: string}>('sku/resolve', {code}),

  // put away
  dockQueue: (warehouseId: string) => get<{rows: DockRow[]; totals: {rowsCount: number; units: number}}>('inbound/putaway/queue', {warehouseId}),
  putawayScan: (warehouseId: string, code: string) =>
    get<{row: DockRow; bins: BinOption[]; otherRows: number}>('inbound/putaway/scan', {warehouseId, code}),
  putawayBins: (warehouseId: string, skuId: string) => get<{bins: BinOption[]}>('inbound/putaway/bins', {warehouseId, skuId}),
  putaway: (body: {lpnNo?: string; inventoryId?: string; toLocationCode: string; qty?: number}) =>
    post<{qty: number; location: string; sellable: string}>('inbound/putaway', undefined, body),

  // pick (waves)
  waves: (warehouseId: string) => get<{records: WaveRow[]}>('wave/page', {warehouseId, current: 1, size: 50}),
  waveDetail: (id: string) => get<{wave: WaveRow; pickList: PickStop[]}>('wave/detail', {id}),
  confirmWavePick: (id: string) => post<{picked: number}>('wave/pick', {id}),

  // cycle count
  counts: (warehouseId: string) => get<{records: CountOrder[]}>('count/page', {warehouseId, status: 'OPEN', current: 1, size: 50}),
  countDetail: (id: string) => get<{order: CountOrder; lines: CountLine[]}>('count/detail', {id}),
  /** every line is counted twice (old rule): both counts go to the server, which refuses a mismatch */
  countLine: (lineId: string, qty: number, confirmQty: number, forcePost = false) =>
    post<{status: string; variance: number}>('count/line', undefined, {lineId, qty, confirmQty, forcePost}),

  // restock
  restockTasks: (warehouseId: string) => get<RestockTask[]>('replen/tasks', {warehouseId, status: 'OPEN'}),
  restockDone: (id: string, qty?: number) => post<{moved: number; status: string}>('replen/task/confirm', {id, qty}),
  restockNotFound: (id: string) => post<{moved: string; nextTasks: number}>('replen/task/notFound', {id}),
};
