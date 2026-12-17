const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

export const API_BASE_URL =
  env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const WS_BASE_URL =
  env.VITE_WS_BASE_URL || 'ws://localhost:8000/ws/v1';

export const SIREN_HUB_TOKEN =
  env.VITE_SIREN_HUB_TOKEN || 'siagadas-dev-siren-hub';

export const DAS_CATALOG = [
  {
    slug: 'das1',
    das_id: 'DAS1',
    label: 'DAS 1 · Batang Arau',
    name: 'Batang Arau',
    cluster: 'KLASTER-1',
    sirenCount: 6,
  },
  {
    slug: 'das2',
    das_id: 'DAS2',
    label: 'DAS 2 · Batang Kuranji',
    name: 'Batang Kuranji',
    cluster: 'KLASTER-2',
    sirenCount: 6,
  },
  {
    slug: 'das3',
    das_id: 'DAS3',
    label: 'DAS 3 · Batang Anai',
    name: 'Batang Anai',
    cluster: 'KLASTER-3',
    sirenCount: 6,
  },
];

export function resolveDasBySlug(slug) {
  const normalized = String(slug || '').toLowerCase();
  return DAS_CATALOG.find((item) => item.slug === normalized) || DAS_CATALOG[0];
}
