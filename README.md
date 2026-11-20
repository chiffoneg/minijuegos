# Minijuegos

Una página con todos mis minijuegos diarios favoritos (palabras, crucigramas, geografía, banderas, números, ingenio y fútbol), separados por secciones. Cada juego se abre en una pestaña nueva.

**Sitio:** https://chiffoneg.github.io/minijuegos/

## Qué tiene

- Los juegos agrupados por categoría, con una barra fija arriba para saltar a cada una; la categoría en la que estás queda resaltada.
- **Jugados hoy:** al abrir un juego se marca solo; también se puede marcar o desmarcar con el círculo de la derecha. El contador (`0/24`) está en la barra fija. La cuenta se reinicia a la medianoche y se guarda en el navegador.
- **Pendientes primero:** los juegos ya jugados pasan al final de su sección cuando volvés a la página.
- **Instalable:** se puede agregar a la pantalla de inicio del celular y abrir como una app.
- **Vista previa** con imagen al compartir el link.
- **Modo oscuro:** automático según el sistema, o fijo en claro u oscuro con el botón de arriba.
- **Idioma** de cada juego (ES / EN).

## Cómo agregar un juego

En `index.html`, copiá un bloque `<li class="juego">…</li>` dentro de la sección que corresponda y cambiá:

1. `data-id`: un identificador único, en minúsculas y con guiones.
2. `href`: el link del juego.
3. `domain=` en el `src` de la imagen: el dominio del juego (para el ícono).
4. El nombre, la descripción, el idioma (`ES` / `EN`) y el `aria-label` del botón.

Después hacé commit y push: GitHub Pages actualiza el sitio en un par de minutos.

## Ver el sitio en local

```
node .claude/servidor.js
```

y abrí http://localhost:5188
