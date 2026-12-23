# LumaRetrofit Mini — fase 1 experimental

Convertimos corriente eléctrica en inteligencia productiva.

Esta carpeta es independiente de la aplicación existente. Contiene un primer
firmware de adquisición experimental; **no es un producto industrial validado**.
Ofrece USB y envío Wi-Fi, pero no clasifica estados ni ciclos de producción.

## Precaución: placa existente en COM5

Durante la inspección, el firmware anterior informó que controla motores y se
reinició al abrir el puerto serie. Abrir el puerto o programar puede provocar
un reinicio. Aislar físicamente cargas y asegurar la máquina antes de conectar,
desconectar, abrir el monitor o realizar mediciones. Programar reemplaza el
firmware instalado.

## Circuito y límites

La versión preparada supone un SCT-013 de **50 A / 1 V RMS**, tal como aparece
en el esquema facilitado. Verificar la etiqueta del sensor físico y su hoja de
datos: otras variantes entregan corriente y necesitan acondicionamiento diferente.
La polarización de 1,65 V no basta por sí sola para garantizar seguridad o
precisión. A 50 A sinusoidales,
1 V RMS implica aproximadamente 1,414 V de pico: la entrada oscilaría entre
0,236 y 3,064 V antes de tolerancias y transitorios; el rango efectivo y
linealidad del ADC pueden ser menores. Los avisos por riel no detectan toda
la no linealidad ni todos los recortes.

Revisar con personal calificado esquema completo, aislamiento, categoría y
límites del sensor, protección, polaridad del condensador y puesta a tierra.
No trabajar en tableros energizados sin personal autorizado. La pinza rodea
**un solo conductor**, no todo el cable de ida y retorno. El USB no sustituye
el aislamiento adecuado. Nunca abrir el secundario de un transformador de
corriente de salida de corriente con el primario energizado.

## Compilación, sin cargar a la placa

Desde esta carpeta: `pio run`. El código fuente está en `firmware/src`; el
directorio está configurado en `platformio.ini`. Tras asegurar la instalación,
`pio run -t upload` reemplaza el firmware de la placa. El monitor serie usa
115200 baudios y emite JSON por línea.
La salida reporta tiempo transcurrido desde arranque, no fecha real.

La medición usa una ventana de 800 muestras nominales de 4 kHz, elimina DC
por varianza, calcula RMS y filtra los valores entre ventanas. Si se retrasan
muestras se informa `missed_samples`; una ventana con retrasos puede tener
duración superior a 200 ms. Esta versión propuesta lee solo GPIO34: toma una
conversión ADC por muestra y convierte ese mismo valor a milivoltios usando
caracterización del ADC calculada al iniciar. No lee GPIO35. El factor 50 A/V
solo es nominal para el modelo de 50 A / 1 V RMS sin atenuación adicional y
con una vuelta primaria; no es una calibración.
`rms_a_unverified` y el filtrado no deben usarse como datos comerciales ni
para decisiones de seguridad hasta validar con una referencia y diferentes
cargas. No se afirma detección de ciclos ni estados a partir de esta medición.

## Envío Wi‑Fi y guardado en Supabase

El firmware actual (`firmware/src/main.cpp`) mantiene la salida JSON por USB
para diagnóstico y, además, agrupa lecturas para enviarlas por Wi‑Fi a Supabase
en lotes de hasta 60 ventanas. La tarea de red corre en el núcleo 0 para reducir
la interferencia con la adquisición del núcleo 1. Sigue siendo experimental, sin calibrar y
sin control de actuadores.

Requisitos:

- Red Wi‑Fi de **2,4 GHz** (el ESP32 clásico no ve redes de 5 GHz).
- `firmware/src/secrets.h` local, excluido de Git, con SSID, contraseña, URL de
  Supabase, clave pública `sb_publishable_...`, ID del dispositivo, token del
  dispositivo y certificado raíz TLS. Usar `secrets.example.h` como plantilla;
  nunca subir `secrets.h` ni el token.
- Aplicar `supabase/sensor_wifi.sql` en el editor SQL del proyecto
  Lumajiracontrol. Crea `sensor_devices` (solo guarda el hash SHA‑256 del token),
  agrega `device_id`, permite `source = 'wifi'` y crea la función
  `sensor_ingest`, invocable con la clave pública y autenticada por token.
- Compilar con `pio run` y cargar con `pio run -t upload`. La primera carga
  reemplaza el firmware anterior y reinicia la placa.

La plataforma `/sensor` sigue mostrando el modo USB local; las filas Wi‑Fi
quedan en `sensor_telemetry` con `source = 'wifi'` y `device_id` del equipo.
El envío usa HTTPS con verificación de certificado y reintenta lotes fallidos
hasta llenar la cola de 240 ventanas en memoria (se pierden al reiniciar la
placa). El contador `dropped` del mensaje Wi-Fi informa las ventanas descartadas
desde el arranque; `missed_samples` es otro indicador y corresponde al muestreo
ADC. La red tiene prioridad baja y cede tiempo al sistema para evitar bloquear
el watchdog, que permanece habilitado.

La salida USB se genera en una tarea separada con cola de 32 ventanas para no
bloquear la adquisición ADC. `serial_dropped_windows` cuenta las ventanas que
no entraron a esa cola y es independiente de `missed_samples` y del descarte
Wi-Fi. En una prueba puntual de 76 ventanas con el prototipo, el contador de
muestras perdidas y el de ventanas USB descartadas permanecieron en cero;
el ADC siguió marcando saturación en todas las ventanas. Esto no valida la
precisión, la frecuencia real ni la operación prolongada.

## Próximas fases

Validar circuito y temporización con instrumentación, contrastar RMS con un
medidor de referencia, definir calibración y protección, y después implementar
adquisición robusta, transporte autenticado y almacenamiento. Los estados
requieren datos etiquetados; OFFLINE depende de última comunicación y no debe
confundirse con OFF. Una sola corriente no permite calcular kWh reales ni
identificar con certeza las etapas de inyección.
