import { getStoredToken, removeStoredToken } from './token';

export const AUTH_EXPIRED_EVENT = 'searchy:auth-expired';
export const BACKEND_DOWN_EVENT = 'searchy:backend-down';
export const BACKEND_UP_EVENT = 'searchy:backend-up';

export function notifyBackendDown() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BACKEND_DOWN_EVENT));
  }
}

export function notifyBackendUp() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BACKEND_UP_EVENT));
  }
}

export function notifyAuthExpired(message?: string) {
  removeStoredToken();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(AUTH_EXPIRED_EVENT, {
        detail: {
          message: message || 'Your session has expired or was revoked. Please sign in again.',
        },
      })
    );
  }
}

export class ApiError extends Error {
  status: number;
  data: any;
  response: {
    status: number;
    data: any;
  };

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.response = {
      status,
      data,
    };
  }
}

export interface FetchOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | null | undefined>;
  body?: any;
  headers?: Record<string, string>;
  onProgress?: (progressPercent: number) => void;
}

export interface FetchResponse<T = any> {
  data: T;
  status: number;
  headers: Headers;
}

export const buildUrl = (
  endpoint: string,
  params?: Record<string, string | number | boolean | null | undefined>
): string => {
  const rawBase =
    import.meta.env.VITE_API_BASE_URL ??
    import.meta.env.VITE_API_URL ??
    '/api';
  const baseURL = rawBase.replace(/\/$/, '');

  let fullPath = endpoint;

  if (baseURL.startsWith('http://') || baseURL.startsWith('https://')) {
    fullPath = `${baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  } else if (baseURL) {
    if (endpoint === '/health' || endpoint.startsWith('/health')) {
      fullPath = endpoint;
    } else if (endpoint.startsWith('/api')) {
      fullPath = endpoint;
    } else {
      fullPath = `${baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    }
  }

  if (!params) return fullPath;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }

  const queryStr = searchParams.toString();
  return queryStr ? `${fullPath}${fullPath.includes('?') ? '&' : '?'}${queryStr}` : fullPath;
};

/**
 * Upload helper using XMLHttpRequest to support upload progress monitoring
 */
const uploadWithProgress = <T>(
  url: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<FetchResponse<T>> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.withCredentials = true;

    const token = getStoredToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded * 100) / event.total);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      notifyBackendUp();
      let responseData: any = null;
      const contentType = xhr.getResponseHeader('content-type') || '';
      try {
        if (contentType.includes('application/json')) {
          responseData = JSON.parse(xhr.responseText);
        } else {
          responseData = xhr.responseText;
        }
      } catch {
        responseData = xhr.responseText;
      }

      if (xhr.status === 401) {
        removeStoredToken();
        const errorMsg =
          responseData?.message ||
          responseData?.error ||
          'Your session has expired or was revoked. Please sign in again.';
        notifyAuthExpired(errorMsg);
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        // Build mock Headers
        const rawHeaders = xhr.getAllResponseHeaders();
        const headers = new Headers();
        rawHeaders
          .trim()
          .split(/[\r\n]+/)
          .forEach((line) => {
            const parts = line.split(': ');
            const header = parts.shift();
            const value = parts.join(': ');
            if (header) headers.append(header, value);
          });

        resolve({
          data: responseData as T,
          status: xhr.status,
          headers,
        });
      } else {
        const errorMsg =
          responseData?.message ||
          responseData?.error ||
          xhr.statusText ||
          `Upload failed with status ${xhr.status}`;
        reject(new ApiError(errorMsg, xhr.status, responseData));
      }
    };

    xhr.onerror = () => {
      notifyBackendDown();
      reject(
        new ApiError(
          'Unable to reach backend server. Please check your connection or backend server status.',
          0
        )
      );
    };

    xhr.send(formData);
  });
};

/**
 * Universal Fetch Client Helper
 */
