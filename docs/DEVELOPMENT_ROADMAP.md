# Hoja de ruta — LumaSense Motor M1

Esta secuencia es una propuesta sin fechas ni promesa de funcionalidades existentes. Cada fase depende de evidencia y aprobación, no solo de completar desarrollo. Se prioriza investigar diagnóstico asistido por componente, inicialmente rodamientos DE/NDE y su gemelo digital, manteniendo el alcance de solo monitoreo.

## Fase 0 — Definición y riesgos

Definir motores y rangos objetivo, entorno de inyección, usuarios, riesgos, restricciones del sitio, arquitectura de solo monitoreo y criterios de aceptación. Identificar fuentes verificables de geometría de rodamientos DE/NDE, RPM real y señales adecuadas, además de reglas de abstención. Inventariar prototipo y contradicciones documentales; `lumaretrofit/README.md` describe adquisición experimental, sin calibración industrial, y señala riesgos de reinicio de la placa.

**Salida:** requisitos y plan de banco revisados; responsable técnico y condiciones de seguridad acordadas. No conectar a producción por completar esta fase.

## Fase 1 — Demo identificada

Diseñar vistas de corrientes, calidad, eventos, estado de conexión y gemelo conceptual DE/NDE con datos sintéticos o reproducidos. Mostrar geometría y RPM como datos con procedencia y contemplar abstención explicada. Separar demo de real, rotular todas las salidas y evitar alertas operativas. Probar ausencia de datos y errores.

**Salida:** recorrido reproducible y aceptación de usuarios; no prueba medición, hardware ni capacidad de diagnóstico.

## Fase 2 — Medición en banco

Diseñar y revisar adquisición segura por canal, selección de sensores, protección, acondicionamiento y calibración. Evaluar tres canales, RPM real y sincronización; mantener explícita cualquier limitación de una sola fase. Comparar RMS y RPM con instrumentos de referencia adecuados en banco profesional según `VALIDATION_PLAN.md`; revisar geometría y señales necesarias para cada componente.

**Salida:** informe de riesgos, configuración y evidencia por punto, fase y criterio. No avanzar si seguridad o exactitud acordada fallan o son inconclusas.

## Fase 3 — Telemetría y calidad

Implementar identidad y autenticación del dispositivo, transporte seguro, registro de versiones, ventanas inválidas, marcas temporales, reintentos y tratamiento explícito de pérdidas y duplicados. Distinguir OFFLINE de estado eléctrico. Evaluar capacidad de cola y comportamiento al reiniciar, sin asumir persistencia de la cola experimental existente.

**Salida:** pruebas de reconexión, pérdida, acceso y calidad aprobadas; documentación de límites conocidos.

## Fase 4 — Piloto observacional

Con autorización del cliente y tras revisión de seguridad, instalar por personal competente y observar operación normal. Contrastar cuando sea seguro con referencia y recopilar disponibilidad, discrepancias y comentarios; no provocar fallas ni modificar el control de la máquina.

**Salida:** informe del piloto, alcance y condiciones verificadas, incidencias y decisión conjunta de continuar o corregir. No implica certificación ni validación general.

## Fase 5 — Evaluación de diagnóstico asistido por componente

Solo con datos suficientes, consentimiento y etiquetas verificadas independientemente, investigar hipótesis para DE/NDE usando geometría verificada, RPM real y señales apropiadas. Implementar abstención ante datos o condiciones insuficientes y revisión humana. Definir hipótesis, datos de entrenamiento y evaluación separados, métricas y límites antes de experimentar. No prometer diagnósticos demostrados, confianza probabilística, pronóstico de fallas ni automatización; cualquier ampliación requiere validación específica y nueva aprobación.

### Datasets públicos candidatos

Investigar CWRU, Paderborn, NASA IMS y XJTU-SY tras verificar licencia, contenido y adecuación. No se han descargado ni inspeccionado y no constituyen evidencia de validación. Separar entrenamiento, ajuste y prueba por motor o ensayo independiente, evitando fuga entre ventanas; evaluar transferencia a condiciones reales por separado conforme a `VALIDATION_PLAN.md`.
