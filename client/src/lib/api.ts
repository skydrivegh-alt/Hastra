/**
 * API utility functions
 * Handles API URL construction and common request patterns
 */

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Get the full API URL for a given endpoint
 * Uses relative URLs when VITE_API_URL is not set (Vite proxy handles it)
 */
export function getApiUrl(endpoint: string): string {
  // Remove leading slash if present
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // If VITE_API_URL is set, use it; otherwise use relative URL (Vite proxy will handle it)
  if (API_BASE_URL) {
    return `${API_BASE_URL}/${cleanEndpoint}`;
  }
  
  return `/${cleanEndpoint}`;
}

/**
 * Make an authenticated API request
 */
export async function apiRequest(endpoint: string, options: RequestInit = {}, token?: string): Promise<Response> {
  const url = getApiUrl(endpoint);
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return fetch(url, {
    ...options,
    headers,
  });
}