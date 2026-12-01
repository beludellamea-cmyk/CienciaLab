# Resumen de pruebas · CIENCIALAB 3D

Entorno: Chrome 148 sin cabeza (WebGL por software SwiftShader), servidor estático local, Playwright. Se probó la versión **minificada** que se publica (`public/`).
Las capturas están en `capturas/`.

## 1. Todas las actividades (tests/all.mjs) — 32/32 ✔
Para cada una de las **15 actividades**: abre desde el registro, dibuja la escena 3D (captura no vacía), muestra panel con controles y retos, y su **vista 2D accesible** equivalente tiene texto, diagrama y controles. **0 errores de JavaScript** en consola.

## 2. Accesibilidad, responsive y entrada (tests/a11y.mjs) — 21/21 ✔
- Flujo real: portada → laboratorio → mundo → pestañas APRENDER/EXPERIMENTAR/DESAFÍOS → tarjeta → actividad.
- Teclado: el foco entra en los controles y 40 Tab consecutivos caen siempre en elementos visibles; botones ≥ 44 px.
- Ajustes: alto contraste, letra grande, movimiento reducido (sin rotación automática).
- Vista 2D accesible se abre y se cierra. Sin cuenta regresiva, vidas ni penalizaciones en pantalla.
- Celular vertical (390×844), tablet (820×1180) y celular horizontal (844×390) con tacto: sin desborde horizontal, panel de controles visible, sin errores.
- Sin WebGL: la página no se rompe y ofrece la vista 2D.

## 3. Modelos físicos (tests/fisica.mjs) — 10/10 ✔
- Movimiento sin rozamiento: PE+KE se conserva (error 0,38 %) y el carrito sube a 3,00 m del otro lado (altura inicial 3 m).
- Con rozamiento: PE+KE+calor se conserva (error 0,18 %) y aparecen 29,4 J de calor.
- Central: P = ρ·g·Q·h·η = 9,996 MW (coincide con la fórmula).
- Solar (hemisferio sur): panel al norte 0,96 vs sur 0,63 al mediodía; de noche 0.
- Sonido: λ = v/f (343/440 = 0,78 m).
- Térmico: con agua líquida la temperatura no pasa de 100 °C (222 muestras en meseta de ebullición); recién al evaporarse toda el agua el vapor supera 100 °C.
- Circuitos (análisis nodal): circuito cerrado enciende la lámpara y abierto no (I≈0); serie: 2 lámparas con el mismo brillo y menor que una sola; paralelo: mismo brillo e igual al de una sola con batería ideal; cortocircuito detectado (I = 9,4 A, advertencia).

## 4. Sin Internet y doble clic (tests/offline.mjs) ✔
El service worker precachea 12 archivos; con la red cortada y recargando, abre y navega. También abre desde `file://` (doble clic a `public/index.html`) sin errores.

## 5. Lo que NO se pudo comprobar aquí
- **Voz real** (SpeechSynthesis es-AR): el navegador de pruebas no tiene voces; se verificó el respaldo por subtítulos y temporizador. Probala en tu equipo.
- **Rendimiento en GPU real / equipos modestos:** se probó con renderizado por software; el motor baja la calidad solo si cae el fps.
- **Fotografías reales:** no se incluyen (descargas bloqueadas); el sistema opcional está documentado en `public/assets/fotos/README.md`.
- No se pudo usar la habilidad **presentacion-academica-3d** (no figura instalada en esta sesión); se usó el kit de **Teardown Simulador** (una entrada controla todo, explosionado, corte, vistas de cámara, paneles numéricos) con motor propio.
