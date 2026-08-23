export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  meta?: any;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export const apiClient = {
  get: async <T>(path: string, options?: { params?: Record<string, any> }): Promise<ApiResponse<T>> => {
    let url = `/api${path.startsWith('/') ? path : `/${path}`}`;
    if (options?.params) {
      const searchParams = new URLSearchParams();
      Object.entries(options.params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          searchParams.append(k, String(v));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error?.message || `HTTP Error ${res.status}`);
    }
    return json;
  },

  post: async <T>(path: string, body?: any): Promise<ApiResponse<T>> => {
    const url = `/api${path.startsWith('/') ? path : `/${path}`}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error?.message || `HTTP Error ${res.status}`);
    }
    return json;
  },
};
