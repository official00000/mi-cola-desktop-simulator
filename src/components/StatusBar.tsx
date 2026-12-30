import { Battery, BatteryCharging, Bluetooth, BluetoothOff, Wifi, WifiOff } from 'lucide-react';
import { useBattery, useClock, useOnline } from '../lib/hooks';
import { useSettings } from '../lib/settings';

export function StatusBar() {
  const now = useClock();
  const battery = useBattery();
  const online = useOnline();
  const settings = useSettings();
  const connected = online === 'online' && settings.wifi;

  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const pct = Math.round(battery.level * 100);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[9999] flex h-8 items-center justify-between bg-black/40 px-4 text-xs text-white backdrop-blur">
      <div className="flex items-center gap-3 font-medium">
        <span className="flex items-center gap-1" title={`Battery ${pct}%`}>
          {battery.charging ? (
            <BatteryCharging size={15} className="text-emerald-400" />
          ) : (
            <Battery size={15} className={pct < 20 ? 'text-red-400' : 'text-white'} />
          )}
          {pct}%
        </span>
        <span className="flex items-center gap-1">
          {connected ? (
            <Wifi size={15} className="text-white" />
          ) : (
            <WifiOff size={15} className="text-red-400" />
          )}
          {connected ? 'Wi-Fi' : 'Offline'}
        </span>
        <span className="flex items-center gap-1">
          {settings.bluetooth ? (
            <Bluetooth size={15} className="text-sky-400" />
          ) : (
            <BluetoothOff size={15} className="text-neutral-500" />
          )}
          {settings.bluetooth ? 'On' : 'Off'}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span>{date}</span>
        <span className="font-semibold tabular-nums">{time}</span>
      </div>
    </div>
  );
}
