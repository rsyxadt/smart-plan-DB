import {
  LayoutDashboard,
  Activity,
  Sprout,
  Droplets,
  History,
  Settings,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'sensors', label: 'Monitoring Sensor', icon: Activity },
  { id: 'plant', label: 'Plant Management', icon: Sprout },
  { id: 'irrigation', label: 'Irrigation Control', icon: Droplets },
  { id: 'history', label: 'Data History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activeTab, setActiveTab, open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#163a28] text-[#eef3ef] flex flex-col border-r border-[#224d37] transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#224d37]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#4d7c63] flex items-center justify-center">
              <Sprout className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold tracking-wide text-sm">SMART PLANT</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-[#a8c2b3] hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#224d37] text-white'
                    : 'text-[#b8cec1] hover:bg-[#1d4430] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-3.5 border-t border-[#224d37] text-xs text-[#9cb8a8]">
          <div>ESP32-WROOM-32</div>
          <div className="text-[#7da08d]">WMLTA PENS &bull; v1.0</div>
        </div>
      </aside>
    </>
  );
}
