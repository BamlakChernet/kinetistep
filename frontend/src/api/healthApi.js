import api from './client';

export const getHealth = () => api.get('/api/health');

export default { getHealth };
