# Arquitectura de hardware · LumaSense Motor M1

## Alcance y estado

Prototipo de monitoreo, sin salidas a contactores, PLC ni actuadores. La pinza
SCT-013-030 y el firmware Retrofit existentes solo ofrecen corriente no calibrada;
se han observado saturación y pérdidas. No están validados como sensor del M1.
El IIS3DWB y el DS18B20 no han sido conectados ni probados en este proyecto.

## Diagrama preliminar, no es un esquemático de fabricación

```text
Motor · carcasa rodamiento DE/NDE
    │ contacto mecánico rígido, camino corto
    └─ base metálica ── IIS3DWB ── SPI/FIFO/INT ─┐
    └─ contacto térmico ─ DS18B20 ─ 1-Wire ──────┤
Conductor único ─ SCT-013-030 ─ acondicionamiento ┤ ESP32
                                                  ├─ USB diagnóstico
Fuente regulada 5 V ─ protección y regulación ───┤
                                                  └─ Wi-Fi ─ nube
```

No asignar pines, resistencias de protección ni tensiones de módulos a partir
de este diagrama. Antes de conectar, obtener y cotejar las fichas de la revisión
exacta del sensor, módulo y ESP32, sus límites VDD/VDDIO y niveles lógicos. Un
módulo con regulador no implica que sus entradas acepten 5 V.

El sensor principal es el IIS3DWB; el SCT mide corriente de forma complementaria,
no energía eléctrica ni tres fases. El DS18B20 debe medir la superficie mediante
un contacto térmico validado y alejarse de fuentes de calor de la electrónica.
Considerar alimentación separada de tres hilos y pull-up a la tensión lógica
compatible, tras verificar las fichas. No usar circuitos energizados sin personal
calificado; el sensor y la fuente no sustituyen aislamiento certificado.

## Adquisición

La tasa nominal de 26,7 kHz en tres ejes implica al menos unos 160 kB/s para
ternas de 16 bits, sin etiquetas ni sobrecarga. FIFO, interrupciones, frecuencia
efectiva, desbordamientos, saturación y tiempo deben medirse con Wi-Fi activo.
Separar tareas no garantiza que no haya pérdidas. El tamaño real de FIFO, formato,
restricciones SPI y filtros deben comprobarse en la ficha ST antes del driver.

Estimar RAM para búferes simultáneos, FFT, pila y red con mediciones reales;
evaluar ESP32-S3 con PSRAM si el ESP32 disponible no cumple, considerando que
la PSRAM no garantiza por sí sola tiempo real. microSD es opcional y no sustituye
el seguimiento de pérdidas ni pruebas de integridad.

## Instalación y seguridad

Montar en alojamiento rígido de rodamiento, preferentemente DE; evitar ventilador,
partes móviles, caja de conexiones y aletas flexibles. No perforar el motor:
usar únicamente un punto existente autorizado o un adaptador magnético para
ensayos, cuya respuesta debe validarse. No prometer grado IP ni aptitud industrial.
Antes de conectar, desconectar, alimentar, abrir un puerto o programar, aislar
las cargas y asegurar la máquina; un ESP32 puede reiniciarse al abrir USB.

## Fuentes oficiales para cotejo

- [IIS3DWB · ST, hoja de datos](https://www.st.com/resource/en/datasheet/iis3dwb.pdf)
- [IIS3DWB · driver oficial ST](https://github.com/STMicroelectronics/iis3dwb-pid)
- [DS18B20 · Analog Devices, hoja de datos](https://www.analog.com/media/en/technical-documentation/data-sheets/ds18b20.pdf)

Las fichas PDF no pudieron cotejarse íntegramente durante la inspección inicial:
no se aprueba aún un esquemático ni conexión física.
