# CIENCIALAB 3D · Explorá, experimentá y descubrí

Experiencia 3D tipo videojuego educativo con dos mundos: **ELECTROLAB** (energía) y **MICROVERSO** (células).
Guía 3D: **Nova** (voz y subtítulos). Hecho con Three.js, funciona sin Internet.

## Cómo usarlo
- **Doble clic en `public/index.html`** (funciona desde el disco) o abrí la carpeta `public/` con cualquier servidor estático.
- **Publicar en GitHub Pages:** subí todo el proyecto a un repositorio, en *Settings › Pages* elegí *GitHub Actions*. El flujo `.github/workflows/pages.yml` publica la carpeta `public/`. (Alternativa: Pages › *Deploy from a branch* › carpeta `/public`… o copiá el contenido de `public/` a la raíz.)

## Contenido (15 actividades)
**ELECTROLAB:** ¿Qué es la energía? (6 tipos) · Construir circuitos · Laboratorio térmico · Laboratorio del sonido · Movimiento y energía · Central hidroeléctrica (explosionado y corte) · Energía solar · Misión "Una ciudad sin energía".
**MICROVERSO:** Viaje microscópico · Microscopio virtual · Unicelulares y pluricelulares (clasificación) · Explorador celular 3D (animal y vegetal, corte, explosionado) · Dentro de la célula · Construí tu célula · Misión "Rescatá la célula".

## Accesibilidad (DUA)
Consignas breves en mayúscula · lectura en voz alta (Nova) y subtítulos · botones grandes y alto contraste · teclado, mouse y táctil · alternativas al arrastre (botones) · movimiento reducido · **vista 2D accesible** equivalente en cada actividad · pistas progresivas · sin límites de tiempo ni penalizaciones.

## Fotografías reales (opcional)
No se incluyen fotos descargadas (el entorno de construcción no podía bajarlas). Cada escena trae su recreación 3D rotulada **RECREACIÓN DIDÁCTICA**.
Para sumar fotos reales con licencia libre, seguí `public/assets/fotos/README.md`: se muestran con la insignia **FOTO REAL**.

## Qué es simplificado
Todos los modelos son didácticos: el térmico usa un balance de energía real (calores específicos y latentes) para 200 g de agua; el movimiento conserva energía (rozamiento → calor); la central usa P = ρ·g·Q·h·η; la solar es cualitativa (coseno del ángulo de incidencia); los orgánulos no están a escala.

## Desarrollo
```
npm install            # esbuild + three (solo para modificar)
node build.mjs         # compila src/ → public/ (minificado)
node build.mjs --dev   # sin minificar
```
Pruebas (Playwright + Chrome): `node tests/all.mjs`, `node tests/a11y.mjs`, `node tests/fisica.mjs`, `node tests/offline.mjs`. Ver `PRUEBAS.md`.
