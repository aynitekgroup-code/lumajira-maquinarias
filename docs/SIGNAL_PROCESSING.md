# Procesamiento de señales · LumaSense Motor M1

## Estado y alcance

El producto es experimental y exclusivamente de monitoreo. La adquisición real
de vibración, la cadena metrológica y sus resultados aún no han sido validados.
La simulación matemática no demuestra desempeño en un motor real.

## Cadena propuesta

1. Capturar X, Y y Z mediante FIFO y registrar rango, ODR nominal, configuración,
   secuencia, número de muestras, reloj, saturación y desbordamientos.
2. Estimar la frecuencia efectiva y comprobar continuidad. Una frecuencia media
   correcta no demuestra ausencia de jitter o huecos. Ventanas con pérdidas,
   saturación o parámetros desconocidos no son aptas para diagnóstico.
3. Convertir a unidades físicas, eliminar el offset y aplicar filtros de banda
   documentados. Reportar RMS y estadísticas por eje, con calidad.
4. Calcular FFT con ventana Hann y normalización contrastada. Publicar frecuencia
   efectiva, resolución `fs/N`, unidades y banda válida, no solo amplitudes.
5. Integrar aceleración para obtener velocidad únicamente en una banda validada,
   con protección frente a DC y ruido de baja frecuencia. `mm/s RMS` debe indicar
   filtros y límites; no implica conformidad ISO 20816.
6. Envolvente: requiere selección justificada de banda de resonancia, demodulación
   y validación del montaje. Es una etapa posterior, no un diagnóstico.

A 26,7 kHz, 4096 muestras cubren aproximadamente 0,153 s y dan una resolución de
6,52 Hz: esto puede ser insuficiente para separar componentes cercanas a 1X.
También deben validarse memoria, rendimiento de SPI, FIFO y el efecto de Wi‑Fi.
La banda útil depende de todo el sistema mecánico y eléctrico, no solo del sensor.

## Velocidad y rodamientos

RPM nominal es configuración, no una medición. Con variador, solo presentar
órdenes 1X/2X/3X como hipótesis si se conoce la velocidad; para seguimiento
angular robusto se necesita referencia de fase/tacómetro sincronizado. Las
frecuencias de rodamientos requieren geometría, velocidad y condiciones:
deslizamiento, resonancia y carga modifican la evidencia.

## Pruebas necesarias

Señales sintéticas de seno coherente y no coherente, dos tonos, offset, ruido,
impactos y cambio de RPM deben verificar escalado, fuga espectral y resolución.
Para un seno dentro de la banda útil, comparar velocidad RMS frente a
`a_RMS/(2πf)` con aceleración en m/s². Probar clipping, pérdidas y reinicios.
La validación física requiere referencia calibrada, banco protegido y criterios
definidos antes de ensayar. Ningún resultado simulado equivale a validación.
