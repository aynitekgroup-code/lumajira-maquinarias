import React, { useMemo, useState } from 'react';
import { SCENARIOS, simulateMotor } from './simulator';
import { analyzeSignal } from './signal';
import { bearingFrequencies } from './bearing';
import './motor-m1.css';

const sections = [
  ['diagnosis', '◇', 'Fault Diagnosis'],
  ['twin', '◫', 'Gemelo digital'],
  ['trends', '⌁', 'Señales y FFT'],
  ['alerts', '△', 'Alertas'],
  ['settings', '⚙', 'Configuración'],
];
const components = [
  ['rotor', 'Rotor'], ['bearing', 'Rodamientos'], ['shaft', 'Eje y acoplamiento'],
  ['housing', 'Carcasa y soportes'], ['electrical', 'Sistema eléctrico'],
];
const hypotheses = {
  saludable: 'Patrón de referencia simulado; no se plantea una falla específica.',
  desbalance: 'Posible desbalance del rotor.',
  desalineación: 'Posible desalineación del eje o acoplamiento.',
  holgura: 'Posible holgura mecánica en soportes o uniones.',
  rodamiento: 'Posible anomalía en rodamiento.',
  temperatura: 'Posible condición térmica elevada.',
  corriente: 'Posible condición eléctrica anómala.',
};
const relevant = {
  desbalance: ['rotor'], desalineación: ['shaft'], holgura: ['housing', 'shaft'],
  rodamiento: ['bearing'], temperatura: ['bearing', 'electrical', 'housing'],
  corriente: ['electrical'],
};

function Plot({ values, color = '#b6f36f', label, start, end }) {
  if (!values.length) return <div className="m1-empty">Sin muestras suficientes para graficar.</div>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || 1;
  const coords = values.map((value, i) => `${values.length === 1 ? 50 : i / (values.length - 1) * 100},${85 - (value - min) / spread * 65}`).join(' ');
  return <div className="m1-chart"><div className="m1-chart-range"><span>{max.toFixed(2)}</span><span>{min.toFixed(2)}</span></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}><path d="M0 20H100 M0 52H100 M0 85H100" className="m1-gridline" /><polyline points={coords} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg><div className="m1-chart-labels"><span>{start}</span><span>{end}</span></div></div>;
}

function Twin({ component, setComponent }) {
  const [bearing, setBearing] = useState({ rpm: '', rollingElements: '', ballDiameter: '', pitchDiameter: '', contactAngleDeg: '' });
  const [rpmSource, setRpmSource] = useState('unknown');
  const fields = [['rpm', 'RPM'], ['rollingElements', 'Elementos rodantes'], ['ballDiameter', 'Diámetro del elemento (mm)'], ['pitchDiameter', 'Diámetro de paso (mm)'], ['contactAngleDeg', 'Ángulo de contacto (°)']];
  const numeric = Object.fromEntries(Object.entries(bearing).map(([key, value]) => [key, value === '' ? null : Number(value)]));
  const calculated = bearingFrequencies({ ...numeric, rpmSource });
  return <section className="m1-panel m1-twin"><div className="m1-kicker">GEMELO DIGITAL · ESQUEMA DEMO</div><h3>Explora el motor M1</h3><p>Selecciona un componente para consultar la hipótesis correspondiente.</p><div className="m1-motor" aria-label="Componentes del motor">
    {components.map(([id, label], i) => <button type="button" key={id} className={`m1-part m1-part-${i} ${component === id ? 'is-selected' : ''}`} onClick={() => setComponent(id)} aria-pressed={component === id}><span>{String(i + 1).padStart(2, '0')}</span>{label}</button>)}
  </div><p className="m1-twin-note">Representación conceptual, no un modelo físico ni un estado real.</p>
  <div className="m1-controls">
    <label>Origen de RPM<select value={rpmSource} onChange={e => setRpmSource(e.target.value)}><option value="unknown">Desconocido</option><option value="nominal">Nominal</option><option value="measured">Medida</option></select></label>
    {fields.map(([key, label]) => <label key={key}>{label}<input type="number" value={bearing[key]} onChange={e => setBearing({ ...bearing, [key]: e.target.value })} /></label>)}
  </div>
  {calculated.status === 'theoretical'
    ? <p>Frecuencias ideales: {['bpfo', 'bpfi', 'bsf', 'ftf'].map(key => `${key.toUpperCase()} ${calculated.frequenciesHz[key].toFixed(2)} Hz`).join(' · ')}. Pista exterior fija; sin deslizamiento. No es diagnóstico.</p>
    : <p>No se calculan frecuencias: faltan o son inválidos {calculated.missing.join(', ')}.</p>}
  <p className="m1-twin-note">Parámetros temporales en este navegador; no se guardan ni identifican el rodamiento real.</p></section>;
}

