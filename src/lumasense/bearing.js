/**
 * Frecuencias cinemáticas ideales de un rodamiento con pista exterior fija y
 * pista interior giratoria. No modela deslizamiento ni acredita una falla.
 * Las dimensiones deben estar en la misma unidad y la velocidad ser medida.
 */
export function bearingFrequencies({ rpm, rpmSource, rollingElements, ballDiameter, pitchDiameter, contactAngleDeg } = {}) {
  const missing = [];
  if (!Number.isFinite(rpm) || rpm <= 0 || rpmSource !== 'measured') missing.push('RPM medida');
  if (!Number.isInteger(rollingElements) || rollingElements < 3) missing.push('número de elementos rodantes');
  if (!Number.isFinite(ballDiameter) || ballDiameter <= 0) missing.push('diámetro de elemento rodante');
  if (!Number.isFinite(pitchDiameter) || pitchDiameter <= 0) missing.push('diámetro de paso');
  if (!Number.isFinite(contactAngleDeg) || contactAngleDeg < 0 || contactAngleDeg >= 90) missing.push('ángulo de contacto');
  if (Number.isFinite(ballDiameter) && Number.isFinite(pitchDiameter) && ballDiameter >= pitchDiameter) {
    missing.push('geometría válida: diámetro del elemento menor al diámetro de paso');
  }
  if (missing.length) return { status: 'insufficient_data', frequenciesHz: null, missing };

  const shaft = rpm / 60;
  const ratio = ballDiameter / pitchDiameter;
  const projected = ratio * Math.cos(contactAngleDeg * Math.PI / 180);
  return {
    status: 'theoretical',
    assumptions: 'Pista exterior fija, interior giratoria; sin deslizamiento. No es diagnóstico.',
    frequenciesHz: {
      shaft,
      bpfo: rollingElements * shaft * (1 - projected) / 2,
      bpfi: rollingElements * shaft * (1 + projected) / 2,
      bsf: shaft * (1 - projected * projected) / (2 * ratio),
      ftf: shaft * (1 - projected) / 2,
    },
    missing: [],
  };
}
