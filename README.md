# Jornada

Organizá tu jornada de trabajo y medí tus resultados. Jornada es una app de escritorio para Windows y Linux que te ayuda a ordenar el día en bloques de tiempo, registrar lo que vas logrando y ver cómo evolucionás semana a semana. Tus datos se guardan en tu propia computadora.

<p align="center"><img src="docs/img/01-hoy.png" alt="Pantalla Hoy con la jornada en curso, el bloque actual y las horas asignadas" width="860"></p>

<p align="center"><sub>Capturas con datos de ejemplo.</sub></p>

## Qué hace

**Tu día, en tres momentos**
- **Hoy** te muestra lo que corresponde en cada momento: sin comenzar, en curso o cerrada.
- Comenzás la jornada con un botón y la cerrás con un resumen del día y las **prioridades para mañana**, que aparecen cuando volvés a comenzar.
- Un **reloj de sesión** cuenta el tiempo desde que iniciás sesión, y una barra compara tus horas trabajadas con las horas asignadas.

**Bloques y temporizadores**
- Tu jornada se divide en bloques horarios que podés renombrar, reordenar y editar.
- Cada bloque tiene su temporizador, con aviso sonoro y notificación cuando se cumple el tiempo planificado. Nunca salta solo al bloque siguiente.

<p align="center"><img src="docs/img/02-mi-jornada.png" alt="Mi jornada: registro rápido y bloques con estados y temporizadores" width="860"></p>

**Indicadores y resultados**
- **Registro rápido**: un toque suma 1 a un indicador y guarda la hora.
- Indicadores de prospección, comunicación, contenido, administración y ventas; también podés crear los tuyos, con objetivo opcional.
- Indicadores automáticos (minutos trabajados, bloques completados) y tasas de conversión con sus fórmulas.
- Gráficos, comparación con el período anterior, productividad y evaluación semanal con notas de cierre.
- **Reporte en PDF** de cualquier período, con indicadores, embudo comercial, gráficos y tabla completa.

<p align="center"><img src="docs/img/03-indicadores.png" alt="Indicadores: evolución de cada indicador en gráficos" width="860"></p>

<p align="center"><img src="docs/img/04-reporte-pdf.png" alt="Reporte en PDF: resumen, embudo comercial, evolución y gráficos por indicador" width="900"></p>

**Y además**
- Asistente de configuración inicial (horario, qué medir, metas, avisos y respaldo).
- Checklist diario opcional, con tareas recurrentes y tareas de una sola vez.
- PIN de 4 dígitos para bloquear la app.
- Modo claro y oscuro automático.
- Sincronización entre computadoras y actualizaciones desde GitHub.

## Descarga

Bajá la última versión desde [Releases](../../releases/latest).

| Sistema | Archivo | Cómo instalar |
|---|---|---|
| Windows 10/11 (64 bits) | `Jornada Setup X.Y.Z.exe` | Ejecutá el instalador y seguí los pasos. |
| Linux (Debian, Ubuntu, Mint) | `jornada_X.Y.Z_amd64.deb` | Doble clic, o `sudo apt install ./jornada_X.Y.Z_amd64.deb`. |
| Linux (otras distribuciones) | `Jornada-X.Y.Z.AppImage` | Dale permiso de ejecución (clic derecho › Propiedades › Permisos) y abrilo. |

> **Windows:** los instaladores todavía no están firmados digitalmente. Si aparece SmartScreen, tocá *Más información › Ejecutar de todas formas*. Si tu equipo usa el **Control inteligente de aplicaciones**, puede bloquear el instalador sin dejar esa opción.

## Primer arranque

La primera vez se abre un asistente que te pregunta:

1. Tu nombre y el de tu empresa o equipo (opcional).
2. Tus días y horario de trabajo, y cuántas horas tenés asignadas.
3. Qué querés medir: elegís grupos de indicadores y el resto queda oculto.
4. Metas opcionales.
5. Avisos sonoros, día del respaldo automático e inicio con el sistema.
6. Un PIN de 4 números.

Al terminar ves cómo queda tu jornada y ya podés comenzar. Todo se cambia después desde **Ajustes**.

<p align="center"><img src="docs/img/05-asistente-horario.png" alt="Asistente: horario de trabajo" width="400"> <img src="docs/img/06-asistente-resumen.png" alt="Asistente: resumen de la jornada" width="400"></p>

