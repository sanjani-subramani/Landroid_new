/**
 * Land Health Scoring Engine
 * Ported directly from the notebook's compute_land_health_score() function.
 *
 * Weights:
 *   NDVI  30%  — vegetation density/health
 *   EVI   20%  — enhanced vegetation index
 *   GCI   15%  — green chlorophyll index
 *   Slope 10%  — erosion risk (lower slope = better)
 *   Rain  15%  — historical monthly rainfall
 *   Soil  10%  — pH + organic carbon composite
 */

export interface HealthInputs {
  ndviMean: number;    // –1 to 1
  eviMean: number;     // –1 to 1
  gciMean: number;     // 0 to 10
  slopeMean: number;   // gradient (unitless)
  rainfallMean: number; // avg monthly mm
  soilPH: number | null;
  soilCarbon: number | null; // g/kg
}

export interface HealthComponents {
  ndviScore: number;
  eviScore: number;
  gciScore: number;
  slopeScore: number;
  rainfallScore: number;
  soilScore: number;
}

export interface HealthResult {
  score: number;
  label: string;
  labelColor: string;
  components: HealthComponents;
  recommendations: string[];
}

function clip(val: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, val));
}

export function computeLandHealthScore(inputs: HealthInputs): HealthResult {
  const { ndviMean, eviMean, gciMean, slopeMean, rainfallMean, soilPH, soilCarbon } = inputs;

  // Sub-scores (0–1)
  const ndviS  = clip(ndviMean / 0.8, 0, 1);
  const eviS   = clip(eviMean  / 0.5, 0, 1);
  const gciS   = clip(gciMean  / 2.0, 0, 1);
  const slopeS = clip(1 - slopeMean / 30, 0, 1);

  let rainS: number;
  if      (rainfallMean < 20)  rainS = 0.2;
  else if (rainfallMean < 50)  rainS = 0.5;
  else if (rainfallMean <= 200) rainS = 1.0;
  else                          rainS = 0.6;

  let pHScore: number;
  if      (soilPH === null)                          pHScore = 0.5;
  else if (soilPH >= 6.0 && soilPH <= 7.5)          pHScore = 1.0;
  else if ((soilPH >= 5.5 && soilPH < 6.0) ||
           (soilPH >  7.5 && soilPH <= 8.0))         pHScore = 0.7;
  else                                                pHScore = 0.3;

  const carbonS = soilCarbon ? clip(soilCarbon / 20, 0, 1) : 0.5;
  const soilS   = (pHScore + carbonS) / 2;

  // Weighted total
  const score =
    (0.30 * ndviS +
     0.20 * eviS  +
     0.15 * gciS  +
     0.10 * slopeS +
     0.15 * rainS  +
     0.10 * soilS) * 100;

  // Label
  let label: string;
  let labelColor: string;
  if      (score >= 70) { label = 'Excellent';                    labelColor = '#4CAF50'; }
  else if (score >= 45) { label = 'Moderate – Needs Improvement'; labelColor = '#FFC107'; }
  else                  { label = 'Poor – Urgent Attention';      labelColor = '#EF4444'; }

  // Recommendations
  const recs: string[] = [];
  if (ndviS < 0.5)   recs.push('Low vegetation — check crop health or irrigation.');
  if (rainS < 0.8)   recs.push('Inconsistent rainfall — consider supplemental irrigation.');
  if (pHScore < 0.7) recs.push('Soil pH out of ideal range — apply lime or sulfur.');
  if (carbonS < 0.5) recs.push('Low organic carbon — apply compost or organic fertilizer.');
  if (slopeS < 0.5)  recs.push('High slope — risk of erosion, consider terracing.');

  return {
    score: Math.round(score * 100) / 100,
    label,
    labelColor,
    components: {
      ndviScore:     Math.round(ndviS  * 1000) / 10,
      eviScore:      Math.round(eviS   * 1000) / 10,
      gciScore:      Math.round(gciS   * 1000) / 10,
      slopeScore:    Math.round(slopeS * 1000) / 10,
      rainfallScore: Math.round(rainS  * 1000) / 10,
      soilScore:     Math.round(soilS  * 1000) / 10,
    },
    recommendations: recs,
  };
}

/**
 * Pre-computed baseline values for Kallapuram parcel
 * (from the actual successful notebook run — band-masked multispectral tif)
 */
export const KALLAPURAM_BASELINE: HealthInputs = {
  ndviMean:     0.2812,
  eviMean:      0.9841,
  gciMean:      0.8052,
  slopeMean:    0.8445,
  rainfallMean: 85.3,
  soilPH:       6.5,
  soilCarbon:   4.2,
};
