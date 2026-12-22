

import * as mockLocations from './mock/locationService';

export const getAllLocations      = ()         => mockLocations.getAllLocations();
export const getLocationById      = (id)       => mockLocations.getLocationById(id);
export const getLocationsByClient = (clientId) => mockLocations.getLocationsByClient(clientId);
export const createLocation       = (data)     => mockLocations.createLocation(data);
export const updateLocation       = (id, data) => mockLocations.updateLocation(id, data);
export const deleteLocation       = (id)       => mockLocations.deleteLocation(id);

export default { getAllLocations, getLocationById, getLocationsByClient, createLocation, updateLocation, deleteLocation };