/**
 * data opcional: array de historial ilustrativo { time, temperature, current, rpm }.
 * La señal de vibración, FFT e hipótesis provienen siempre del simulador DEMO.
 */
export default function MotorM1({ data }) {
  const [section, setSection] = useState('diagnosis');
  const [theme, setTheme] = useState('dark');
  const [source, setSource] = useState('demo');
  const [scenario, setScenario] = useState('desbalance');
  const [component, setComponent] = useState('rotor');
  const [axis, setAxis] = useState('x');
  const [view, setView] = useState('fft');
  const simulated = useMemo(() => simulateMotor({ scenario }), [scenario]);
  const analysis = useMemo(() => simulated.connected && simulated.axes && simulated.axes[axis] && simulated.axes[axis].length >= 4 ? analyzeSignal(simulated.axes[axis], simulated.sampleRate, simulated.rpm) : null, [simulated, axis]);
  const relevantComponent = scenario === 'saludable' || (relevant[scenario] || []).includes(component);
  const hypothesis = !analysis ? 'Abstención: datos insuficientes para plantear una hipótesis.' : relevantComponent ? hypotheses[scenario] : 'Sin hipótesis específica para este componente en el escenario seleccionado.';
  const currentComponent = components.find(item => item[0] === component)[1];
  const selected = sections.find(item => item[0] === section)[2];
  const spectrum = analysis ? analysis.spectrum.filter(point => point.frequency <= 200) : [];
  const latest = Array.isArray(data) && data.length ? data[data.length - 1] : null;

  return <div className={`m1 m1--${theme}`}>
    <aside className="m1-sidebar"><div className="m1-brand"><span className="m1-brand-icon">✳</span><div><strong>LumaSense</strong><small>BY LUMACONTROL</small></div></div><div className="m1-nav-label">MONITOREO</div><nav className="m1-nav" aria-label="Menú de LumaSense">{sections.map(([id, icon, label]) => <button type="button" key={id} className={section === id ? 'is-active' : ''} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}><span aria-hidden="true">{icon}</span>{label}</button>)}</nav><div className="m1-side-bottom"><span className="m1-dot" /> Modo demostración <small>Datos sintéticos</small></div></aside>
    <main className="m1-main"><header className="m1-header"><div><span className="m1-breadcrumb">LUMASENSE / MOTOR M1</span><h1>{selected}</h1></div><button className="m1-theme" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Activar tema ${theme === 'dark' ? 'claro' : 'oscuro'}`}>{theme === 'dark' ? '☀' : '☾'} <span>Tema {theme === 'dark' ? 'claro' : 'oscuro'}</span></button></header>
      <div className="m1-content"><div className="m1-demo-banner"><span>✳</span><div><strong>Demostración · no es un diagnóstico</strong><p>Señales sintéticas e hipótesis ilustrativas. No hay un motor real conectado.</p></div><b>DEMO</b></div>
        <div className="m1-page-heading"><div><div className="m1-kicker">FAULT DIAGNOSIS / ACTIVO DEMO</div><h2>Motor M1 <span>↗</span></h2><p>Explora hipótesis y evidencia simulada por componente.</p></div><div className="m1-controls"><label>Fuente de datos<select value={source} onChange={e => setSource(e.target.value)}><option value="demo">Datos demo</option><option value="real">Datos reales</option></select></label>{source === 'demo' && <label>Escenario demo<select value={scenario} onChange={e => setScenario(e.target.value)}>{SCENARIOS.map(item => <option key={item} value={item}>{item}</option>)}</select></label>}</div></div>
        {source === 'real' ? <div className="m1-panel m1-disconnected"><span>◌</span><h3>Equipo real no conectado</h3><p>No se reciben mediciones reales. No hay diagnóstico ni aprobación técnica disponible.</p><button type="button" onClick={() => setSource('demo')}>Volver a datos demo</button></div> : <>
          {(section === 'diagnosis' || section === 'twin') && <div className="m1-diagnosis-layout"><Twin component={component} setComponent={setComponent} /><section className="m1-panel m1-diagnosis"><div className="m1-kicker">FAULT DIAGNOSIS · DEMO</div><h3>{currentComponent}</h3><span className="m1-badge">{analysis ? 'HIPÓTESIS ILUSTRATIVA' : 'ABSTENCIÓN'}</span><h4>{hypothesis}</h4><p>Hipótesis asociada al escenario elegido, no clasificación automática ni diagnóstico confirmado.</p><div className="m1-evidence"><strong>Evidencia sintética · eje {axis.toUpperCase()}</strong>{analysis ? <><p>RMS temporal: {analysis.rms.toFixed(3)} unidades arbitrarias. Giro simulado: {simulated.rpm} RPM.</p><p>FFT Hann: {analysis.markers.map(marker => `${marker.label} ${marker.binFrequency.toFixed(1)} Hz (${marker.amplitude.toFixed(3)} u.a.)`).join(' · ')}.</p><p>Temperatura sintética: {simulated.temperature} °C · corriente sintética: {simulated.current} A.</p></> : <p>No hay señal disponible en este escenario. Se requieren datos suficientes antes de formular una hipótesis.</p>}</div><div className="m1-safety"><strong>Repuesto: no determinado</strong><p>No se dispone de identificación ni catálogo verificado. No se recomienda ningún repuesto específico.</p><strong>Aprobación técnica: no conectada</strong><p>La validación por personal cualificado no está implementada. No ejecutar acciones basadas en esta demo.</p></div></section></div>}
          {section === 'trends' && <section className="m1-panel m1-chart-panel"><div className="m1-panel-head"><div><span className="m1-kicker">PROCESAMIENTO DE SEÑALES · DEMO</span><h3>Señal y espectro</h3><p>Señales sintéticas en unidades arbitrarias; no son velocidad de vibración en mm/s.</p></div><div className="m1-controls"><label>Eje<select value={axis} onChange={e => setAxis(e.target.value)}><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></label><label>Vista<select value={view} onChange={e => setView(e.target.value)}><option value="fft">FFT Hann</option><option value="time">Señal temporal</option></select></label></div></div>{analysis ? <><div className="m1-legend"><span /> {view === 'fft' ? 'Amplitud espectral' : 'Amplitud temporal'} · u.a. · eje {axis.toUpperCase()}</div><Plot values={view === 'fft' ? spectrum.map(point => point.amplitude) : simulated.axes[axis].slice(0, 256)} label={view === 'fft' ? 'FFT demo hasta 200 Hz' : 'Señal temporal demo'} start={view === 'fft' ? '0 Hz' : '0 s'} end={view === 'fft' ? '200 Hz' : `${(255 / simulated.sampleRate).toFixed(2)} s`} /><p>RMS: {analysis.rms.toFixed(3)} u.a. · {analysis.markers.map(marker => `${marker.label}: ${marker.binFrequency.toFixed(1)} Hz`).join(' · ')}. Marcadores orientativos, no diagnóstico.</p></> : <div className="m1-empty">Datos insuficientes: señal demo desconectada. No se calcula FFT.</div>}{latest && <p className="m1-external">Última muestra de historial demo proporcionado: {latest.time || 'sin hora'}{latest.temperature != null ? ` · ${latest.temperature} °C` : ''}{latest.current != null ? ` · ${latest.current} A` : ''}{latest.rpm != null ? ` · ${latest.rpm} RPM` : ''}. Este historial no alimenta la FFT ni la hipótesis.</p>}</section>}
          {section === 'alerts' && <div className="m1-panel m1-info"><h3>Alertas</h3><p>No hay alertas reales disponibles: el equipo no está conectado. Los escenarios demo no generan eventos operativos.</p></div>}
          {section === 'settings' && <div className="m1-panel m1-info"><h3>Configuración</h3><p>La conexión de sensores, umbrales y aprobación técnica no están implementadas. El tema y la selección de escenario solo afectan esta vista.</p></div>}
          <div className="m1-footnote"><span>ⓘ</span> DEMO exclusivamente ilustrativa. No usar para decisiones de mantenimiento, seguridad o compra.</div>
        </>}
      </div></main>
  </div>;
}
