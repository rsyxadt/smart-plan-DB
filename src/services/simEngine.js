import { CONFIG } from '../config';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Mesin simulasi yang meniru perilaku firmware v2:
 * - hukum kendali histeresis yang sama (sp_low / sp_high, jeda OFF, batas runtime)
 * - bentuk frame telemetry identik, sehingga App.jsx punya satu jalur data
 * Dipakai sebagai fallback demo bila broker/hardware tidak tersedia.
 */
export function createSimEngine({ onFrame, onAck, onLog }) {
  let timer = null;
  let seq = 0;
  let soil = 28.0;
  let temp = 29.4;
  let hum = 65.0;
  let distance = 18.5;
  let pump = false;
  let buzzer = false;
  let mode = 'AUTO';
  let spLow = CONFIG.setpoint.low;
  let spHigh = CONFIG.setpoint.high;
  let pumpStart = 0;
  let lastOff = 0;
  let cycle = 0;
  let ackCount = 0;

  const ack = (cmd, status, extra = {}) => {
    ackCount += 1;
    // Tunda balasan 30–70 ms agar panel ACK menampilkan latency yang realistis.
    setTimeout(() => {
      onAck?.({
        type: status === 'ok' ? 'ack_cmd' : 'error_cmd',
        cmd,
        status,
        pump: pump ? 1 : 0,
        buzzer: buzzer ? 1 : 0,
        mode,
        ...extra,
      });
    }, 30 + Math.random() * 40);
  };

  function step() {
    const now = Date.now();

    // Dinamika tanah: pompa menaikkan, penguapan menurunkan.
    soil = clamp(soil + (pump ? 1.8 : -0.12) + (Math.random() - 0.5) * 0.15, 5, 95);
    temp = clamp(temp + (Math.random() - 0.5) * 0.2, 20, 40);
    hum = clamp(hum + (Math.random() - 0.5) * 0.4, 30, 95);
    distance = clamp(distance + (Math.random() - 0.5) * 0.15, 5, 60);

    // Hukum kendali — identik dengan firmware.
    if (mode === 'AUTO') {
      if (!pump && soil < spLow && now - lastOff > CONFIG.minOffSec * 1000) {
        pump = true;
        pumpStart = now;
        cycle += 1;
        onLog?.(`AUTO: soil ${soil.toFixed(1)}% < ${spLow}% — pompa ON`, 'action');
      } else if (pump && (soil >= spHigh || now - pumpStart > CONFIG.pumpMaxRuntimeSec * 1000)) {
        pump = false;
        lastOff = now;
        onLog?.(`AUTO: soil ${soil.toFixed(1)}% >= ${spHigh}% — pompa OFF`, 'action');
      }
    }
    buzzer = soil < spLow && !pump;

    const soilStatus = soil < spLow ? 'KERING' : soil >= spHigh ? 'BASAH' : 'NORMAL';
    seq += 1;

    onFrame({
      seq,
      soil_pct: Number(soil.toFixed(1)),
      soil_adc: Math.round(3200 - (soil / 100) * 1800),
      soil_status: soilStatus,
      temp_c: Number(temp.toFixed(1)),
      hum_pct: Number(hum.toFixed(1)),
      distance_cm: Number(distance.toFixed(1)),
      pump,
      buzzer,
      mode,
      sp_low: spLow,
      sp_high: spHigh,
      cycle,
      rssi: -58 + Math.round((Math.random() - 0.5) * 6),
      uptime_ms: now % 100000000,
      source: 'sim',
    });
  }

  function handleCommand(raw) {
    const [head, arg] = raw.split('=');
    const cmd = head.trim().toUpperCase();

    if (cmd === 'PUMP') {
      const value = (arg || '').trim().toUpperCase();
      if (value.startsWith('ON')) {
        mode = 'MANUAL';
        pump = true;
        pumpStart = Date.now();
        cycle += 1;
        ack(raw, 'ok');
      } else if (value === 'OFF') {
        pump = false;
        lastOff = Date.now();
        ack(raw, 'ok');
      } else {
        ack(raw, 'error', { message: 'invalid_value' });
      }
      return;
    }

    if (cmd === 'MODE') {
      const value = (arg || '').trim().toUpperCase();
      if (value === 'AUTO' || value === 'MANUAL') {
        mode = value;
        if (mode === 'MANUAL') pump = false;
        ack(raw, 'ok');
      } else {
        ack(raw, 'error', { message: 'invalid_mode' });
      }
      return;
    }

    if (cmd === 'SETPOINT') {
      const parts = (arg || '').split(',').map((n) => Number(n));
      if (parts.length === 2 && parts.every((n) => Number.isFinite(n)) && parts[0] < parts[1]) {
        spLow = clamp(parts[0], 5, 90);
        spHigh = clamp(parts[1], spLow + 1, 95);
        ack(raw, 'ok');
      } else {
        ack(raw, 'error', { message: 'invalid_setpoint' });
      }
      return;
    }

    if (cmd === 'BUZZER') {
      buzzer = (arg || '').trim().toUpperCase() === 'ON';
      ack(raw, 'ok');
      return;
    }

    if (cmd === 'ACTUATORS') {
      ack(raw, 'ok');
      return;
    }

    ack(raw, 'error', { message: 'unknown_command' });
  }

  return {
    start() {
      if (timer) return;
      step();
      timer = setInterval(step, 2000);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
    command: handleCommand,
    getAckCount: () => ackCount,
  };
}
