# terminal-color

Mod para Claude Code que le da más color a la terminal:

- **Tus mensajes** con barra `▌ >` en rosa neón sobre fondo casi negro. `/rosa` lista otros 7 tonos y `/rosa N` prueba uno durante la sesión.
- **Filas de herramientas** coloreadas por tipo: lectura y búsqueda en azul (Read, Grep, Glob…), edición en naranja (Edit, Write…), comandos en violeta (Bash, PowerShell, Skill, Agent), el resto en verde y los errores en rojo. Los agentes y subagentes llevan 🤖 y su tipo (`Agent(revisor: …)`), y las skills llevan 🧩.
- **Status line** con píldoras: modelo con versión y effort (`Opus 5.5 Medium`), uso de contexto (`contexto 23%`, en amarillo desde 80%), carpeta y rama de git.
- **Tablas markdown** de las respuestas con bordes violeta y encabezados en azul. Se ajustan al ancho de la terminal sin recortar el texto: lo que no entra sigue en la línea de abajo.

Los colores se cambian en el objeto `C` al principio de `hooks/register.tsx`.

## Instalación

En el prompt de una sesión de Claude Code en la terminal:

```
/plugin install terminal-color --marketplace <owner>/<repo>
```

Responde `y` para agregar el marketplace y elige el alcance (usuario, para todas las sesiones).

Desde una shell:

```
claude plugin install terminal-color --marketplace <owner>/<repo>
```

En la app de escritorio, donde `/plugin` no está disponible: haz clic en **+** junto al cuadro del prompt, luego **Plugins**, **Add marketplace** con `<owner>/<repo>` y después **Add plugin**.

Si el repositorio es privado, solo pueden instalarlo quienes tengan acceso en GitHub y una credencial de git para github.com en su equipo (clave SSH, o `gh auth login` y luego `gh auth setup-git`).
