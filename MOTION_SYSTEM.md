# MYOVA · movimiento

La apertura sucede una vez. La navegación, las preguntas y los servicios se usan con más frecuencia. El prototipo anterior activaba todas las fotos con el mismo salto de 12 px y abría los detalles de golpe. Usar CSS para transiciones interrumpibles, Web Animations para entradas ligeras y GSAP/ScrollTrigger para secuencias de sección coordinadas. Respetar la curva compartida cubic-bezier(.22,1,.36,1).

| Elemento | Papel | Inicio | Duración | Acción y relación |
| --- | --- | --- | --- | --- |
| Retrato | Protagonista | 0 | 700 ms | GSAP lo eleva 16 px y lo revela junto al texto |
| Texto principal | Apoyo | 0 | 540 ms | GSAP revela el grupo desde 10 px |
| Líneas de movimiento | Fondo | 90 ms | 780 ms | GSAP las hace aparecer juntas |
| Segunda línea | Protagonista | 2100 ms | 720 ms | Text Morph, una ida y una vuelta |
| Fotos y capítulos | Apoyo | Al entrar | 620 ms | 14 px una sola vez |
| Servicios | Apoyo | Al entrar al viewport | 340–680 ms | Una secuencia GSAP: figura, pestañas, título, lista y acción. Una vez, sin fijar el scroll. |
| Galería | Apoyo | 0, 85, 140 ms | 620 ms | Fotos con entradas superpuestas |
| Consultorio y reels | Interacción | Al desplazarse | Continua y breve | Scroll Bend y Gradient Carousel se detienen fuera del viewport y respetan movimiento reducido |
| Desplegables | Interacción | Inmediato | 240 ms | Apertura reversible y giro del signo |
| Menú móvil | Interacción | Inmediato | 200 ms | El panel lleva los enlaces juntos |
| Botones | Interacción | Al pulsar | 140 ms | Presión y liberación |

El encabezado mantiene sus medidas para no perder el destino del enlace. El círculo, el logotipo y las imágenes en reposo permanecen quietos. Las preferencias de movimiento reducido eliminan la secuencia y el desplazamiento suave. La foto y el título se muestran aunque falle WebGL. Comprobar a velocidad normal, a mitad del cambio de palabra y al interrumpir un desplegable.
