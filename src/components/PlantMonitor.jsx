import { Sprout, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function PlantMonitor({ soil, threshold, lastWatering }) {
  const needsWater = soil < threshold;
  const condition = needsWater ? 'Needs Water' : soil >= 75 ? 'Healthy' : 'Healthy';

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-xl bg-[#eef6f0] border border-[#cde3d3] flex items-center justify-center shrink-0">
          <Sprout className="w-10 h-10 text-[#163a28]" />
        </div>
        <div>
          <span className="text-xs font-medium text-[#5c6b61]">Monitored Plant</span>
          <h2 className="text-lg font-semibold text-[#162019]">Chili Plant / Cabai</h2>
          <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border bg-[#eef6f0] text-[#163a28] border-[#cde3d3]">
            {needsWater ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-[#b45309]" />
                <span className="text-[#a16207]">{condition}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#163a28]" />
                <span>{condition}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#5c6b61]">Soil Moisture Level</span>
          <span className="font-semibold text-[#162019] tabular-nums">{soil}%</span>
        </div>
        <div className="w-full h-2.5 bg-[#eef2ee] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              needsWater ? 'bg-[#d97706]' : 'bg-[#163a28]'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, soil))}%` }}
          />
        </div>
        <p className="text-xs text-[#5c6b61]">
          Ideal range: <span className="font-medium text-[#162019]">45% – 75%</span> &bull; Threshold:{' '}
          <span className="font-medium text-[#162019]">{threshold}%</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs border-t md:border-t-0 md:border-l border-[#e2e7e2] pt-3 md:pt-0 md:pl-5">
        <div>
          <span className="text-[#5c6b61] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Last Watering
          </span>
          <p className="font-semibold text-[#162019] mt-1 tabular-nums">{lastWatering}</p>
        </div>
        <div>
          <span className="text-[#5c6b61]">Growth Stage</span>
          <p className="font-semibold text-[#162019] mt-1">Vegetative (Week 4)</p>
        </div>
      </div>
    </section>
  );
}
