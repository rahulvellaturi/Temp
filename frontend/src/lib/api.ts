import axios, { 
  AxiosInstance, 
  AxiosRequestConfig, 
  AxiosResponse, 
  AxiosError,
  InternalAxiosRequestConfig 
} from 'axios';
import { ENV, DEFAULTS } from './constants';

// Types for better API handling
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: any;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiRequestConfig extends AxiosRequestConfig {
  skipAuth?: boolean;
  retries?: number;
  retryDelay?: number;
}

// Enhanced error class for better error handling
export class ApiError extends Error {
  public status: number;
  public code: string;
  public details: any;

  constructor(message: string, status: number = 500, code: string = 'UNKNOWN_ERROR', details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Retry configuration
const retryConfig = {
  retries: DEFAULTS.RETRY_ATTEMPTS,
  retryDelay: (retryCount: number) => Math.min(1000 * Math.pow(2, retryCount), 10000),
  retryCondition: (error: AxiosError) => {
    // Reads only: repeating a failed POST could pay or file something twice
    return error.config?.method === 'get' && (!error.response || error.response.status >= 500);
  },
};

declare module 'axios' {
  export interface InternalAxiosRequestConfig {
    skipAuth?: boolean;
    metadata?: { startTime: number };
  }
}

// Create axios instance with base configuration
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: ENV.API_URL,
    timeout: DEFAULTS.TIMEOUT,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // Request interceptor for auth token and request logging
  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      // Add auth token if available and not skipped
      if (!config.skipAuth) {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }

      // Add request timestamp for performance monitoring
      config.metadata = { startTime: new Date().getTime() };

      // Log request in development
      if (ENV.NODE_ENV === 'development') {
        console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
          headers: config.headers,
          data: config.data,
        });
      }

      return config;
    },
    (error) => {
      console.error('❌ Request interceptor error:', error);
      return Promise.reject(error);
    }
  );

  // Response interceptor for error handling and logging
  client.interceptors.response.use(
    (response: AxiosResponse) => {
      // Calculate request duration
      const duration = new Date().getTime() - (response.config.metadata?.startTime ?? 0);

      // Log response in development
      if (ENV.NODE_ENV === 'development') {
        console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url} (${duration}ms)`, {
          status: response.status,
          data: response.data,
        });
      }

      return response;
    },
    async (error: AxiosError) => {
      const originalRequest = error.config as ApiRequestConfig;

      // Log error in development
      if (ENV.NODE_ENV === 'development') {
        console.error(`❌ API Error: ${originalRequest?.method?.toUpperCase()} ${originalRequest?.url}`, {
          status: error.response?.status,
          message: error.message,
          data: error.response?.data,
        });
      }

      // Handle token expiration
      // A 401 from sign-in itself is a wrong password, not an expired session
      if (error.response?.status === 401 && !originalRequest?.skipAuth && !/^\/auth\/(login|change-password)/.test(originalRequest?.url ?? '')) {
        localStorage.removeItem('token');
        localStorage.removeItem('persist:root'); // the saved user would otherwise still look signed in
        delete client.defaults.headers.common['Authorization'];
        window.location.href = '/login';
        return Promise.reject(new ApiError('Authentication required', 401, 'UNAUTHORIZED'));
      }

      // Retry logic for failed requests
      if (
        originalRequest &&
        retryConfig.retryCondition(error) &&
        (!originalRequest.retries || originalRequest.retries < retryConfig.retries)
      ) {
        originalRequest.retries = (originalRequest.retries || 0) + 1;
        const delay = originalRequest.retryDelay || retryConfig.retryDelay(originalRequest.retries);

        await new Promise(resolve => setTimeout(resolve, delay));
        return client(originalRequest);
      }

      // Transform error to ApiError
      const apiError = transformError(error);
      return Promise.reject(apiError);
    }
  );

  return client;
};

// Transform axios error to ApiError
const transformError = (error: AxiosError): ApiError => {
  if (error.response) {
    const { status, data } = error.response;
    const errorData = data as any;
    
    return new ApiError(
      errorData?.error || errorData?.message || 'Request failed',
      status,
      errorData?.code || `HTTP_${status}`,
      errorData?.details
    );
  }

  if (error.request) {
    return new ApiError(
      'Network error - please check your connection',
      0,
      'NETWORK_ERROR'
    );
  }

  return new ApiError(
    error.message || 'Unknown error occurred',
    500,
    'UNKNOWN_ERROR'
  );
};

// Create the main API client
export const api = createApiClient();

// Export default api instance for backward compatibility
export default api;