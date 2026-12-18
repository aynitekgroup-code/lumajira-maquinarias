// DEMO: valores y patrones arbitrarios sintéticos, no mediciones ni diagnóstico.
export const SCENARIOS = [
  'saludable', 'desbalance', 'desalineación', 'holgura',
  'rodamiento', 'temperatura', 'corriente', 'desconexión'
];

/**
 * Simula un bloque reproducible. Opciones: scenario, sampleRate (Hz), size,
 * rpm y seed (entero). Devuelve ejes x/y/z en unidades arbitrarias, temperatura
 * y corriente sintéticas, o null si hay desconexión. No modela un equipo real.
 */
export function simulateMotor({ scenario = 'saludable', sampleRate = 1024, size = 1024, rpm = 1800, seed = 1 } = {}) {
  if (!SCENARIOS.includes(scenario) || !Number.isFinite(sampleRate) || sampleRate <= 0 ||
      !Number.isInteger(size) || size < 1 || !Number.isFinite(rpm) || rpm <= 0 ||
      !Number.isInteger(seed)) {
    throw new RangeError('Opciones de simulación inválidas');
  }
  const base = { demo: true, scenario, sampleRate, rpm, disclaimer: 'DEMO sintética: hipótesis, no diagnóstico.' };
  if (scenario === 'desconexión') return { ...base, connected: false, axes: null, temperature: null, current: null };
  let state = seed >>> 0;
  const noise = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296 * 2 - 1;
  };
  const axes = { x: [], y: [], z: [] };
  const rotation = rpm / 60;
  for (let i = 0; i < size; i++) {
    const t = i / sampleRate;
    const phase = 2 * Math.PI * rotation * t;
    ['x', 'y', 'z'].forEach((axis, index) => {
      let value = 0.12 * Math.sin(phase + index * 0.7) + 0.025 * noise();
      if (scenario === 'desbalance') value += (index === 2 ? 0.15 : 0.8) * Math.sin(phase);
      if (scenario === 'desalineación') value += (index === 2 ? 0.7 : 0.35) * Math.sin(2 * phase);
      if (scenario === 'holgura') value += 0.3 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase);
      if (scenario === 'rodamiento') value += 0.2 * noise() + 0.25 * Math.sin(phase * 4.3);
      axes[axis].push(value);
    });
  }
  return {
    ...base, connected: true, axes,
    temperature: scenario === 'temperatura' ? 85 : 45,
    current: scenario === 'corriente' ? 12 : 5
  };
}
