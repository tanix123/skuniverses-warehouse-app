import axios from 'axios';
import {tokenStorage} from '../storage/tokenStorage';

const API_BASE_URL = 'https://www.skuniverses.com/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Sa-Token
client.interceptors.request.use(async config => {
  const token = await tokenStorage.getToken();
  if (token) {
    config.headers.token = token;
  }
  return config;
});

// Response interceptor: handle 401
client.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      await tokenStorage.removeToken();
    }
    return Promise.reject(error);
  },
);

export default client;
export {API_BASE_URL};
