import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const RANGES = ['1H', '6H', '24H', '7D'];

function ChartPanel({ title, data, dataKey, unit, color }) {
  return (
    <div className="bg-white border border-[#e2e7e2] rounded-xl p-4">
      <h3 className="text-sm font-semibold text-[#162019] mb-3">{title}</h3>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ede9" />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5c6b61' }} minTickGap={20} />
            <YAxis tick={{ fontSize: 11, fill: '#5c6b61' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                borderColor: '#e2e7e2',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(val) => [`${val} ${unit}`, title]}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function SensorCharts({ history, range, onRangeChange }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#162019]">Sensor History</h2>
        <div className="inline-flex rounded-lg border border-[#e2e7e2] bg-white p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRangeChange(r)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                range === r ? 'bg-[#163a28] text-white' : 'text-[#5c6b61] hover:text-[#162019]'
              }`}
            >
              {r === '1H' ? '1 Hour' : r === '6H' ? '6 Hours' : r === '24H' ? '24 Hours' : '7 Days'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartPanel title="Soil Moisture" data={history} dataKey="soil" unit="%" color="#163a28" />
        <ChartPanel title="Temperature" data={history} dataKey="temp" unit="°C" color="#b45309" />
        <ChartPanel title="Air Humidity" data={history} dataKey="hum" unit="%" color="#4d7c63" />
        <ChartPanel
          title="Jarak Sensor–Permukaan (HC-SR04)"
          data={history}
          dataKey="distance"
          unit="cm"
          color="#0284c7"
        />
      </div>
    </section>
  );
}
