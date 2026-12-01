# Fotografías reales (opcional)

CIENCIALAB 3D funciona sin fotos: cada escena trae su recreación 3D y la rotula como **RECREACIÓN DIDÁCTICA**.
Si querés sumar fotografías reales (propias, de ARASAAC no, de Wikimedia Commons con licencia libre, etc.):

1. Copiá el archivo (`.jpg` o `.webp`, de preferencia menos de 300 KB) en esta carpeta.
2. Agregá una línea en `fotos.js` con el nombre exacto de la clave (tabla de abajo), el archivo y el crédito.
3. Volvé a publicar. La foto aparece sola, con la insignia **FOTO REAL**, junto a la recreación.

| Clave | Qué mostrar |
|---|---|
| `energia-electrica` | Rayos, tendido eléctrico o enchufe |
| `energia-termica` | Fogata, olla en la hornalla |
| `energia-luminica` | Sol, lámpara encendida |
| `energia-sonora` | Parlante, banda tocando |
| `energia-mecanica` | Molino, bicicleta en movimiento |
| `energia-quimica` | Pila, alimentos, combustible |
| `viaje-persona`, `viaje-animal`, `viaje-planta` | Ser vivo completo (viaje microscópico) |
| `micro-cebolla`, `micro-mucosa`, `micro-bacterias`, `micro-ameba`, `micro-levadura` | Microfotografías auténticas para el microscopio virtual |
| `uni-ameba`, `uni-paramecio`, `uni-levadura`, `uni-bacteria`, `pluri-persona`, `pluri-gato`, `pluri-planta`, `pluri-hongo` | Ejemplos de unicelulares y pluricelulares |

Ejemplo de `fotos.js`:

```js
window.CL_FOTOS = {
  "micro-cebolla": {file: "micro-cebolla.jpg", credit: "Autor, CC BY-SA 4.0", alt: "Epidermis de cebolla al microscopio"},
};
```
