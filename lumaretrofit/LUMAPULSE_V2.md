# LumaPulse V2: implementación inicial

El panel `/sensor` incluye vistas navegables y demostración en memoria de cinco
máquinas durante 30 días. La simulación se identifica permanentemente y no se
envía a Supabase. Las clasificaciones y pérdidas de la demostración son
ejemplos, no modelos entrenados ni promesas de ahorro.

La vista real conserva el monitor USB anterior dentro de Monitoreo en vivo y
Diagnóstico; este sigue gestionando la sesión y el almacenamiento Supabase.
Los datos reales sin calibrar, saturados, incompletos o con muestras perdidas
no generan estados, productividad ni costos. La captura de etiquetas es
preliminar, solo en memoria y rechaza datos no calibrados: no entrena ni habilita
un clasificador. Las configuraciones económicas actuales se aplican solo a la
demostración y se almacenan localmente en el navegador.

## Limitaciones conocidas

- Todavía no hay segmentación real, histéresis, cálculo real por turnos,
  clasificación de paradas persistente, Pareto real, comparación entre turnos,
  ranking, zoom, umbrales en gráfica ni historial real consultable en el nuevo
  panel. No se muestran valores inventados para llenar esos espacios.
- El Pareto y la revisión de eventos están disponibles únicamente para la
  demostración y se pierden al recargar. La sugerencia de umbrales tiene
  pruebas unitarias pero aún no está conectada al asistente de la interfaz.
- La gráfica y exportación real cubren la sesión USB actual. El monitor existente
  guarda en Supabase si la sesión autorizada y políticas están configuradas.
  La cola del monitor es temporal: cerrar la página puede perder datos.
- No se añadieron migraciones de multiempresa ni control automático de equipos.
- La conexión USB real requiere Chrome/Edge, autorización física del usuario y
  comprobación en hardware. El modo móvil no garantiza soporte Web Serial.
- La cuenta de muestras perdidas del firmware indica retrasos respecto al reloj
  nominal de adquisición. `Serial.printf` y trabajo entre ventanas pueden
  bloquear el siguiente muestreo; no implica pérdida en USB o frontend. El
  firmware más reciente ya usa una sola conversión ADC por muestra. Medir tiempos
  en hardware antes de atribuir las 84 pérdidas a una causa concreta.
- El estado conectado se basa en recibir paquetes USB recientes, no detecta
  desconexión física por Wi-Fi ni identifica de forma inequívoca el dispositivo.

No se modificó el firmware: corregir temporización requiere pruebas físicas y,
probablemente, aislar adquisición y serial mediante búferes y un reloj de
muestreo apropiado. No sustituye la validación metrológica del ADC y sensor.
