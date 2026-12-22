

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export const USE_MOCK =
  (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

export const ERROR_KINDS = {
  NETWORK:    'network',
  NOT_FOUND:  'not_found',
  VALIDATION: 'validation',
  SERVER:     'server',
};

export default { API_BASE_URL, USE_MOCK, ERROR_KINDS };
