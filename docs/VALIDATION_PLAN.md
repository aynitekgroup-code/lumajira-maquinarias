# Plan de validación — LumaSense Motor M1

## Principios y condiciones de entrada

Plan propuesto, sin resultados medidos. La validación funcional no demuestra certificación ni aptitud de seguridad industrial. Antes de cualquier prueba eléctrica: evaluación de riesgos, esquema y procedimiento aprobados por personal competente, autorización del sitio, equipo de protección y aislamiento de energía conforme al procedimiento aplicable. Usar banco profesional, protecciones y cargas adecuadas; no inducir fallas deliberadamente en producción ni trabajar en tableros energizados sin autorización y personal calificado.

Registrar identificación y versión del dispositivo, firmware, sensores, rangos, cableado y configuración; modelo, número de serie, rango, resolución, incertidumbre y vigencia de calibración del instrumento de referencia; condiciones, responsable y procedimiento. Confirmar compatibilidad del sensor y acondicionamiento: el README de LumaRetrofit advierte que variantes SCT-013 pueden tener salidas distintas y que el ADC y polarización no garantizan precisión ni seguridad. No conectar la placa existente a cargas sin evaluar el riesgo de reinicio y su firmware anterior.

## Protocolo de banco

1. Con energía aislada, personal autorizado inspecciona montaje, aislamiento, protección, cableado, identificación de fases y rangos. Cada pinza rodea un solo conductor. Verificar conexiones conforme a hojas de datos; nunca abrir el secundario de un transformador de corriente de salida de corriente con primario energizado.
2. En banco profesional con motor trifásico y carga controlada, conectar el instrumento de referencia apto para corriente AC y el prototipo conforme al procedimiento aprobado. El instrumento debe tener calibración trazable vigente y rango/incertidumbre adecuados; registrar sus límites, sin presumir certificación del producto.
3. Acordar previamente rango operativo, frecuencia, intervalos y puntos seguros de carga. Medir al menos cinco puntos estables distribuidos en el rango utilizable, incluyendo bajo, medio y alto, sin superar valores nominales; repetir cada punto tres veces y registrar las tres fases, condiciones y hora. No extrapolar fuera de ese rango. Si solo existe un canal, repetir por fase y declarar que no hay medición trifásica simultánea.
4. Comparar ventanas equivalentes y suficientemente estables del dispositivo y de la referencia; documentar sincronización, duración, latencia e incertidumbre. Registrar muestras perdidas, recorte, reinicios y otras marcas de calidad. Excluir ventanas inválidas del cálculo de exactitud, reportando por separado cuántas se excluyeron y por qué.
5. Separar datos de ajuste de calibración de datos de verificación; repetir la secuencia con puntos o repeticiones reservados, sin reajustar tras observar el resultado. Guardar datos crudos disponibles y configuración para reproducir.

## Métricas y criterios propuestos

Los siguientes límites son metas de ingeniería para acordar **antes** del ensayo, no resultados ni especificaciones garantizadas. La incertidumbre combinada debe ser suficientemente menor que la tolerancia acordada; si no permite decidir, declarar resultado inconcluso.

| Prueba | Método reproducible | Criterio propuesto |
| --- | --- | --- |
| Corriente RMS | Para cada par válido, error absoluto = \|M1 − referencia\|; error relativo = error absoluto / referencia × 100. Registrar por fase y punto. | En verificación, cada par cumple error ≤ el mayor de 5 % de la referencia o una tolerancia absoluta previamente acordada para corriente baja. Sin tolerancia absoluta acordada, punto bajo inconcluso. |
| Repetibilidad | En cada punto estable, diferencia entre máximo y mínimo de las tres lecturas válidas. | ≤ el mayor de 3 % de la media o tolerancia absoluta de corriente baja acordada previamente. |
| Pérdida y calidad | Contar ventanas esperadas, recibidas, inválidas, perdidas y duplicadas durante una sesión de duración fijada; contrastar contador local y registros. | Toda pérdida o invalidez observable queda marcada; cero duplicados en el registro final. Informar porcentaje de ventanas válidas, sin ocultar interrupciones. |
| Desequilibrio | Con tres fases válidas y sincronizadas, comparar fórmula de requisitos aplicada a valores M1 y de referencia, sobre puntos seguros disponibles. | Diferencia ≤ 2 puntos porcentuales como meta preliminar; no calcular por debajo del umbral de corriente acordado. |
| Comunicación | Desconectar y restaurar la red en banco; registrar tiempos, cola, reinicio y recepción. | Mostrar OFFLINE tras el plazo configurado y recuperar estado al recibir datos válidos; no representar OFFLINE como motor apagado y mostrar lagunas o pérdidas. |
| Demo/real | Recorrer vistas y exportaciones de ambos modos, incluidos cambios y reconexión. | Todas las salidas demo identificadas; sin mezcla con real ni alertas operativas desde demo. |
| Seguridad de acceso | Revisar autenticación, autorización y transporte con credenciales de prueba y acceso no autorizado. | Accesos no autorizados rechazados; secretos no expuestos en cliente, registros ni repositorio. |

