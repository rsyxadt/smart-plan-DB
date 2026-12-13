import { Bell, Menu, Wifi, WifiOff, Timer, RefreshCw } from 'lucide-react';

export default function Header({
  online,
  stale,
  waiting,
  source,
  reconnects,
  brokerOnline,
  lastUpdated,
  latencyMs,
  unreadAlerts,
  onToggleSource,
  onToggleMenu,
  onClearAlerts,
}) {
  const statusLabel = waiting ? 'Menunggu data' : stale ? 'Data Basi' : online ? 'Online' : 'Offline';

  return (
    <header className="bg-white border-b border-[#e2e7e2] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMenu}
          className="lg:hidden p-2 rounded-lg border border-[#e2e7e2] text-[#162019] hover:bg-[#f6f7f4]"
          aria-label="Buka navigasi"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-[#162019] truncate">
            Smart Plant Dashboard
          </h1>
          <p className="text-xs text-[#5c6b61] truncate">Monitoring &amp; Control System</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSource}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
            source === 'live'
              ? 'bg-[#163a28] text-white border-[#163a28]'
              : 'bg-[#f6f7f4] text-[#162019] border-[#e2e7e2] hover:bg-[#e9ede9]'
          }`}
          title="Ganti sumber data"
        >
          {source === 'live' ? 'Sumber: MQTT' : 'Sumber: Simulasi'}
        </button>

        {source === 'live' && (
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              brokerOnline
                ? 'bg-[#f6f7f4] text-[#162019] border-[#e2e7e2]'
                : 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]'
            }`}
            title="Status koneksi browser ke broker MQTT"
          >
            <span>Broker {brokerOnline ? 'OK' : 'terputus'}</span>
          </div>
        )}

        {latencyMs != null && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-[#f6f7f4] text-[#162019] border-[#e2e7e2]">
            <Timer className="w-3.5 h-3.5 text-[#4d7c63]" />
            <span className="tabular-nums">ACK {latencyMs} ms</span>
          </div>
        )}

        {reconnects > 0 && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-[#fef9c3] text-[#a16207] border-[#fde047]">
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="tabular-nums">{reconnects}× reconnect</span>
          </div>
        )}

        <div className="hidden sm:flex flex-col items-end text-xs">
          <span className="text-[#5c6b61]">Update terakhir</span>
          <span className="font-medium text-[#162019] tabular-nums">{lastUpdated}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            waiting || stale
              ? 'bg-[#fef9c3] text-[#a16207] border-[#fde047]'
              : online
              ? 'bg-[#eef6f0] text-[#163a28] border-[#cde3d3]'
              : 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]'
          }`}
        >
          {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span>ESP32 {statusLabel}</span>
        </div>

        <button
          type="button"
          onClick={onClearAlerts}
          className="relative p-2 rounded-lg border border-[#e2e7e2] text-[#5c6b61] hover:text-[#162019] hover:bg-[#f6f7f4]"
          aria-label="Notifikasi"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#d97706] text-white text-[10px] font-semibold flex items-center justify-center">
              {unreadAlerts}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
