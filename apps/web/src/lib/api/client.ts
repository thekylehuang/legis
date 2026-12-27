export const API_URL = `${import.meta.env.VITE_WEB_API_URL ?? ''}/api`;
export const SERVER_URL = import.meta.env.VITE_WEB_API_URL ?? '';

/** Calls the API. For GET, `body` is sent as query parameters; otherwise as JSON. */
export async function fetchFromAPI<T>(
  endpoint: string,
  method = 'GET',
  body: Record<string, unknown> | null = null
): Promise<T> {
  const query = method === 'GET' && body ? `?${toQuery(body)}` : '';
  const response = await fetch(`${API_URL}/${endpoint}${query}`, {
    method,
    body: method !== 'GET' && body ? JSON.stringify(body) : null,
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch data, ${method} ${endpoint}`);
  }
  return response.json() as Promise<T>;
}

function toQuery(body: Record<string, unknown>): string {
  return new URLSearchParams(
    Object.entries(body).map(([key, value]) => [key, String(value)])
  ).toString();
}
