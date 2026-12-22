# MYOVA · componentes

La ruta / y el alias de revisión /editorial/ muestran la misma composición. El alias queda fuera de indexación. Los estudios originales se conservan en design/.

- Shared contiene el logo, la navegación fija, los enlaces a citas y las fotos responsivas.
- Hero combina el retrato recortado, la pregunta en dos líneas, la ubicación, los horarios y WhatsApp. MorphLine activa React Bits Text Morph una sola vez.
- Magda combina las fotos 02 y 04. Services agrupa los 16 servicios de myova_perfil.json con la figura anatómica original.
- Consultorio muestra las fotos 07, 08 y 09 con Scroll Bend y ocupa el ancla #consultorio del menú. Space presenta los reels con Gradient Carousel y los abre en un diálogo nativo.
- Location reúne horarios, fachada y ubicación.
- Questions utiliza detalles nativos. Los botones de cita llevan a Booking en #cita y permiten consultar disponibilidad por WhatsApp.
- Location muestra la dirección publicada, horarios, fachada y un mapa de Google Maps incrustado; el enlace permite abrir Maps en otra pestaña.
- src/data.ts reúne los datos del perfil y el letrero. scripts/media.mjs genera recursos de distribución desde los originales. npm run build comprueba tipos y prerenderiza. npm run preview y npm run verify sirven y prueban la versión de distribución.
