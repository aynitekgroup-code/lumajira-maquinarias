import React, { useMemo, useState } from 'react';
import './almacen.css';

const initialItems = [
  { id: 'REP-001', name: 'Rodamiento 6205-2RS', detail: 'SKF · Repuesto mecánico', category: 'Repuestos', location: 'A-01-03', stock: 4, minimum: 6, unit: 'unid.' },
  { id: 'REP-002', name: 'Correa industrial A-42', detail: 'Transmisión · Repuesto mecánico', category: 'Repuestos', location: 'A-02-01', stock: 12, minimum: 5, unit: 'unid.' },
  { id: 'INS-001', name: 'Lubricante multipropósito', detail: 'Presentación de 1 litro', category: 'Insumos', location: 'B-01-02', stock: 3, minimum: 4, unit: 'litros' },
  { id: 'MAT-001', name: 'Resina de polipropileno', detail: 'Materia prima · Saco', category: 'Materia prima', location: 'C-03-01', stock: 28, minimum: 10, unit: 'sacos' },
  { id: 'SEG-001', name: 'Guantes de protección', detail: 'Seguridad industrial · Par', category: 'Seguridad', location: 'B-02-04', stock: 18, minimum: 8, unit: 'pares' },
];

export default function Almacen() {
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [lowOnly, setLowOnly] = useState(false);
  const [movement, setMovement] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState('');
  const lowCount = items.filter(item => item.stock <= item.minimum).length;
  const filtered = useMemo(() => items.filter(item => {
    const text = `${item.id} ${item.name} ${item.category} ${item.location}`.toLocaleLowerCase('es');
    return text.includes(search.trim().toLocaleLowerCase('es')) &&
      (category === 'Todos' || item.category === category) && (!lowOnly || item.stock <= item.minimum);
  }), [items, search, category, lowOnly]);

  function openMovement(item, type) {
    setMovement({ item, type });
    setQuantity('1');
    setError('');
    setNotice('');
  }

  function saveMovement(event) {
    event.preventDefault();
    const amount = Number(quantity);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError('Ingresa una cantidad entera mayor que cero.');
      return;
    }
    if (movement.type === 'Salida' && amount > movement.item.stock) {
      setError('La cantidad supera el stock disponible en esta demo.');
      return;
    }
    const delta = movement.type === 'Entrada' ? amount : -amount;
    setItems(current => current.map(item => item.id === movement.item.id ? { ...item, stock: item.stock + delta } : item));
    setHistory(current => [{ id: `${Date.now()}-${movement.item.id}`, name: movement.item.name, type: movement.type, amount, unit: movement.item.unit }, ...current]);
    setNotice(`${movement.type} demo registrada para ${movement.item.name}.`);
    setMovement(null);
  }

  return <div className="warehouse">
    <aside className="warehouse-side">
      <a className="warehouse-brand" href="/"><span>✳</span><div><strong>LumaControl</strong><small>INTELIGENCIA INDUSTRIAL</small></div></a>
      <div className="warehouse-nav-label">ESPACIO DE TRABAJO</div>
      <nav aria-label="Navegación principal"><a href="/almacen" aria-current="page"><span>▦</span> Almacén <b>↗</b></a><a href="/lumasense"><span>◈</span> LumaSense <b>↗</b></a><a href="/"><span>⌂</span> Inicio <b>↗</b></a></nav>
      <div className="warehouse-side-note"><i /> <div><strong>Entorno de demostración</strong><small>Sin conexión a inventario real</small></div></div>
    </aside>
    <main className="warehouse-main">
      <header className="warehouse-header"><div><div className="warehouse-breadcrumb">LUMACONTROL <span>/</span> OPERACIONES</div><strong>Gestión de almacén</strong></div><div className="warehouse-header-right"><span className="warehouse-demo-pill">● DEMO</span><span className="warehouse-avatar">LC</span></div></header>
      <div className="warehouse-content">
        <div className="warehouse-banner"><span>✳</span><div><strong>Estás viendo una demostración</strong><p>Datos ficticios. Los cambios solo duran mientras esta página esté abierta; no se guardan ni afectan un almacén real.</p></div><span className="warehouse-banner-tag">DATOS DEMO</span></div>
        <div className="warehouse-intro"><div><div className="warehouse-eyebrow">CONTROL DE INVENTARIO <span>✳</span></div><h1>Tu almacén,<br /><em>bajo control.</em></h1><p>Consulta tus existencias y experimenta con movimientos de ejemplo en un solo lugar.</p></div><div className="warehouse-intro-mark" aria-hidden="true"><span>▦</span><small>VISIBILIDAD PARA<br />TU OPERACIÓN</small></div></div>
        <section className="warehouse-stats" aria-label="Resumen de inventario demo">
          <div><span className="warehouse-stat-icon">▦</span><small>PRODUCTOS REGISTRADOS</small><strong>{items.length.toString().padStart(2, '0')}</strong><p>Artículos de ejemplo</p></div>
          <div><span className="warehouse-stat-icon amber">◷</span><small>STOCK BAJO O EN MÍNIMO</small><strong>{lowCount.toString().padStart(2, '0')}</strong><p>Artículos por revisar</p></div>
          <div><span className="warehouse-stat-icon blue">⇄</span><small>MOVIMIENTOS DE PRUEBA</small><strong>{history.length.toString().padStart(2, '0')}</strong><p>Durante esta sesión</p></div>
        </section>
        <section className="warehouse-panel">
          <div className="warehouse-panel-head"><div><div className="warehouse-eyebrow">INVENTARIO / VISTA GENERAL</div><h2>Productos en almacén <span>↗</span></h2><p>Explora los artículos y registra movimientos de prueba.</p></div><span className="warehouse-count">{filtered.length} artículos</span></div>
          <div className="warehouse-toolbar"><label className="warehouse-search"><span aria-hidden="true">⌕</span><span className="warehouse-sr">Buscar producto</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar producto, código o ubicación..." /></label><label className="warehouse-sr" htmlFor="warehouse-category">Categoría</label><select id="warehouse-category" value={category} onChange={e => setCategory(e.target.value)}><option>Todos</option><option>Repuestos</option><option>Insumos</option><option>Materia prima</option><option>Seguridad</option></select><button className={lowOnly ? 'warehouse-filter active' : 'warehouse-filter'} onClick={() => setLowOnly(!lowOnly)} aria-pressed={lowOnly}>◉ <span>Solo stock bajo</span></button></div>
          <div className="warehouse-table-wrap"><table><thead><tr><th>PRODUCTO</th><th>CATEGORÍA</th><th>UBICACIÓN</th><th>STOCK / MÍNIMO</th><th>ESTADO</th><th>ACCIÓN DEMO</th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><div className="warehouse-product"><span className="warehouse-product-icon">◫</span><div><strong>{item.name}</strong><small>{item.id} · {item.detail}</small></div></div></td><td>{item.category}</td><td><span className="warehouse-location">⌑ {item.location}</span></td><td><b className="warehouse-stock">{item.stock}</b> <small>{item.unit} / {item.minimum} mín.</small></td><td><span className={`warehouse-status ${item.stock <= item.minimum ? 'low' : 'ok'}`}>● {item.stock <= item.minimum ? 'Revisar' : 'Disponible'}</span></td><td><div className="warehouse-row-actions"><button onClick={() => openMovement(item, 'Entrada')}>+ Entrada</button><button onClick={() => openMovement(item, 'Salida')}>− Salida</button></div></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="warehouse-empty">No se encontraron artículos para estos filtros.</div>}</div>
          <div className="warehouse-panel-footer"><span>Mostrando {filtered.length} de {items.length} productos demo</span><span>✳ Datos de demostración</span></div>
        </section>
        <section className="warehouse-activity"><div><div className="warehouse-eyebrow">TRAZABILIDAD DE EJEMPLO</div><h2>Actividad de la sesión</h2><p>Movimientos temporales realizados en esta demostración.</p></div>{history.length ? <ul>{history.slice(0, 4).map(entry => <li key={entry.id}><span className={entry.type === 'Entrada' ? 'activity-in' : 'activity-out'}>{entry.type === 'Entrada' ? '↗' : '↘'}</span><div><strong>{entry.type} · {entry.name}</strong><small>Movimiento demo · solo esta sesión</small></div><b>{entry.type === 'Entrada' ? '+' : '−'}{entry.amount} {entry.unit}</b></li>)}</ul> : <div className="warehouse-activity-empty"><span>⇄</span><div><strong>Aún no hay movimientos</strong><small>Prueba una entrada o salida en la tabla.</small></div></div>}</section>
        {notice && <p className="warehouse-notice" role="status">{notice}</p>}
        <footer className="warehouse-footer"><span>✳ LumaControl <i> / </i> Almacén industrial</span><span>Hecho para mantener tu operación en movimiento.</span></footer>
      </div>
    </main>
    {movement && <div className="warehouse-modal-backdrop"><section className="warehouse-modal" role="dialog" aria-modal="true" aria-labelledby="movement-title"><div className="warehouse-modal-head"><div><div className="warehouse-eyebrow">MOVIMIENTO DE PRUEBA</div><h2 id="movement-title">{movement.type} de inventario</h2></div><button aria-label="Cerrar" onClick={() => setMovement(null)}>×</button></div><p><strong>{movement.item.name}</strong><br />Stock demo disponible: {movement.item.stock} {movement.item.unit}</p><form onSubmit={saveMovement}><label htmlFor="movement-quantity">Cantidad ({movement.item.unit})</label><input id="movement-quantity" type="number" min="1" step="1" value={quantity} onChange={e => setQuantity(e.target.value)} autoFocus required />{error && <p className="warehouse-error" role="alert">{error}</p>}<p className="warehouse-modal-note">Este movimiento no se guarda ni modifica datos reales.</p><div><button type="button" className="warehouse-cancel" onClick={() => setMovement(null)}>Cancelar</button><button type="submit" className="warehouse-submit">Registrar {movement.type.toLowerCase()} demo ↗</button></div></form></section></div>}
  </div>;
}
