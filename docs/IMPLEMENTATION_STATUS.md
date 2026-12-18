# Estado de implementación · LumaSense Motor M1

Rama local: `feature/lumasense-motor-m1`. No desplegado.

## Implementado como prototipo

- Interfaz React en `/lumasense` con tema claro/oscuro, selector de escenario,
  representación conceptual por componentes y FFT de señal sintética. Las
  hipótesis se eligen por escenario: **no hay clasificador ni diagnóstico real**.
- Cálculo cinemático ideal BPFO, BPFI, BSF y FTF con RPM marcada como medida y
  geometría completa. Supone pista exterior fija e interior giratoria, sin
  deslizamiento; no determina ni localiza un defecto.
- Simulador determinista, RMS temporal, FFT Hann y marcadores 1X–3X; unidades
  arbitrarias de vibración. No sustituye datos de un motor real.
- Firmware nuevo `lumasense-m1/`: solo estado serie, tareas y cola. No implementa
  adquisición ni medidas; no instalar en hardware.
- SQL experimental de aislamiento por empresa y recepción de corriente; no se ha
  ejecutado ni validado el RLS. No cubre todavía el esquema de vibración.
- Documentación de producto, electrónica, procesamiento, validación y prompt CAD.
- Adam.new generó una propuesta M1 con STEP, STL y planos en su tarea externa;
  los archivos no están en este repositorio ni han sido validados por el equipo.

## Pruebas ejecutadas

- `npm test -- --watchAll=false --runInBand src/lumasense`: 8 pruebas aprobadas.
- `npm run build`: compilación correcta.
- `pio run` en `lumasense-m1`: compilación correcta para `esp32dev`; no se cargó.
- Prueba local de la interfaz: cálculo ideal 96/144/72/12 Hz para geometría de
  ejemplo y 1800 RPM. No es validación de hardware.
- SQL y RLS no ejecutados; pruebas C++ host no ejecutadas por falta de compilador.

## Pendientes críticos

Lectura real IIS3DWB FIFO y temporización, DS18B20, RPM, corriente calibrada,
espectro de velocidad y envolvente, gestión de onda/SD/Wi-Fi, motor diagnóstico
multievidencia, línea base, clasificador, órdenes y su aprobación persistente,
alertas reales, usuarios y telemetría multiempresa verificados, copilot, datasets
y validación con instrumentación. El diseño CAD generado por Adam es preliminar
y debe verificarse independientemente: no autoriza fabricación o instalación.

No se han probado precisión, sensibilidad, especificidad, anticipación ni ahorro.
Los datos y reglas demo no se deben usar para decidir mantenimiento o seguridad.