export async function apiFetch<T = any>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<FetchResponse<T>> {
  const { params, body, headers = {}, onProgress, ...restOptions } = options;
  const url = buildUrl(endpoint, params);

  // If progress callback is provided for FormData, use XHR
  if (onProgress && body instanceof FormData) {
    return uploadWithProgress<T>(url, body, onProgress);
  }

  const finalHeaders: Record<string, string> = { ...headers };

  // Attach auth token if available
  const token = getStoredToken();
  if (token && !finalHeaders['Authorization'] && !finalHeaders['authorization']) {
    finalHeaders['Authorization'] = `Bearer ${token}`;
  }

  // Handle body & Content-Type
  let finalBody: BodyInit | undefined = undefined;

  if (body !== undefined && body !== null) {
    if (
      body instanceof FormData ||
      body instanceof Blob ||
      body instanceof URLSearchParams ||
      typeof body === 'string'
    ) {
      finalBody = body;
    } else {
      if (!finalHeaders['Content-Type'] && !finalHeaders['content-type']) {
        finalHeaders['Content-Type'] = 'application/json';
      }
      finalBody = JSON.stringify(body);
    }
  }

  try {
    const res = await fetch(url, {
      ...restOptions,
      headers: finalHeaders,
      body: finalBody,
      credentials: 'include',
    });

    let data: any = null;
    const contentType = res.headers.get('content-type') || '';

    try {
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        data = await res.text();
      }
    } catch {
      data = null;
    }

    // Notify that backend responded
    notifyBackendUp();

    const errorMsg =
      data?.message ||
      data?.error ||
      res.statusText ||
      `Request failed with status ${res.status}`;

    // Auto-clear invalid token and broadcast logout on 401
    // (Ensure third-party integration endpoints like /api/integrations do NOT log out the user)
    if (res.status === 401) {
      const isIntegrationEndpoint = endpoint.includes('/api/integrations');
      const isLoginEndpoint =
        endpoint.includes('/api/users/login') ||
        endpoint.includes('/api/users/verify-otp') ||
        endpoint.includes('/api/users/2fa/verify') ||
        endpoint.includes('/api/users/google');

      const isSessionRevoked =
        !isIntegrationEndpoint &&
        (!isLoginEndpoint || (data?.message && /session|token/i.test(data.message)));

      if (isSessionRevoked) {
        removeStoredToken();
        notifyAuthExpired(errorMsg);
      }
    }

    if (!res.ok) {
      throw new ApiError(errorMsg, res.status, data);
    }

    return {
      data: data as T,
      status: res.status,
      headers: res.headers,
    };
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }

    if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
      notifyBackendDown();
      throw new ApiError(
        'Unable to reach backend server. Please check your connection or backend server status.',
        0
      );
    }

    const message = err instanceof Error ? err.message : 'An unexpected error occurred';
    throw new ApiError(message, 0);
  }
}

/**
 * Convenient HTTP method shortcuts matching Axios-like signature
 */
export const http = {
  get: <T = any>(endpoint: string, options?: FetchOptions) =>
    apiFetch<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: FetchOptions) =>
    apiFetch<T>(endpoint, { ...options, method: 'POST', body }),

  patch: <T = any>(endpoint: string, body?: any, options?: FetchOptions) =>
    apiFetch<T>(endpoint, { ...options, method: 'PATCH', body }),

  put: <T = any>(endpoint: string, body?: any, options?: FetchOptions) =>
    apiFetch<T>(endpoint, { ...options, method: 'PUT', body }),

  delete: <T = any>(endpoint: string, options?: FetchOptions) =>
    apiFetch<T>(endpoint, { ...options, method: 'DELETE' }),
};

/**
 * Global error message extraction helper
 */
export const extractErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.data?.message) return error.data.message;
    if (error.data?.error) return error.data.error;
    if (error.message) return error.message;
  }
  if (error && typeof error === 'object' && 'response' in error) {
    const res = (error as any).response;
    if (res?.data?.message) return res.data.message;
    if (res?.data?.error) return res.data.error;
  }
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred';
};
