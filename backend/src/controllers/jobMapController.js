import { asyncHandler } from '../middlewares/errorHandler.js';
import { geocodeIndianLocation } from '../services/openStreetMapGeocoder.js';

export const getMapLocationCoordinates = asyncHandler(async (req, res) => {
  const location = await geocodeIndianLocation(req.query.location);
  res.json({
    latitude: location.latitude,
    longitude: location.longitude,
    displayName: location.displayName
  });
});
