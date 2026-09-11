import client from './client';
import type {
  ApiResponse,
  BoxLabelSkuInfo,
  InventoryLookupResult,
  InventorySkuDetail,
  LocationInventorySummary,
  PageResult,
  WarehouseLocation,
} from '../types';

const normalizeLocations = (
  locations?: WarehouseLocation[] | null,
  source: WarehouseLocation['source'] = 'location',
) =>
  (locations || [])
    .filter(item => item.location || item.totalStock || item.availableInventory)
    .map(item => ({...item, source}));

export const inventoryApi = {
  async getBoxSkuInfo(input: string, area = 'HDE'): Promise<BoxLabelSkuInfo> {
    const response = await client.get<ApiResponse<BoxLabelSkuInfo>>(
      '/hde/inventory/localinventory/boxLabelSkuInfo',
      {params: {sku: input, area}},
    );
    return response.data.data;
  },

  async getSkuDetail(sku: string): Promise<InventorySkuDetail> {
    const response = await client.get<ApiResponse<InventorySkuDetail>>(
      '/hde/inventory/localinventory/skuDetail',
      {params: {sku}},
    );
    return response.data.data;
  },

  async getLocationInventory(
    sku: string,
    size = 50,
  ): Promise<PageResult<WarehouseLocation>> {
    const response = await client.get<ApiResponse<PageResult<WarehouseLocation>>>(
      '/hde/inventory/location/page',
      {params: {sku, current: 1, size}},
    );
    return response.data.data;
  },

  async getInventorySummary(
    sku: string,
  ): Promise<PageResult<LocationInventorySummary>> {
    const response = await client.get<
      ApiResponse<PageResult<LocationInventorySummary>>
    >('/hde/inventory/localinventory/locationInventoryPage', {
      params: {sku, current: 1, size: 1},
    });
    return response.data.data;
  },

  async lookup(input: string, area = 'HDE'): Promise<InventoryLookupResult> {
    let boxInfo: BoxLabelSkuInfo | null = null;
    let sku = input;

    try {
      boxInfo = await inventoryApi.getBoxSkuInfo(input, area);
      sku = boxInfo.sku || input;
    } catch {
      boxInfo = null;
    }

    let detail: InventorySkuDetail | null = null;
    let summary: LocationInventorySummary | null = null;
    let locations: WarehouseLocation[] = [];

    const [detailResult, locationResult, summaryResult] = await Promise.allSettled([
      inventoryApi.getSkuDetail(sku),
      inventoryApi.getLocationInventory(sku),
      inventoryApi.getInventorySummary(sku),
    ]);

    if (detailResult.status === 'fulfilled') {
      detail = detailResult.value;
      sku = detail.sku || sku;
      locations = normalizeLocations(detail.locations, 'skuDetail');
    }

    if (summaryResult.status === 'fulfilled') {
      summary = summaryResult.value.records?.[0] || null;
      sku = summary?.sku || sku;
    }

    if (locationResult.status === 'fulfilled') {
      const pageLocations = normalizeLocations(locationResult.value.records, 'location');
      if (pageLocations.length > 0) {
        locations = pageLocations;
      }
    }

    if (locations.length === 0 && boxInfo?.pickingLocation) {
      locations = [
        {
          sku,
          productName: boxInfo.productName,
          warehouse: area,
          area,
          location: boxInfo.pickingLocation,
          totalStock: detail?.hdeTotalStock ?? summary?.hdeTotalStock ?? null,
          availableInventory:
            detail?.hdeTotalStock ?? summary?.hdeTotalStock ?? null,
          lockedInventory: null,
          source: 'picking',
        },
      ];
    }

    if (!boxInfo && !detail && !summary && locations.length === 0) {
      throw new Error('Inventory not found');
    }

    return {
      query: input,
      sku,
      boxInfo,
      summary,
      locations,
      detail,
    };
  },
};
