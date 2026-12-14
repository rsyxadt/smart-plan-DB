import { Droplets, Thermometer, Wind, Sprout, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const TONE = {
  ok: 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]',
  warn: 'bg-[#fef9c3] text-[#a16207] border-[#fde047]',
  wet: 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]',
};

export default function OverviewCards({ current, prev, threshold, high = 45 }) {
  // Tiga keadaan, sama dengan yang dilaporkan firmware: di bawah batas bawah
  // berarti kering, di atas batas atas berarti basah, di antaranya normal.
  const soilStatus =
    current.soil < threshold ? 'Kering' : current.soil >= high ? 'Basah' : 'Normal';
  const soilTone =
    current.soil < threshold ? 'warn' : current.soil >= high ? 'wet' : 'ok';

  const cards = [
    {
      label: 'Soil Moisture',
      value: current.soil,
      unit: '%',
      delta: Number((current.soil - prev.soil).toFixed(1)),
      status: soilStatus,
      tone: soilTone,
      icon: Droplets,
    },
    {
      label: 'Temperature',
      value: current.temp,
      unit: '°C',
      delta: Number((current.temp - prev.temp).toFixed(1)),
      status: 'Normal',
      tone: 'ok',
      icon: Thermometer,
    },
    {
      label: 'Air Humidity',
      value: current.hum,
      unit: '%',
      delta: Number((current.hum - prev.hum).toFixed(1)),
      status: 'Normal',
      tone: 'ok',
      icon: Wind,
    },
    {
      label: 'Plant Height',
      value: current.height,
      unit: 'cm',
      delta: Number((current.height - prev.height).toFixed(1)),
      status: 'Normal',
      tone: 'ok',
      icon: Sprout,
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        const isUp = c.delta >= 0;

        return (
          <div
            key={c.label}
            className="bg-white border border-[#e2e7e2] rounded-xl p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#5c6b61]">{c.label}</span>
              <Icon className="w-4 h-4 text-[#4d7c63]" />
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl font-semibold text-[#162019] tabular-nums">
                {c.value}
                <span className="text-sm font-normal text-[#5c6b61] ml-1">{c.unit}</span>
              </div>

              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  TONE[c.tone] ?? TONE.ok
                }`}
              >
                {c.status}
              </span>
            </div>

            <div className="flex items-center gap-1 text-xs text-[#5c6b61] tabular-nums">
              {isUp ? (
                <ArrowUpRight className="w-3.5 h-3.5 text-[#4d7c63]" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5 text-[#b45309]" />
              )}
              <span>
                {isUp ? '+' : ''}
                {c.delta} {c.unit} vs prev
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
