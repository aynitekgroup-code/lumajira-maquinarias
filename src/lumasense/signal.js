// DEMO: procesamiento de señales sintéticas; los marcadores son hipótesis, no diagnóstico.

/** RMS sin eliminar la componente continua. Devuelve null para una señal vacía. */
export function rms(samples) {
  if (!samples.length) return null;
  return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
}

/**
 * Espectro unilateral de amplitud pico con ventana Hann periódica y FFT radix-2.
 * Retorna [{ frequency, amplitude }], incluyendo DC y Nyquist, en Hz.
 * Las muestras deben ser finitas y su cantidad una potencia de dos >= 4.
 */
export function fftHann(samples, sampleRate) {
  const n = samples.length;
  if (n < 4 || !Number.isInteger(Math.log2(n)) || !Number.isFinite(sampleRate) || sampleRate <= 0 ||
      !Array.from(samples).every(Number.isFinite)) {
    throw new RangeError('Se requieren muestras finitas, tamaño potencia de dos >= 4 y frecuencia positiva');
  }
  const real = Array.from(samples, (value, i) => value * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)));
  const imaginary = new Array(n).fill(0);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < size / 2; k++) {
        const angle = -2 * Math.PI * k / size;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const odd = start + k + size / 2;
        const even = start + k;
        const tr = cos * real[odd] - sin * imaginary[odd];
        const ti = sin * real[odd] + cos * imaginary[odd];
        real[odd] = real[even] - tr;
        imaginary[odd] = imaginary[even] - ti;
        real[even] += tr;
        imaginary[even] += ti;
      }
    }
  }
  return Array.from({ length: n / 2 + 1 }, (_, i) => ({
    frequency: i * sampleRate / n,
    amplitude: Math.hypot(real[i], imaginary[i]) * (i === 0 || i === n / 2 ? 2 : 4) / n
  }));
}

/**
 * Marcadores geométricos 1X/2X/3X de velocidad de giro, no clasificación.
 * Fuera de Nyquist se omiten; amplitude corresponde al bin más cercano.
 */
export function harmonicMarkers(spectrum, rpm) {
  if (!Number.isFinite(rpm) || rpm <= 0 || spectrum.length < 2) return [];
  const spacing = spectrum[1].frequency - spectrum[0].frequency;
  if (!(spacing > 0)) return [];
  return [1, 2, 3].map(order => {
    const frequency = order * rpm / 60;
    if (frequency > spectrum[spectrum.length - 1].frequency) return null;
    const bin = spectrum[Math.round(frequency / spacing)];
    return { label: `${order}X`, frequency, binFrequency: bin.frequency, amplitude: bin.amplitude };
  }).filter(Boolean);
}

/** Analiza una señal con RMS temporal, espectro y marcadores orientativos. */
export function analyzeSignal(samples, sampleRate, rpm) {
  const spectrum = fftHann(samples, sampleRate);
  return { rms: rms(samples), spectrum, markers: harmonicMarkers(spectrum, rpm), disclaimer: 'DEMO: hipótesis orientativas, no diagnóstico.' };
}
