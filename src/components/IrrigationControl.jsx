import { useState } from 'react';
import { Power, ShieldAlert } from 'lucide-react';

export default function IrrigationControl({
  pumpOn,
  autoMode,
  threshold,
  durationSec,
  onTogglePump,
  onToggleMode,
  onChangeThreshold,
  onChangeDuration,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleManualClick = () => {
    if (!pumpOn) {
      setConfirmOpen(true);
    } else {
      onTogglePump(false);
    }
  };

  return (
    <section className="bg-white border border-[#e2e7e2] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#162019]">Irrigation Control</h2>
          <p className="text-xs text-[#5c6b61]">
            Relay &amp; water pump actuator control
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#5c6b61]">Pump Status:</span>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              pumpOn
                ? 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]'
                : 'bg-[#f6f7f4] text-[#5c6b61] border-[#e2e7e2]'
            }`}
          >
            {pumpOn ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#162019]">Operation Mode</span>
            <button
              type="button"
              onClick={onToggleMode}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                autoMode
                  ? 'bg-[#163a28] text-white border-[#163a28]'
                  : 'bg-white text-[#162019] border-[#e2e7e2]'
              }`}
            >
              {autoMode ? 'Automatic' : 'Manual'}
            </button>
          </div>
          <p className="text-[11px] text-[#5c6b61]">
            {autoMode
              ? 'Pump activates automatically when soil moisture drops below threshold.'
              : 'Pump is controlled manually from this dashboard.'}
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#162019]">Moisture Threshold</span>
            <span className="font-semibold tabular-nums">{threshold}%</span>
          </div>
          <input
            type="range"
            min="20"
            max="65"
            value={threshold}
            onChange={(e) => onChangeThreshold(Number(e.target.value))}
            className="w-full accent-[#163a28]"
          />
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="font-medium text-[#162019]">Watering Duration</span>
            <span className="font-semibold tabular-nums">{durationSec}s</span>
          </div>
          <input
            type="range"
            min="5"
            max="30"
            step="5"
            value={durationSec}
            onChange={(e) => onChangeDuration(Number(e.target.value))}
            className="w-full accent-[#163a28]"
          />
        </div>

        <div className="p-3.5 rounded-lg border border-[#e2e7e2] bg-[#fafbfa] flex flex-col justify-between gap-3">
          <div className="text-xs text-[#5c6b61]">
            Relay GPIO 26: <strong className="text-[#162019]">{pumpOn ? 'ACTIVE' : 'IDLE'}</strong>
          </div>
          <button
            type="button"
            onClick={handleManualClick}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors ${
              pumpOn
                ? 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                : 'bg-[#163a28] text-white hover:bg-[#1e4d35]'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{pumpOn ? 'Stop Watering' : 'Manual Watering'}</span>
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#e2e7e2] rounded-xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#162019]">Confirm Manual Watering</h3>
                <p className="text-xs text-[#5c6b61] mt-1">
                  This will energize Relay GPIO 26 and run the water pump for {durationSec} seconds.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[#e2e7e2] text-xs font-medium text-[#5c6b61]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onTogglePump(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#163a28] text-white text-xs font-semibold"
              >
                Activate Pump
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
