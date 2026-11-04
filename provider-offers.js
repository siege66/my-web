(function (global) {
  const services = {
    tire: { label: 'Flat tire service' },
    battery: { label: 'Battery jump-start' },
    fuel: { label: 'Fuel delivery' },
    tow: { label: 'Tow / vehicle recovery' }
  };

  const providers = [
    {
      id: 'roadside-one',
      name: 'Roadside One',
      arrival: '20–35 min',
      fees: { tire: 45, battery: 35, fuel: 25, tow: 60 },
      perKm: 2
    },
    {
      id: 'rapid-response',
      name: 'Rapid Response',
      arrival: '30–45 min',
      fees: { tire: 40, battery: 32, fuel: 28, tow: 55 },
      perKm: 2.5
    },
    {
      id: 'city-assist',
      name: 'City Assist',
      arrival: '25–40 min',
      fees: { tire: 50, battery: 38, fuel: 30, tow: 65 },
      perKm: 1.75
    }
  ];

  function recommendService(issue, description) {
    if (issue === 'Flat tire') return 'tire';
    if (issue === 'Battery trouble') return 'battery';
    if (issue === 'Fuel issue') return 'fuel';

    const details = description.toLowerCase();
    if (/\b(flat tire|puncture|blown tire|blown tyre|flat tyre)\b/.test(details)) return 'tire';
    if (/\b(battery|jump.?start|won't start|will not start|dead starter|clicking)\b/.test(details)) return 'battery';
    if (/\b(fuel|petrol|gasoline|out of gas|ran out of gas|empty tank)\b/.test(details)) return 'fuel';
    return 'tow';
  }

  function getOffers(service, distance) {
    if (!Object.hasOwn(services, service)) throw new Error('Unsupported assistance service.');
    if (!Number.isInteger(distance) || distance < 1 || distance > 500) {
      throw new Error('Distance must be a whole number between 1 and 500 km.');
    }

    return providers
      .map((provider) => ({
        ...provider,
        service,
        serviceFee: provider.fees[service],
        distanceCharge: provider.perKm * distance,
        total: provider.fees[service] + provider.perKm * distance
      }))
      .sort((left, right) => left.total - right.total || left.name.localeCompare(right.name));
  }

  global.RoadReadyPricing = Object.freeze({
    services: Object.freeze(services),
    recommendService,
    getOffers
  });
})(window);
