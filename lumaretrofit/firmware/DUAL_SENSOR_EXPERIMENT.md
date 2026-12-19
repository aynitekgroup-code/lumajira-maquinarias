# Lectura experimental de dos sensores

- GPIO34: SCT-013-030, evento USB `telemetry` y envío Wi-Fi existente.
  Sus amperios son estimaciones sin calibrar.
- GPIO35: ACS712, evento USB `telemetry_acs712`; solo estadísticas ADC y
  milivoltios estimados, sin conversión a amperios ni envío a la plataforma.
  El modelo del ACS712, su alimentación, divisor y calibración son desconocidos.
- Se usan entradas analógicas de 12 bits, sin I2C. Los canales se leen
  secuencialmente, no simultáneamente. Las conversiones de código ADC y de
  milivoltios son lecturas distintas; el reloj y las pérdidas requieren pruebas.
- El aviso de extremos ADC es orientativo y no demuestra que el voltaje sea
  seguro. No aplicar al ESP32 señales fuera de sus límites eléctricos.
  Verificar con personal competente la salida completa del ACS712 y el
  acondicionamiento de ambos sensores antes de conectar o energizar.
- La compilación no valida el hardware, la escala, la temporización ni los
  datos. Este cambio no se ha cargado a la placa.
