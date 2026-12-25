export type DataMode = 'demo' | 'api';

export interface AppEnvConfig {
  dataMode: DataMode;
  apiBaseUrl: string;
}

function parseDataMode(raw: unknown): DataMode {
  return raw === 'api' ? 'api' : 'demo';
}

function normalizeBaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\/+$/, '');
}

export const envConfig: AppEnvConfig = {
  dataMode: parseDataMode(import.meta.env.VITE_DATA_MODE),
  apiBaseUrl: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
};

export function isApiModeConfigured(config: AppEnvConfig = envConfig): boolean {
  return config.dataMode === 'api' && config.apiBaseUrl.length > 0;
}
