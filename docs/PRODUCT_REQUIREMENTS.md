# Requisitos de producto — LumaSense Motor M1

## Propósito y estado

LumaSense Motor M1 es una propuesta de monitoreo de motores de inducción trifásicos en máquinas de inyección de plástico. Busca presentar mediciones y tendencias útiles para personal de mantenimiento, sin intervenir en el proceso. Este documento define objetivos, no capacidades verificadas ni una oferta certificada.

La prioridad de evolución es el **diagnóstico asistido por componente**, inicialmente rodamientos del lado de accionamiento (DE) y lado opuesto (NDE), apoyado por un gemelo digital. Es una hipótesis de desarrollo, no una capacidad diagnóstica demostrada. M1 sigue siendo exclusivamente de monitoreo y no sustituye el juicio profesional.

El `README.md` raíz describe un sitio informativo y aclara que las integraciones industriales y agentes de IA de esa versión no están implementados. `lumaretrofit/README.md` describe un prototipo experimental de adquisición de corriente, no calibrado ni validado industrialmente; documenta salida USB y envío Wi‑Fi experimental a Supabase. No debe asumirse que ese prototipo ya cumple los requisitos de M1. El README de LumaRetrofit contiene además una descripción inicial anterior al apartado de Wi‑Fi; verificar el código y la configuración antes de atribuir capacidades.

## Usuarios y decisiones

- Mantenimiento: consultar tendencias, calidad de datos y eventos para decidir qué revisar con instrumentos y procedimientos establecidos.
- Operaciones: observar disponibilidad de datos y cambios respecto a una línea base, sin inferir automáticamente la etapa de inyección.
- Responsable técnico: configurar activos, rangos y acceso, y aprobar instalación y validación.

## Alcance y exclusiones

1. **Solo monitoreo:** ninguna salida de control, arranque, parada, protección, enclavamiento ni modificación de PLC o parámetros de máquina. Las indicaciones no sustituyen protecciones ni inspección profesional.
2. Producto orientado a motor trifásico: identificar las tres fases y asociar cada canal a su fase; la medición simultánea de tres corrientes es objetivo sujeto a diseño y validación. Una medición de una sola fase debe identificarse como parcial, sin representar el motor completo.
3. Corriente RMS por fase y sus tendencias, con unidades, ventana temporal, hora y calidad. Mostrar valores únicamente cuando el canal y su calibración sean válidos; marcar datos dudosos o ausentes.
4. Desequilibrio de corriente propuesto: máximo desvío absoluto de las tres corrientes respecto a su promedio, dividido por ese promedio, por 100. Solo calcular con las tres ventanas válidas y sincronizadas y promedio superior a un umbral configurable validado; en otro caso mostrar «no disponible».
5. Estado de comunicación independiente del estado eléctrico: OFFLINE significa ausencia de comunicación durante un plazo configurable; nunca equivale a motor apagado. Cualquier clasificación de marcha o parada requiere umbrales, histéresis y validación por instalación; no inferirla si faltan datos válidos.
6. Sin tensión, factor de potencia y medición apropiada no se calcularán ni presentarán potencia activa o kWh reales. No afirmar identificación de ciclos ni etapas de inyección a partir de corriente aislada.
7. Eventos de umbral y cambios frente a una línea base son indicaciones configurables, no diagnósticos. Deben incluir canal, valor, condición, hora y calidad, con historial de configuración y reconocimiento humano si se implementa.

## Experiencia demo y real

- **Demo:** datos sintéticos o reproducidos claramente rotulados en todas las vistas y exportaciones; no mezclarlos con datos reales ni generar notificaciones operativas. Debe poder usarse sin hardware ni conexión industrial.
- **Real:** requiere equipo, instalación autorizada, identidad de dispositivo y canales, configuración y calibración registradas. Mostrar procedencia, última recepción, hora de medición cuando esté disponible, retrasos, lagunas y versión de configuración. No presentar tiempo desde arranque como fecha real.
- Una pérdida de red, reinicio, desbordamiento o ventana inválida debe producir aviso o marca de calidad; no interpolar silenciosamente. Evitar duplicados al reintentar mediante identificadores cuando se implemente.

## IA y límites

La IA es una posible función futura de apoyo explicativo sobre datos disponibles, con revisión humana, trazabilidad de entradas y advertencia de incertidumbre. No hay diagnósticos probados ni debe afirmarse detección de fallas, causa raíz, vida útil o mantenimiento predictivo validado. No enviar información sensible a proveedores externos sin autorización y controles acordados; no permitir acciones automáticas sobre la máquina.

### Gemelo digital y abstención

- Registrar identidad y posición DE/NDE de cada rodamiento, modelo, geometría verificada (número y diámetro de elementos rodantes, diámetro primitivo y ángulo de contacto), fuente y fecha; admitir campos desconocidos sin inventar valores. Mantener historial de sustituciones y configuración.
- Incorporar RPM real medida por un método adecuado, con fuente, unidad, hora, calidad y sincronización con las señales. No sustituirla silenciosamente por velocidad nominal o frecuencia de red; si no está disponible, las funciones que la requieran deben abstenerse.
- Evaluar señales y sensores adecuados para cada hipótesis por componente; la corriente aislada del prototipo no demuestra capacidad para distinguir daños DE/NDE. Las frecuencias características calculadas desde geometría y RPM son hipótesis sujetas a deslizamiento, condiciones de carga y validación, no evidencia independiente de una falla.
- El resultado debe identificar componente, señales y periodo empleados, versión de modelo y límites. Ante datos insuficientes, desactualizados, inválidos, fuera de dominio o geometría/RPM no verificadas, presentar **«sin evaluación: datos insuficientes o no confiables»** y motivos, sin asignar condición sana ni falla. No mostrar porcentajes de confianza como probabilidades fiables sin calibración y validación independientes; una puntuación experimental no equivale a certeza.

### Datasets públicos

CWRU, Paderborn, NASA IMS y XJTU-SY son candidatos de investigación, no fuentes descargadas o inspeccionadas para este trabajo ni evidencia de validación de M1. Verificar licencias, etiquetas y adecuación antes de usarlos; separar entrenamiento, ajuste y prueba por motor o ensayo independiente, evitando fuga entre ventanas. Consultar el plan de validación para las limitaciones y evaluación externa.

## Seguridad y datos

Instalación y pruebas exclusivamente por personal calificado y autorizado bajo procedimientos del sitio. El diseño debe evaluar aislamiento, protección, categoría y límites de sensores y entradas; USB no garantiza aislamiento. No abrir un secundario de transformador de corriente de salida de corriente con primario energizado. No conectar ni programar la placa existente sin aislar cargas: según `lumaretrofit/README.md`, abrir el puerto puede reiniciarla y el firmware anterior controlaba motores.

Autenticar dispositivos y usuarios, cifrar el transporte, mantener secretos fuera del cliente y del repositorio, aplicar mínimo privilegio y definir retención y acceso con el cliente. La pérdida de datos debe ser visible; la cola experimental en memoria documentada por LumaRetrofit se pierde al reiniciar.

## Aceptación de producto

La entrega de cada fase exige evidencia del plan de validación y aprobación del responsable técnico y del cliente para el contexto correspondiente. Ninguna aprobación de demo o banco implica autorización para producción, exactitud universal ni certificación. Los umbrales numéricos propuestos para pruebas deben acordarse antes de medir y pueden ajustarse documentadamente según rango, instrumento y uso.
