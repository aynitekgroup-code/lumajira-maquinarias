# LumaSense Motor M1: contrato propuesto

`supabase/lumasense_motor_m1.sql` define un subconjunto independiente para Supabase; **no implica que se haya aplicado ni desplegado**. No modifica las tablas `sensor_*` anteriores ni migra sus datos. La migración es transaccional y está pensada para aplicarse una sola vez, tras revisión y pruebas en un proyecto de prueba; falla si ya existen sus objetos.

## Aislamiento y permisos

Cada motor, dispositivo y muestra pertenece a una empresa. Las claves foráneas compuestas impiden asociar un dispositivo a un motor de otra empresa o una muestra a un dispositivo de otra empresa. Un usuario autenticado solo ve su propia membresía y las empresas, motores, dispositivos y muestras de sus empresas. Los roles son `admin`, `operator` y `viewer`: todos leen; solo `admin` puede crear, editar o eliminar motores, con comprobaciones RLS tanto antes como después de una actualización. La baja de un motor referenciado está restringida.

La creación de empresas, membresías y dispositivos, su desactivación y la gestión de credenciales son operaciones exclusivamente privilegiadas, fuera de esta API. No hay políticas de escritura directa para dispositivos, credenciales ni muestras; ni siquiera un administrador de empresa puede leer hashes. Una función `SECURITY DEFINER` es la única entrada pública de muestras: valida credencial y deriva empresa y clasificación del dispositivo, no del cuerpo. Debe ser propiedad de un rol privilegiado controlado; roles propietarios y `service_role` evaden RLS y nunca deben exponerse al cliente. Deshabilitar un dispositivo bloquea futuras ingestas; una transacción de ingesta en curso puede terminar antes de la desactivación.

## Aprovisionamiento privilegiado

Un operador de confianza crea empresa, membresía con UUID de `auth.users`, motor y dispositivo con su `company_id` y `motor_id`. Para cada dispositivo genera un secreto aleatorio único de alta entropía (por ejemplo, 32 bytes codificados en hex), lo entrega por canal seguro y almacena únicamente su hash SHA-256 hexadecimal minúsculo en `lm_device_credentials`. El hash corresponde exactamente a los bytes UTF-8 del texto del token; no registrar ni incluir el token en el código, documentación, URL o logs. Rotar sustituyendo el hash mediante operación privilegiada; no existe período de solapamiento. Usar TLS y proteger los backups y credenciales privilegiadas.

`sample_kind` se fija en el dispositivo al aprovisionarlo: `demo` para simulación y `real` para lecturas físicas. La API copia este valor a cada muestra, no acepta una clasificación del cliente y conserva el valor histórico si se cambia posteriormente. Esta etiqueta no demuestra autenticidad física ni calibración. Separar y filtrar ambas clases en cualquier consulta o análisis.

## Ingesta

`POST /rest/v1/rpc/lm_ingest` con la clave pública Supabase en `apikey`, el bearer correspondiente según la configuración del proyecto y JSON:

```json
{
  "p_device_id": "00000000-0000-4000-8000-000000000001",
  "p_token": "<secreto-del-dispositivo>",
  "p_batch": [{
    "event_id": "00000000-0000-4000-8000-000000000002",
    "recorded_at": "2026-12-17T12:00:00Z",
    "rms_a_unverified": 1.23,
    "adc_rail_warning": false,
    "missed_samples": 0
  }]
}
```

El token tiene entre 32 y 256 caracteres. Cada lote contiene 1–100 objetos. `event_id` es un UUID estable por lectura y dispositivo; `recorded_at` debe ser una fecha válida entre siete días antes y cinco minutos después del momento de recepción. Enviar siempre zona horaria explícita. La corriente debe estar entre 0 y 10000, `missed_samples` es un entero no negativo de 32 bits y la advertencia es booleana. Los valores son no verificados, no calibrados y no aptos por sí solos para seguridad o diagnóstico. Campos adicionales se ignoran.

Respuesta: `{"ok":true,"inserted":1,"duplicates":0}`. La clave única `(device_id,event_id)` permite reintentos y evita duplicados incluso concurrentes; repetir un ID con datos diferentes también se cuenta como duplicado sin comparar el contenido. Un error en cualquier elemento revierte todo el lote. Fechas inválidas, conversiones fuera de rango y restricciones producen error, no sustitución silenciosa. No hay actualización ni borrado de muestras vía cliente.

## Límites y validación antes de producción

- Es un diseño inicial: no hay interfaz de aprovisionamiento, auditoría, retención, límites de frecuencia, detección de abuso, gestión automática de rotación ni monitoreo. La función anónima necesita protección contra fuerza bruta y límites de tamaño/rate en gateway; no se garantiza comparación de token en tiempo constante. No habilitarla públicamente sin esas medidas.
- Los hashes SHA-256 sin sal requieren tokens aleatorios de alta entropía; nunca usar contraseñas humanas. Los secretos pueden quedar expuestos en logs de solicitudes, por lo que deben configurarse para no registrar cuerpos.
- Las muestras tienen una ventana de siete días: dispositivos sin conexión más tiempo necesitan otra estrategia. No hay comprobación de orden temporal, calibración ni detección de manipulación. La deduplicación dura mientras se conserven las filas.
- El administrador con acceso a varias empresas puede mover un motor sin dispositivos entre empresas donde sea administrador. Las claves foráneas impiden mover motores con dispositivos. La gestión de membresías es privilegiada y no hay protección específica contra quitar el último administrador.
- Antes de aplicar, probar en Supabase aislado: transacción y permisos efectivos; dos empresas y usuarios de cada rol; lectura y escritura cruzada denegadas; actualización entre empresas; acceso a hashes denegado; dispositivo inactivo y token incorrecto; lote inválido atómico; reintentos concurrentes; clasificación demo/real; rotación y límites. Confirmar configuración real de PostgREST y políticas del proyecto. No se incluyen datos demo ni se ha ejecutado el SQL por este documento.
