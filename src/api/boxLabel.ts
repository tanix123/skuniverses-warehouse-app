import client from './client';
import type {ApiResponse, BoxLabelInfo, BoxLabelLog, TodayBoxStats} from '../types';

export const boxLabelApi = {
  async smartLoad(input: string, area?: string): Promise<BoxLabelInfo> {
    const response = await client.get<ApiResponse<BoxLabelInfo>>(
      '/hde/boxlabel/smartLoad',
      {params: {input, area: area || 'HDE'}},
    );
    return response.data.data;
  },

  async updateQuantity(
    boxNumber: string,
    quantity: number,
  ): Promise<BoxLabelInfo> {
    const response = await client.post<ApiResponse<BoxLabelInfo>>(
      '/hde/boxlabel/updateQuantity',
      null,
      {params: {boxNumber, quantity}},
    );
    return response.data.data;
  },

  async getLogs(boxNumber: string): Promise<BoxLabelLog[]> {
    const response = await client.get<ApiResponse<BoxLabelLog[]>>(
      '/hde/boxlabel/logs',
      {params: {boxNumber}},
    );
    return response.data.data;
  },

  async getProductImage(sku: string): Promise<string | null> {
    const response = await client.get<ApiResponse<string>>(
      '/hde/boxlabel/productImage',
      {params: {sku}},
    );
    return response.data.data;
  },

  async getTodayStats(): Promise<TodayBoxStats> {
    const response = await client.get<ApiResponse<TodayBoxStats>>(
      '/hde/boxlabel/todayStats',
    );
    return response.data.data;
  },
};
