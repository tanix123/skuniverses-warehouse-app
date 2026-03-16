import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'hde_sa_token';
const CREDENTIALS_KEY = 'hde_credentials';

export const tokenStorage = {
  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
  },

  async setToken(token: string): Promise<void> {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  },

  async removeToken(): Promise<void> {
    await AsyncStorage.removeItem(TOKEN_KEY);
  },

  async saveCredentials(account: string, password: string): Promise<void> {
    await AsyncStorage.setItem(
      CREDENTIALS_KEY,
      JSON.stringify({account, password}),
    );
  },

  async getCredentials(): Promise<{
    account: string;
    password: string;
  } | null> {
    const data = await AsyncStorage.getItem(CREDENTIALS_KEY);
    return data ? JSON.parse(data) : null;
  },

  async removeCredentials(): Promise<void> {
    await AsyncStorage.removeItem(CREDENTIALS_KEY);
  },
};
