import { Droplets, Thermometer, Wind, Ruler, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function OverviewCards({ current, prev, threshold }) {
  const cards = [
    {
      label: 'Soil Moisture',
      value: current.soil,
      unit: '%',
      delta: Number((current.soil - prev.soil).toFixed(1)),
      status: current.soil < threshold ? 'Warning' : 'Normal',
      icon: Droplets,
    },
    {
      label: 'Temperature',
      value: current.temp,
      unit: '°C',
      delta: Number((current.temp - prev.temp).toFixed(1)),
      status: 'Normal',
      icon: Thermometer,
    },
    {
      label: 'Air Humidity',
      value: current.hum,
      unit: '%',
      delta: Number((current.hum - prev.hum).toFixed(1)),
      status: 'Normal',
      icon: Wind,
    },
    {
      label: 'Water Level / Distance',
      value: current.distance,
      unit: 'cm',
      delta: Number((current.distance - prev.distance).toFixed(1)),
      status: 'Normal',
      icon: Ruler,
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        const isWarn = c.status === 'Warning';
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
                  isWarn
                    ? 'bg-[#fef9c3] text-[#a16207] border-[#fde047]'
                    : 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]'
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
