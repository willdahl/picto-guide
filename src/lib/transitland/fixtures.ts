// Entirely synthetic. Not a captured response, actual service, or verified stop mapping.
export const syntheticPlan = {
  plan: { itineraries: [{ duration: 1800, legs: [
    { mode: 'WALK', transitLeg: false, duration: 120,
      from: { name: 'Synthetic origin', lat: 40.1365, lon: -75.2133 },
      to: { name: 'Synthetic boarding point', lat: 40.1364, lon: -75.2132 } },
    { mode: 'BUS', transitLeg: true, duration: 1500, routeShortName: 'Fixture 94', headsign: 'Synthetic terminus',
      from: { name: 'Synthetic boarding point', lat: 40.1364, lon: -75.2132, stopId: '27136' },
      to: { name: 'Synthetic terminus', lat: 40.0777, lon: -75.2083, stopId: '21222' } },
  ] }] },
};
