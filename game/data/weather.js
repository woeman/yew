// wet: 0..1, makes mud form; fireFizzle: chance a fire arrow goes out;
// rangeMul: visibility; crossbowReload: multiplier for wet crossbow strings.
export const WEATHER = {
  clear:   { name: 'Clear', wet: 0, icon: 'sun' },
  overcast:{ name: 'Overcast', wet: 0, icon: 'cloud' },
  drizzle: { name: 'Drizzle', wet: 0.45, fireFizzle: 0.35, icon: 'rain' },
  rain:    { name: 'Rain', wet: 1, fireFizzle: 0.75, crossbowReload: 1.15, icon: 'rain', rain: 1 },
  shower:  { name: 'Sudden shower', wet: 0.8, fireFizzle: 0.6, crossbowReload: 1.35, icon: 'rain', rain: 0.8 },
  fog:     { name: 'Mist', wet: 0.1, rangeMul: 0.8, icon: 'fog' },
};
