import api from './client';

export const LIGHT_MODES = ['auto', 'on', 'off'];

export const getLightControl = (deviceId = 'tile-01') =>
  api.get(`/api/tiles/${encodeURIComponent(deviceId)}/control`);

export const setLightControl = (deviceId = 'tile-01', lightMode) => {
  if (!LIGHT_MODES.includes(lightMode))
    return Promise.reject(new Error(`Invalid light_mode: ${lightMode}`));
  return api.put(`/api/tiles/${encodeURIComponent(deviceId)}/control`, { light_mode: lightMode });
};

export default { LIGHT_MODES, getLightControl, setLightControl };
