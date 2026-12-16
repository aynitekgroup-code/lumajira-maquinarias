# LumaRetrofit Mini — fase 1 experimental

Convertimos corriente eléctrica en inteligencia productiva.

Esta carpeta es independiente de la aplicación existente. Contiene un primer
firmware de adquisición local; **no es un producto industrial validado**. No
incluye aún red, base de datos, estados, ciclos ni dashboard.

## Precaución: placa existente en COM5

Durante la inspección, el firmware anterior informó que controla motores y se
reinició al abrir el puerto serie. Abrir el puerto o programar puede provocar
un reinicio. Aislar físicamente cargas y asegurar la máquina antes de conectar,
desconectar, abrir el monitor o realizar mediciones. Programar reemplaza el
firmware instalado.

## Circuito y límites

Verificar el modelo exacto y su hoja de datos: solo el SCT-013-030 supuesto
entrega nominalmente 1 V RMS a 30 A e integra carga; otras variantes entregan
corriente y necesitan acondicionamiento diferente. La polarización de 1,65 V
no basta por sí sola para garantizar seguridad o precisión. A 30 A sinusoidal,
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
duración superior a 200 ms. ADC crudo y ADC en milivoltios son lecturas
consecutivas, no simultáneas. El factor 30 A/V es nominal, no una calibración.
`rms_a_unverified` y el filtrado no deben usarse como datos comerciales ni
para decisiones de seguridad hasta validar con una referencia y diferentes
cargas. No se afirma detección de ciclos ni estados a partir de esta medición.

## Guardado en Supabase

El administrador del proyecto debe ejecutar `supabase/sensor_telemetry.sql`
en el editor SQL de Supabase y configurar en Vercel `REACT_APP_SUPABASE_URL`
y `REACT_APP_SUPABASE_ANON_KEY`. No usar una service role key como clave pública.
Iniciar sesión en `/admin`, volver a `/sensor` en el mismo navegador y conectar
la placa. Se envían lotes cada cinco segundos con fecha del navegador, métricas
de calidad y marca explícita de no calibrado. RLS limita lectura e inserción al
correo administrador configurado en el SQL.

Sin sesión no se guardan lecturas. Los lotes pendientes están solo en memoria:
si se cierra o recarga la página se pierden; ante una desconexión prolongada se
descartan nuevos datos al alcanzar 3000 pendientes y el contador lo indica.
Esta fase requiere página abierta, USB y conexión: no hay envío autónomo Wi-Fi.

## Próximas fases

Validar circuito y temporización con instrumentación, contrastar RMS con un
medidor de referencia, definir calibración y protección, y después implementar
adquisición robusta, transporte autenticado y almacenamiento. Los estados
requieren datos etiquetados; OFFLINE depende de última comunicación y no debe
confundirse con OFF. Una sola corriente no permite calcular kWh reales ni
identificar con certeza las etapas de inyección.
