export interface FrontendConfig {
  apiBaseUrl: string;
  defaultCityName: string;
  defaultMapCenter: {
    lat: number;
    lng: number;
  };
  defaultMapZoom: number;
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const frontendConfig: FrontendConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  defaultCityName: import.meta.env.VITE_DEFAULT_CITY_NAME || 'Configurable Metro Area',
  defaultMapCenter: {
    lat: parseNumber(import.meta.env.VITE_DEFAULT_MAP_CENTER_LAT, 0),
    lng: parseNumber(import.meta.env.VITE_DEFAULT_MAP_CENTER_LNG, 0),
  },
  defaultMapZoom: parseNumber(import.meta.env.VITE_DEFAULT_MAP_ZOOM, 12),
};
