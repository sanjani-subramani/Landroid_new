import axios from 'axios';
import { Point } from '../utils/geo';

export const fetchSoilGridsData = async (centroid: Point) => {
  try {
    // Basic SoilGrids query for Soil Organic Carbon (soc) at 0-5cm
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${centroid.lng}&lat=${centroid.lat}&property=soc&depth=0-5cm&value=mean`;
    
    console.log("Fetching SoilGrids data from: ", url);
    const response = await axios.get(url);
    
    return response.data;
  } catch (error: any) {
    // SoilGrids frequently returns 503 — we have a fallback, so only warn, not error
    console.warn(`[SoilGrids] Unavailable (${error?.response?.status ?? error?.message}) — using mock fallback`);
    
    // 503 Fallback: Return realistic mock data for the demo
    console.log("USING SOILGRIDS MOCK FALLBACK (Server is down)");
    return {
      properties: {
        layers: [
          {
            name: 'soc',
            unit_measure: { target_units: 'g/kg' },
            depths: [
              {
                label: '0-5cm',
                values: { mean: 245 } // 24.5 g/kg
              }
            ]
          }
        ]
      }
    };
  }
};
