/**
 * Resolves the backend API base URL cleanly for:
 * - explicit VITE_API_URL build env (e.g. /api in Docker/Render)
 * - local Vite dev server (localhost:5173 -> localhost:8000)
 * - single-origin FastAPI release (127.0.0.1:8000 / Render -> /api)
 */
export function getApiBase(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location.port === '5173') {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }
  return '/api';
}
