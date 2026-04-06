import axios from 'axios';

/**
 * Fetches historical monthly rainfall for a lat/lon from the Open-Meteo Archive API.
 * Uses the same date range as the notebook: 2019-01-01 to 2024-12-31.
 * Returns mean monthly precipitation in mm.
 */
export const fetchRainfallMean = async (lat: number, lon: number): Promise<number> => {
  const FALLBACK_MM = 85.3; // Value from the notebook for Kallapuram
  try {
    const url = `https://archive-api.open-meteo.com/v1/archive` +
      `?latitude=${lat}&longitude=${lon}` +
      `&start_date=2019-01-01&end_date=2024-12-31` +
      `&daily=precipitation_sum` +
      `&timezone=Asia/Kolkata`;

    const response = await axios.get(url, { timeout: 10000 });
    const rain = response.data?.daily;

    if (!rain?.time || !rain?.precipitation_sum) {
      console.warn('[Rainfall] No daily data, using fallback');
      return FALLBACK_MM;
    }

    // Group daily → monthly sums, then average
    const monthlyMap: Record<string, number> = {};
    rain.time.forEach((dateStr: string, i: number) => {
      const month = dateStr.substring(0, 7); // "YYYY-MM"
      const val = rain.precipitation_sum[i] ?? 0;
      monthlyMap[month] = (monthlyMap[month] ?? 0) + val;
    });

    const monthlyValues = Object.values(monthlyMap);
    if (monthlyValues.length === 0) return FALLBACK_MM;

    const mean = monthlyValues.reduce((a, b) => a + b, 0) / monthlyValues.length;
    console.log(`[Rainfall] Mean monthly: ${mean.toFixed(1)} mm for (${lat.toFixed(4)}, ${lon.toFixed(4)})`);
    return mean;
  } catch (e: any) {
    console.warn('[Rainfall] API error, using fallback:', e.message);
    return FALLBACK_MM;
  }
};
