export function generateInitialHistory(range = '1H') {
  const pointsMap = { '1H': 20, '6H': 24, '24H': 24, '7D': 28 };
  const stepMsMap = {
    '1H': 3 * 60 * 1000,
    '6H': 15 * 60 * 1000,
    '24H': 60 * 60 * 1000,
    '7D': 6 * 60 * 60 * 1000,
  };

  const count = pointsMap[range] || 20;
  const stepMs = stepMsMap[range] || 180000;
  const now = Date.now();
  const data = [];

  let soil = 48;
  let temp = 29.2;
  let hum = 66;

  for (let i = count - 1; i >= 0; i--) {
    const t = new Date(now - i * stepMs);
    soil = Math.max(22, Math.min(82, soil + (Math.random() - 0.52) * 3.2));
    temp = Math.max(24, Math.min(35, temp + (Math.random() - 0.5) * 0.6));
    hum = Math.max(48, Math.min(84, hum + (Math.random() - 0.5) * 2.0));

    const label =
      range === '7D'
        ? t.toLocaleDateString('id-ID', { weekday: 'short', hour: '2-digit' })
        : t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    data.push({
      time: label,
      soil: Number(soil.toFixed(1)),
      temp: Number(temp.toFixed(1)),
      hum: Number(hum.toFixed(1)),
      distance: Number((14.5 + (Math.random() - 0.5) * 0.8).toFixed(1)),
    });
  }
  return data;
}

export function stepSensorReading(prev, pumpOn) {
  const soilDelta = pumpOn ? 4.5 : -0.6 + (Math.random() - 0.5) * 0.4;
  const nextSoil = Math.max(15, Math.min(92, Number((prev.soil + soilDelta).toFixed(1))));
  const nextTemp = Math.max(23, Math.min(36, Number((prev.temp + (Math.random() - 0.5) * 0.3).toFixed(1))));
  const nextHum = Math.max(45, Math.min(88, Number((prev.hum + (Math.random() - 0.5) * 0.8).toFixed(1))));
  const nextDistance = Math.max(8, Math.min(35, Number((prev.distance + (Math.random() - 0.5) * 0.2).toFixed(1))));

  return {
    soil: nextSoil,
    temp: nextTemp,
    hum: nextHum,
    distance: nextDistance,
  };
}
