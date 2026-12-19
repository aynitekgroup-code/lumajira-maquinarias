# Alertas Telegram: módulo experimental

`server/lumasense-telegram.js` es una biblioteca experimental y
`server/lumasense-telegram-monitor.js` es un ejecutor local opcional. No hay
endpoint público, despliegue ni credenciales incluidas. Requiere Node con
`fetch` y `AbortController` globales. Configurar en el entorno privado del
servidor `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`; nunca enviarlos al
navegador, versionarlos ni registrar solicitudes, URL, errores de red o cuerpos.
Telegram exige el token en la URL HTTPS: evitar logs y trazas de infraestructura
que la capturen. El destinatario debe haber autorizado el bot.

La primera prueba manual de Telegram fue aceptada por su API. El ejecutor nuevo
consulta exclusivamente la tabla Retrofit existente `sensor_telemetry`, por
dispositivo y fuente Wi-Fi, con una sesión autenticada de administrador y RLS.
**No** consulta datos de vibración de M1 y no ha sido probado de extremo a extremo.
Cada instancia usa un solo chat; no es multiempresa ni está desplegada. No hay
alertas automáticas activas hasta ejecutar el monitor con credenciales válidas.

## Monitor local de prueba

En un entorno privado configurar `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_USER_JWT` (sesión de usuario autorizado; caduca),
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` y `LUMASENSE_DEVICE_ID`. El servicio
role no debe usarse. No incluir valores en Git ni entregarlos en mensajes.
Opcionales: `LUMASENSE_OFFLINE_AFTER_MS` (predeterminado 300000),
`LUMASENSE_CHECK_INTERVAL_MS` (60000) y
`LUMASENSE_CURRENT_THRESHOLD_A` (sin umbral ni alerta de corriente por defecto).
Ejecutar `node server/lumasense-telegram-monitor.js`; detener con Ctrl+C.
La tabla actual y su sesión son de un solo administrador, no un sistema SaaS.

El monitor emite avisos experimentales de **calidad del sensor** si una lectura
Wi-Fi reciente presenta aviso ADC, muestras perdidas o campos de calidad
incompletos. Los mensajes no incluyen un valor de corriente ni diagnostican
fallas. El antispam sigue siendo solo en memoria. No procesa lecturas USB.

El monitor solo funciona mientras el proceso esté abierto. La caducidad de la
sesión detiene lecturas, no implica que el dispositivo esté desconectado.
Si no existen lecturas, informa `no_readings`, no inventa un estado anterior.
No hay entrega garantizada ni antispam persistente; no es apto para producción.

## Contrato

Importar con `require('../server/lumasense-telegram')`. `createTelegramAlerts()` lee las dos variables del entorno; permite inyectar `fetch`, reloj `now`, `timeoutMs` y `cooldownMs`. Solo acepta IDs de dispositivo con letras, dígitos, guion y guion bajo. Devuelve resultados sin detalles de errores de red para evitar fugas.

* `offline({ deviceId, lastSeenAt, offlineAfterMs })` clasifica **SENSOR sin comunicación**, utilizando una fecha con zona horaria explícita de la última comunicación confiable. Es independiente de una lectura de corriente: precisamente puede alertar cuando no hay datos recientes. No interpreta el estado del motor.
* `quality({ deviceId, sample, maxAgeMs })` solo considera recepción reciente y comunica avisos ADC, pérdida de muestras o calidad desconocida. No identifica una falla del equipo.
* `current({ deviceId, sample, maxAgeMs, thresholdA })` requiere umbral numérico explícito en amperios, sin valor predeterminado. Solo envía si lo supera estrictamente y `recorded_at` tiene zona horaria y está entre ahora y `maxAgeMs` atrás, `adc_rail_warning` es `false`, `missed_samples` es cero y `rms_a_unverified` es finito y no negativo. Fechas futuras, datos antiguos, calidad desconocida, aviso ADC o muestras perdidas bloquean el envío. El mensaje indica que la corriente no está calibrada, es experimental y no constituye diagnóstico.
* `classifySample(sample, { now, maxAgeMs })` devuelve categoría `SENSOR` y calidad; una mala calidad no genera un mensaje. La ausencia de aviso ADC no garantiza exactitud.

El antispam es local en memoria por instancia, dispositivo y tipo (cinco minutos por defecto), incluyendo protección contra envíos simultáneos. Solo una confirmación HTTP y JSON `ok` de Telegram inicia el intervalo. Se pierde al reiniciar, no coordina procesos, no limita cardinalidad ni implementa reintentos, recuperación, persistencia o garantías de entrega; **no es apto para producción**. El timeout aborta la solicitud, pero una entrega con respuesta perdida puede resultar duplicada al reintentar.

No usar para seguridad, protección de equipos ni diagnóstico. Antes de cualquier uso real hacen falta calibración y validación física, gestión segura de secretos y destinos, permisos multiempresa, observabilidad sin secretos, límites de frecuencia y antispam persistente/distribuido.

Pruebas locales sin red: `node --test tests/lumasense-telegram*.test.cjs`.
