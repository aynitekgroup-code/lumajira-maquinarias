# Piloto de corriente: observaciones manuales

El panel `/sensor` permite registrar intervalos de máquina apagada, encendida
en espera o trabajando. Estas etiquetas son proporcionadas por el operador:
no se genera un estado automático ni un diagnóstico.

La migración `supabase/sensor_pilot.sql` crea una tabla con RLS para la cuenta
administradora existente. Cada prueba guarda nombre de máquina, etiqueta,
origen y horas. Para Wi-Fi se buscan lecturas del dispositivo
`lumaretrofit-01`; para USB se buscan registros USB de la cuenta existente.
No se deben usar ambos orígenes para el mismo intervalo sin considerar posibles
duplicados. Los resultados muestran las primeras 500 lecturas y avisan al
alcanzar ese límite. La llegada en lotes puede demorar; actualizar luego.

Las horas se basan en los relojes del navegador y del ESP32. Si no están
sincronizados o falta tiempo NTP, la asociación puede ser errónea. No hay
garantía de cobertura total del intervalo: una media es solo la media de los
registros consultados, no de todo el periodo. Se señala cada registro que
esté sin calibrar, tenga saturación, pérdidas o calidad desconocida.
No se generan conclusiones de productividad, anomalías o límites de alarma
con esas lecturas.

Una prueba abierta está solo en memoria del navegador hasta finalizarla;
cerrar la página puede perderla. La medición física, la clasificación de
estados, los avisos de cambios y la operación con Wi-Fi deben validarse por
separado antes de ofrecer el sistema como instrumento industrial.

El indicador de actividad revisa los últimos dos minutos mientras la página
permanece abierta. Requiere un umbral positivo definido para la máquina,
al menos 10 lecturas, cobertura de 90 segundos y una lectura de los últimos
30 segundos. Rechaza saturación, pérdidas, datos sin calibrar, intervalos sin
datos de más de 30 segundos y consultas que alcanzan su límite de 1000 registros.
El resultado es actividad eléctrica estimada, no confirma por sí mismo si toda
la máquina está encendida. El umbral queda solo en el navegador. Con el firmware
actual, que marca `calibrated: false`, permanecerá «SIN CLASIFICAR» hasta que
exista una calibración real y un mecanismo validado para reflejarla.
