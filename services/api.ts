import axios from 'axios';
import { Point } from '../utils/geo';

export const fetchSoilGridsData = async (centroid: Point) => {
  try {
    // Basic SoilGrids query for Soil Organic Carbon (soc) at 0-5cm
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${centroid.lng}&lat=${centroid.lat}&property=soc&depth=0-5cm&value=mean`;
    
    console.log("Fetching SoilGrids data from: ", url);
    const response = await axios.get(url);
    
    return response.data;
  } catch (error) {
    console.error("Error fetching SoilGrids data:", error);
    return null;
  }
};
