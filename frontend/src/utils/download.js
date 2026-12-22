import api from '../api/client';

const fromContentDisposition = (header, fallback) => {
  if (!header) return fallback;
  const utf8  = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(header);
  if (utf8) return decodeURIComponent(utf8[1].replace(/["']/g, ''));
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : fallback;
};

export const saveResponseAsDownload = async (res, fallbackName) => {
  if (!res || !res.ok)
    throw new Error(`Download failed (HTTP ${res?.status ?? 'network'})`);
  const filename = fromContentDisposition(res.headers?.get?.('Content-Disposition'), fallbackName);
  const blob = await res.blob();
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
};

export const resolveApiUrl = (relativeUrl) => {
  if (!relativeUrl) return relativeUrl;
  if (/^https?:\/\//i.test(relativeUrl)) return relativeUrl;
  const base = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  return `${base}${relativeUrl.startsWith('/') ? '' : '/'}${relativeUrl}`;
};

export const saveRelativeUrlAsDownload = async (relativeUrl, fallbackName) => {
  if (!relativeUrl) throw new Error('No download URL provided');
  const res = await api.get(resolveApiUrl(relativeUrl), { raw: true });
  return saveResponseAsDownload(res, fallbackName);
};

export default { saveResponseAsDownload, resolveApiUrl, saveRelativeUrlAsDownload };
