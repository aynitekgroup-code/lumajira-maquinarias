# LumaSense M1 — esqueleto experimental

Proyecto independiente, no apto para producción ni seguridad. No controla
actuadores, no obtiene muestras y no contiene credenciales. No se han verificado
hojas de datos, conexiones ni comportamiento en placa. No conectar ni programar
una placa como parte de esta fase; abrir un puerto serie puede reiniciarla.

## Compilación y pruebas

En esta carpeta ejecutar `pio run` (solo compilación, sin upload). Prueba host
opcional con compilador C++: `g++ -std=c++11 tests/quality_test.cpp -o quality_test`
y ejecutar el binario. No hace falta conectar hardware.

## Diseño y diagnóstico

Dos tareas FreeRTOS intercambian copias de estados en una cola acotada; el
productor nunca espera por la cola. El consumidor escribe JSON por línea a
115200 baudios; USB es únicamente diagnóstico, no transporte de producción.
`version=1` identifica este marco de estado, sin campos de medición. Cada
intento tiene `sequence` de 32 bits, `uptime_ms` es tiempo desde arranque y
ambos desbordan. `missing_frames` detecta huecos respecto del último marco
consumido (o secuencia inicial cero); `queue_drops_total` cuenta los rechazos
del productor, reflejados en el siguiente marco aceptado. Contadores se reinician
al arrancar y no detectan reinicios ni pérdidas posteriores a la salida serie;
no hay identificador de sesión ni persistencia. Desbordamientos son modulares.
La calidad prioriza hardware no instalado/no disponible sobre pérdidas; `good`
solo significa estado ready sin hueco en ese marco, no validación metrológica.
Actualmente todos los sensores son `not_installed` incondicionalmente.

Las tareas intentan suscribirse al watchdog ya configurado por el core; si no
está disponible continúan sin él. No se inicializa ni cambia su configuración.
Fallos de creación de cola o tarea se informan por serie; no hay recuperación.

## Pendiente antes de cualquier integración

- Conseguir y verificar fichas oficiales, variante, esquema, niveles, pinout,
  alimentación, protección, FIFO SPI y registros del IIS3DWB. Implementar
  detección, inicialización y lectura reales, tiempos, saturación y overflow;
  no se presupone ningún registro ni pin.
- Diseñar e implementar DS18B20 y SCT-013 según variante y circuito validados,
  incluyendo aislamiento, acondicionamiento y calibración. No inferir valores.
- Definir calidad y pérdidas de muestras/FIFO, tiempos, reinicios, persistencia,
  pruebas de concurrencia y casos de errores reales. Las pérdidas actuales son
  únicamente de marcos internos, no de muestras de sensores ni del enlace USB.
- Implementar y validar transporte Wi-Fi autenticado y almacenamiento SD;
  los stubs actuales no conectan ni escriben nada.
- Fijar versiones de plataforma/core y validar watchdog, memoria, temporización
  y funcionamiento en hardware seguro antes de cualquier despliegue.