## Un día con Jornada

1. Abrí la app, ingresá tu PIN y tocá **Comenzar jornada**.
2. Trabajá por bloques: iniciá el temporizador de cada uno y cambiá su estado.
3. Sumá resultados con el registro rápido o cargalos en **Mi jornada › Resultados**.
4. Al terminar, tocá **Cerrar jornada**, revisá el resumen y dejá tus prioridades para mañana.

<p align="center"><img src="docs/img/07-cierre-jornada.png" alt="Cierre de jornada con resumen y prioridades para mañana" width="760"></p>

## Tus datos

- Todo se guarda **localmente** en una base SQLite.
  - Windows: `%APPDATA%\jornada\jornada.db`
  - Linux: `~/.config/jornada/jornada.db`
- **Respaldo automático**: una vez por semana (el día que elijas, por defecto el sábado) se crea una carpeta `Respaldo_AAAA-MM-DD` en `Documentos/Jornada/Respaldos` con un JSON, dos CSV y una copia de la base. Se conservan los últimos 12. Si la computadora estaba apagada, se hace en el siguiente arranque.
- También podés exportar o importar un respaldo JSON y exportar CSV desde **Ajustes › Datos y seguridad**.
- Los reportes PDF se guardan por defecto en `Documentos/Jornada/Reportes`.

## Sincronización entre computadoras

En **Ajustes › Datos y seguridad › Sincronización** elegís cómo:

- **Carpeta compartida**: la misma carpeta de Drive, OneDrive, Dropbox o Syncthing en cada equipo.
- **Repositorio Git privado**: pegás la dirección SSH de un repositorio vacío (por ejemplo `git@github.com:usuario/jornada-datos.git`). Necesitás Git instalado y una clave SSH **sin contraseña** agregada a tu cuenta; probala antes con `git ls-remote <dirección>`.

Se sincronizan los días, las notas semanales, los ajustes, los indicadores y el PIN. Cada día se compara por fecha de modificación y gana el más reciente. Empezá siempre desde el equipo que tenga más datos: un equipo nuevo adopta los ajustes de la carpeta o del repositorio. Usá un repositorio **privado**.

## Actualizaciones

Jornada busca versiones nuevas al abrirse y cada 6 horas, y te avisa con las novedades. Al aceptar:

- **AppImage**: se reemplaza y se reinicia sola.
- **.deb**: se descarga y se abre el instalador del sistema.
- **Windows (instalador)**: se descarga y se ejecuta.

<p align="center"><img src="docs/img/08-actualizacion.png" alt="Aviso de actualización disponible con las novedades" width="760"></p>

También podés buscar a mano en **Ajustes › Datos y seguridad › Actualizaciones**.

## Seguridad y privacidad

- Tus datos no salen de tu equipo, salvo que configures la sincronización por Git o una carpeta en la nube.
- La app consulta GitHub solo para buscar actualizaciones.
- El PIN bloquea la pantalla de la app, pero **no cifra** el archivo de la base de datos.

## Desarrollo

Requisitos: Node.js 22 o superior.

```bash
npm install
npm start            # abre la app en modo desarrollo
npm run dist         # genera el instalador de Windows (en una PC con Windows)
npm run dist:linux   # genera el .deb y el AppImage (en Linux)
```

Si `npm start` dice que Electron no se instaló, ejecutá `node node_modules/electron/install.js`.

Estructura:

| Archivo | Función |
|---|---|
| `app/index.html` | Toda la interfaz (HTML, CSS y JavaScript sin dependencias). |
| `main.js`, `preload.js` | Proceso principal de Electron y puente seguro con la interfaz. |
| `db.js` | Base de datos SQLite integrada en Electron. |
| `sync.js` | Sincronización por carpeta o Git. |
| `backup.js` | Respaldos automáticos y exportación CSV. |
| `updater.js` | Búsqueda y descarga de actualizaciones. |

Para publicar una versión nueva, mirá [RELEASING.md](RELEASING.md); el historial está en [CHANGELOG.md](CHANGELOG.md). Las versiones usan la numeración **mayor.menor.micro**: el mayor sube con grandes cambios y mejoras, el menor con cambios pequeños y correcciones, y el micro con una corrección puntual.

## Licencia

Todos los derechos reservados. Si más adelante querés compartirla con otra licencia, reemplazá esta sección.
