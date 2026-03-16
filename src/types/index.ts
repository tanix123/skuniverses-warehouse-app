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
}
