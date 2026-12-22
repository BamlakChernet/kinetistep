

import * as realControl from '../api/controlApi';

export const LIGHT_MODES      = realControl.LIGHT_MODES;
export const getLightControl  = (id)       => realControl.getLightControl(id);
export const setLightControl  = (id, mode) => realControl.setLightControl(id, mode);

export default { LIGHT_MODES, getLightControl, setLightControl };
