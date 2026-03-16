import client from './client';
import {tokenStorage} from '../storage/tokenStorage';
import type {ApiResponse} from '../types';

interface LoginResult {
  token: string;
  name: string;
  account: string;
  avatar: string;
}

export const authApi = {
  async login(account: string, password: string): Promise<LoginResult> {
    const response = await client.post<ApiResponse<LoginResult>>(
      '/auth/b/mobile/doLogin',
      null,
      {params: {account, password}},
    );
    const result = response.data.data;
    await tokenStorage.setToken(result.token);
    return result;
  },

  async logout(): Promise<void> {
    await tokenStorage.removeToken();
  },

  async isLoggedIn(): Promise<boolean> {
    const token = await tokenStorage.getToken();
    return !!token;
  },
};
