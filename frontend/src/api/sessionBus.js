

let _onSessionExpired = null;
let _fired = false;

export const registerSessionExpiredHandler = (handler) => {
  _onSessionExpired = handler;
  _fired = false;
};

export const unregisterSessionExpiredHandler = () => {
  _onSessionExpired = null;
  _fired = false;
};

export const fireSessionExpired = () => {
  if (_fired) return;
  _fired = true;
  _onSessionExpired?.();
};

export const resetSessionExpiredFlag = () => {
  _fired = false;
};
