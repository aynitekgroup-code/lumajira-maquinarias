# Hipótesis de diagnóstico · LumaSense Motor M1

M1 no controla actuadores ni detiene máquinas. Su objetivo es apoyar la
inspección; ningún pico espectral por sí solo confirma una falla.

| Posible condición | Evidencia exploratoria | Verificación recomendada |
| --- | --- | --- |
| Desbalance | Variación de componente cercana a 1X respecto a línea base bajo condiciones comparables | Inspeccionar rotor, fijación y montaje; medir velocidad real. |
| Desalineación | Cambios en armónicos y ejes, dependientes de montaje y carga | Revisar alineación con instrumentación apropiada. |
| Holgura | Armónicos o impactos y cambio de tendencia | Inspeccionar anclajes y holguras con la máquina asegurada. |
| Vibración elevada | Cambio persistente en banda y eje comparables | Confirmar con instrumento de referencia y clasificación adecuada del activo. |
| Sobretemperatura | Temperatura superficial superior a una línea base comparable | Verificar contacto térmico, ambiente y referencia. |

Rodamientos, lubricación, sobrecarga eléctrica, rotor y resonancia requieren
investigación y validación adicionales. BPFO, BPFI, BSF y FTF requieren número y
diámetro de elementos, diámetro de paso, ángulo de contacto y velocidad real;
pueden existir hipótesis inválidas por deslizamiento, carga y errores geométricos.

Las tarjetas deberán indicar origen real o demo, métricas de calidad, evidencia,
versión del algoritmo, condiciones, incertidumbre y resultado de inspección.
No presentar confianza numérica, probabilidad, vida útil o fecha de falla sin
evidencia y validación suficientes. Las alertas requieren límites configurados
por responsables, controles de calidad y prevención de notificaciones repetidas.

OFFLINE significa ausencia de comunicación; no equivale a motor detenido.

## Componentes y evidencia adicional

Las frecuencias BPFO, BPFI, BSF y FTF representan respectivamente hipótesis
de pista exterior, pista interior, elemento rodante y jaula, bajo hipótesis
cinemáticas ideales. El cálculo no localiza por sí solo el rodamiento DE o NDE.
Las hipótesis de desalineación angular y paralela, lubricación, resonancia y
barras de rotor requieren evidencia adicional y procedimientos específicos;
la corriente de una sola fase no confirma barras rotas. Sin datos suficientes,
el sistema debe abstenerse. Ninguna salida autoriza una intervención energizada.

El copilot propuesto deberá explicar exclusivamente evidencias y reglas disponibles,
mostrar alternativas y pedir confirmación por un técnico. Repuestos, urgencia y
procedimientos dependen de modelo, inspección y fabricante; si se desconocen,
se mostrarán como pendientes, nunca se inventarán.

Referencias técnicas para revisión:

- [Fluke: firmas de vibración y fallas comunes](https://www.fluke.com/en-us/learn/blog/alignment/understanding-vibration-monitoring-common-faults-part-4)
- [Fluke: demodulación y diagnóstico de rodamientos](https://www.fluke.com/en-us/learn/blog/vibration/how-demodulation-helps-you-detect-bearing-faults-early)
- [Fluke: causas comunes de vibración](https://www.fluke.com/en-us/learn/blog/vibration/most-common-causes-of-machine-vibration)

## Datasets para investigación, no validación comercial

- [CWRU Bearing Data Center](https://engineering.case.edu/bearingdatacenter):
  ensayos de daños inducidos; no extrapolar directamente a desgaste natural.
- [Paderborn KAt](https://mb.uni-paderborn.de/en/kat/research/bearing-datacenter/data-sets-and-download):
  vibración y corriente; verificar [restricciones no comerciales](https://mb.uni-paderborn.de/en/kat/research/bearing-datacenter).
- [NASA IMS Bearings](https://data.nasa.gov/dataset/ims-bearings): revisar
  documentación y etiquetas antes de interpretar resultados.
- [XJTU-SY](https://biaowang.tech/xjtu-sy-bearing-datasets/): degradación
  acelerada; revisar licencia y condiciones antes de usar.

No se han descargado ni entrenado modelos con estos conjuntos. Dividir por motor,
rodamiento o ensayo completo, no por ventanas vecinas; validar condiciones y
máquinas no vistas y medir abstención y errores antes de cualquier piloto.
