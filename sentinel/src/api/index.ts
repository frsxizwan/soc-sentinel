import type { SentinelApi } from './contract';
import { mockClient } from './mockClient';

/**
 * The one place that decides where data comes from.
 * To go live: implement `httpClient: SentinelApi` with fetch calls to FastAPI
 * and export it here instead (for example behind `import.meta.env.VITE_API_URL`).
 */
export const api: SentinelApi = mockClient;

export { ApiError } from './contract';
export type { SentinelApi } from './contract';
export { configureMock } from './mockClient';
