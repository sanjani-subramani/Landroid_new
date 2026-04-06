import proj4 from 'proj4';

// Define the UTM Zone 43N projection (EPSG:32643) and WGS84 (EPSG:4326)
proj4.defs("EPSG:32643", "+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs");
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");

export interface Point {
  lng: number;
  lat: number;
}

/**
 * Converts a Polygon array of coordinates from EPSG:32643 to EPSG:4326
 */
export const convertBoundaryToWGS84 = (features: any[]) => {
  if (!features || features.length === 0) return null;
  
  const originalFeature = features[0];
  const type = originalFeature.geometry.type; // Usually Polygon or LineString
  let convertedCoordinates: number[][] = [];

  const rawCoords = type === 'Polygon' ? originalFeature.geometry.coordinates[0] : originalFeature.geometry.coordinates;

  convertedCoordinates = rawCoords.map((coord: number[]) => {
    // proj4(fromProjection, toProjection, coordinates)
    const converted = proj4("EPSG:32643", "EPSG:4326", [coord[0], coord[1]]);
    return [converted[0], converted[1]];
  });

  return {
    ...originalFeature,
    crs: { "type": "name", "properties": { "name": "urn:ogc:def:crs:EPSG::4326" } },
    geometry: {
      type: 'Polygon',
      coordinates: [convertedCoordinates], // wrap in array for Polygon
    }
  };
};

/**
 * Calculates the centroid of a polygon ring in WGS84
 */
export const calculateCentroid = (ring: number[][]): Point => {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  ring.forEach((coord) => {
    if (coord[0] < minLng) minLng = coord[0];
    if (coord[0] > maxLng) maxLng = coord[0];
    if (coord[1] < minLat) minLat = coord[1];
    if (coord[1] > maxLat) maxLat = coord[1];
  });

  return {
    lng: (minLng + maxLng) / 2,
    lat: (minLat + maxLat) / 2,
  };
};
