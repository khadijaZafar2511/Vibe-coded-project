import { getEnv } from './env.js';

export interface CityMapBounds {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface CityConfig {
  cityName: string;
  defaultCenter: {
    lat: number;
    lng: number;
  };
  defaultZoom: number;
  bounds: CityMapBounds | null;
}

export function parseMapBounds(rawBounds: string): CityMapBounds | null {
  if (!rawBounds.trim()) {
    return null;
  }

  const parts = rawBounds.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((value) => Number.isNaN(value))) {
    throw new Error(
      'DEFAULT_MAP_BOUNDS must contain 4 comma-separated numbers: minLng,minLat,maxLng,maxLat',
    );
  }

  const [minLng, minLat, maxLng, maxLat] = parts;
  if (minLng >= maxLng || minLat >= maxLat) {
    throw new Error('DEFAULT_MAP_BOUNDS min coordinates must be smaller than max coordinates');
  }

  return { minLng, minLat, maxLng, maxLat };
}

export function getCityConfig(): CityConfig {
  const env = getEnv();
  return {
    cityName: env.DEFAULT_CITY_NAME,
    defaultCenter: {
      lat: env.DEFAULT_MAP_CENTER_LAT,
      lng: env.DEFAULT_MAP_CENTER_LNG,
    },
    defaultZoom: env.DEFAULT_MAP_ZOOM,
    bounds: parseMapBounds(env.DEFAULT_MAP_BOUNDS),
  };
}
