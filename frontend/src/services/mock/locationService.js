import { mockLocations } from '../../data/mockLocations';

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

export const getAllLocations = async () => {
  await delay();
  return mockLocations;
};

export const getLocationById = async (id) => {
  await delay();
  const loc = mockLocations.find((l) => l.id === id);
  if (!loc) throw new Error('Location not found');
  return loc;
};

export const getLocationsByClient = async (clientId) => {
  await delay();
  return mockLocations.filter((l) => l.businessClient === clientId);
};

export const createLocation = async (data) => {
  await delay(600);
  return { ...data, id: `loc-${Date.now()}`, createdAt: new Date().toISOString() };
};

export const updateLocation = async (id, data) => {
  await delay(500);
  return { id, ...data, updatedAt: new Date().toISOString() };
};

export const deleteLocation = async (id) => {
  await delay(400);
  return { success: true, id };
};