Cuando exista reloj real, contrastar marcas temporales con una referencia y acordar tolerancia; si no existe, mostrar tiempo desde arranque y recepción por separado. Para sincronización trifásica fijar previamente una tolerancia compatible con la ventana de medición; sin evidencia de sincronía, no calcular desequilibrio.

## Gemelo digital y diagnóstico por componente

Antes de evaluar hipótesis de rodamientos DE/NDE, contrastar identidad, posición y geometría con documentación del fabricante o medición autorizada; registrar procedencia, incertidumbre y cambios. Comparar la RPM real y su marca temporal con un instrumento de referencia adecuado en varios puntos estables del rango acordado; fijar tolerancias y sincronización antes de medir. Geometría desconocida, RPM ausente o de calidad insuficiente y señal no apta deben activar abstención, no rellenarse con valores nominales.

En banco profesional, definir de antemano qué señales, rangos, componentes y condiciones de carga permiten investigar cada hipótesis. Las frecuencias teóricas del gemelo son referencias aproximadas y no prueban por sí solas un daño ni su ubicación. Las etiquetas requieren evidencia independiente y revisión experta; no provocar fallas en producción. Evaluar por separado clasificación por componente, falsos positivos, falsos negativos, cobertura y tasa de abstención, con denominadores y condiciones explícitos. Acordar criterios y tamaño de muestra antes del ensayo; si no hay suficientes casos independientes o evidencia de referencia, declarar resultado inconcluso.

Ejecutar pruebas deliberadas de datos ausentes, RPM desfasada, geometría desconocida, canal incorrecto y condiciones fuera del rango validado: el resultado esperado es abstención explicada, sin diagnóstico ni estado sano inferido. Evaluar calibración de cualquier puntuación solo con datos independientes suficientes; no expresar confianza como probabilidad validada sin dicha evidencia.

## Datasets públicos para investigación

CWRU, Paderborn, NASA IMS y XJTU-SY son fuentes públicas candidatas para estudiar señales y rodamientos. **No se han descargado ni inspeccionado para este plan**: verificar procedencia, licencia, etiquetas, sensores, RPM, geometría, condiciones y compatibilidad antes de usarlas. No son evidencia de validación de M1 ni necesariamente representan motores o procesos de inyección.

Particionar entrenamiento, ajuste y prueba por motor o ensayo independiente, manteniendo todas las ventanas de una misma unidad o ensayo en un solo conjunto; cuando existan identificadores suficientes, separar también unidades físicas entre conjuntos. Evitar fuga entre ventanas solapadas y entre mediciones relacionadas. Reservar evaluación externa por instalación o dominio cuando sea posible; documentar composición, clases, procedencia y limitaciones. Resultados en datasets públicos no sustituyen pruebas de banco y piloto sobre la configuración real.

## Piloto supervisado y cierre

Solo después de pasar la revisión de seguridad y los criterios de banco, acordar con el cliente un piloto observacional en condiciones normales, sin alterar protecciones ni provocar fallas. Comparar con referencia cuando sea seguro y autorizado, registrar disponibilidad, lagunas, eventos y observaciones humanas. Una etiqueta de falla solo puede basarse en evidencia independiente y revisión experta; la ausencia de fallas observadas no valida su detección.

Por ensayo conservar fecha, entorno, procedimiento, datos y versiones, métricas, exclusiones, incidencias, desviaciones, decisión y responsables. Reportar aprobado, fallido o inconcluso por criterio; no generalizar fuera de condiciones probadas. Los cambios relevantes de hardware, firmware o configuración requieren evaluar regresión y repetir pruebas afectadas.
