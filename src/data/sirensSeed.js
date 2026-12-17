export const SIREN_COLOR_TOKENS = [
  'siren-red',
  'primary-blue',
  'status-green',
  'status-amber',
  'siren-purple',
  'siren-orange',
];

const RAW_SIRENS = [
  // DAS1 — Batang Arau (6 Sirene)
  { siren_id: 'SRN-01', das_id: 'DAS1', nagari_id: 'NGR-01', nagari_name: 'Nagari Indarung', nagari_slug: 'indarung', zone: 'HULU', color_token: 'siren-red' },
  { siren_id: 'SRN-02', das_id: 'DAS1', nagari_id: 'NGR-02', nagari_name: 'Nagari Banda Buat', nagari_slug: 'banda-buat', zone: 'HULU', color_token: 'primary-blue' },
  { siren_id: 'SRN-03', das_id: 'DAS1', nagari_id: 'NGR-03', nagari_name: 'Nagari Lubuk Begalung Nan XX', nagari_slug: 'lubuk-begalung-nan-xx', zone: 'TENGAH', color_token: 'status-green' },
  { siren_id: 'SRN-04', das_id: 'DAS1', nagari_id: 'NGR-04', nagari_name: 'Nagari Mata Air', nagari_slug: 'mata-air', zone: 'TENGAH', color_token: 'status-amber' },
  { siren_id: 'SRN-05', das_id: 'DAS1', nagari_id: 'NGR-05', nagari_name: 'Nagari Seberang Palinggam', nagari_slug: 'seberang-palinggam', zone: 'HILIR', color_token: 'siren-purple' },
  { siren_id: 'SRN-06', das_id: 'DAS1', nagari_id: 'NGR-06', nagari_name: 'Nagari Batang Arau', nagari_slug: 'batang-arau', zone: 'HILIR', color_token: 'siren-orange' },

  // DAS2 — Batang Kuranji (6 Sirene)
  { siren_id: 'SRN-07', das_id: 'DAS2', nagari_id: 'NGR-07', nagari_name: 'Nagari Lambung Bukit', nagari_slug: 'lambung-bukit', zone: 'HULU', color_token: 'siren-red' },
  { siren_id: 'SRN-08', das_id: 'DAS2', nagari_id: 'NGR-08', nagari_name: 'Nagari Limau Manis', nagari_slug: 'limau-manis', zone: 'HULU', color_token: 'primary-blue' },
  { siren_id: 'SRN-09', das_id: 'DAS2', nagari_id: 'NGR-09', nagari_name: 'Nagari Gunung Sarik', nagari_slug: 'gunung-sarik', zone: 'TENGAH', color_token: 'status-green' },
  { siren_id: 'SRN-10', das_id: 'DAS2', nagari_id: 'NGR-10', nagari_name: 'Nagari Kuranji', nagari_slug: 'kuranji', zone: 'TENGAH', color_token: 'status-amber' },
  { siren_id: 'SRN-11', das_id: 'DAS2', nagari_id: 'NGR-11', nagari_name: 'Nagari Surau Gadang', nagari_slug: 'surau-gadang', zone: 'HILIR', color_token: 'siren-purple' },
  { siren_id: 'SRN-12', das_id: 'DAS2', nagari_id: 'NGR-12', nagari_name: 'Nagari Ulak Karang Selatan', nagari_slug: 'ulak-karang-selatan', zone: 'HILIR', color_token: 'siren-orange' },

  // DAS3 — Batang Anai (6 Sirene)
  { siren_id: 'SRN-13', das_id: 'DAS3', nagari_id: 'NGR-13', nagari_name: 'Nagari Silaiang Bawah', nagari_slug: 'silaiang-bawah', zone: 'HULU', color_token: 'siren-red' },
  { siren_id: 'SRN-14', das_id: 'DAS3', nagari_id: 'NGR-14', nagari_name: 'Nagari Singgalang', nagari_slug: 'singgalang', zone: 'HULU', color_token: 'primary-blue' },
  { siren_id: 'SRN-15', das_id: 'DAS3', nagari_id: 'NGR-15', nagari_name: 'Nagari Guguak', nagari_slug: 'guguak', zone: 'TENGAH', color_token: 'status-green' },
  { siren_id: 'SRN-16', das_id: 'DAS3', nagari_id: 'NGR-16', nagari_name: 'Nagari Kayu Tanam', nagari_slug: 'kayu-tanam', zone: 'TENGAH', color_token: 'status-amber' },
  { siren_id: 'SRN-17', das_id: 'DAS3', nagari_id: 'NGR-17', nagari_name: 'Nagari Lubuk Alung', nagari_slug: 'lubuk-alung', zone: 'HILIR', color_token: 'siren-purple' },
  { siren_id: 'SRN-18', das_id: 'DAS3', nagari_id: 'NGR-18', nagari_name: 'Nagari Kataping', nagari_slug: 'kataping', zone: 'HILIR', color_token: 'siren-orange' },
];

export function buildInitialSirensSeed() {
  return RAW_SIRENS.map((item) => ({
    ...item,
    siren_name: `Sirine Kantor Wali ${item.nagari_name}`,
    is_online: true,
    audio_state: 'STANDBY',
    active_alert_id: null,
    active_message: null,
    assembly_points: [],
    acked_locally: false,
    last_heartbeat_sent_at: null,
  }));
}
