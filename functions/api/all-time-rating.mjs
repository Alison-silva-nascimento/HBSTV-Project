export const allTimeVersion = 'hbstv-all-time-exp-1';

const normalize = (value, low, high) => Math.min(100, Math.max(0, 100 * (value-low)/(high-low)));
const count = value => Number.isSafeInteger(value) && value >= 0;

export function experimentalAllTime({kills,deaths,headshots,hours}) {
  if (![kills,deaths,headshots].every(count) || kills < 500 || deaths === 0 || headshots > kills) return null;
  const kd = kills/deaths, hs = 100*headshots/kills;
  const efficiency = normalize(kd,0.5,2.5), precision = normalize(hs,15,75);
  const confidence = kills>=5000 && Number.isFinite(hours) && hours>=50 ? 'alta' :
    kills>=1500 && Number.isFinite(hours) && hours>=15 ? 'moderada' : 'limitada';
  const flags = [];
  if (kd < 0.5 || kd > 2.5) flags.push('kd-outside-range');
  if (hs < 15 || hs > 75) flags.push('hs-outside-range');
  if (!Number.isFinite(hours) || hours<=0) flags.push('hours-unverified');
  return {value:Math.round(10*(0.7*efficiency+0.3*precision))/10,version:allTimeVersion,confidence,flags};
}
