# Jornada (escritorio, Windows)

App de gestión diaria y seguimiento comercial. Guarda todo en una base SQLite en tu PC
y hace un respaldo cada sábado.

## Qué necesitás hacer vos (una sola vez)

1. Instalá **Node.js LTS** desde https://nodejs.org (siguiente, siguiente, finalizar).
2. Descomprimí esta carpeta, por ejemplo en `C:\Jornada-app`.
3. Abrí la carpeta en el Explorador, hacé clic en la barra de direcciones, escribí `cmd` y Enter.
4. En la ventana negra ejecutá, uno por uno (el primero tarda unos minutos):

       npm install
       npm start

   `npm start` abre la app para probarla. Si anda, cerrala y ejecutá:

       npm run dist

5. El instalador queda en la carpeta `dist` (`Jornada Setup 1.0.0.exe`). Ejecutalo para instalar.
   Windows puede mostrar "SmartScreen": tocá "Más información" > "Ejecutar de todas formas"
   (pasa porque el instalador no está firmado).

## Tus datos

- Base de datos: `%APPDATA%\jornada\jornada.db`
- Respaldos: `Documentos\Jornada\Respaldos\Respaldo_AAAA-MM-DD\` (JSON, 2 CSV y copia de la base).
  Se conservan los últimos 12. La carpeta se cambia en Ajustes (podés elegir una de OneDrive).
- Sábados: al abrir la app (y cada hora mientras esté abierta) comprueba si falta el respaldo
  del último sábado. Si la PC estaba apagada, lo hace al próximo arranque.
  Activá en Ajustes "Iniciar con Windows y seguir en segundo plano" para que no dependa de que la abras.
- Para pasar los datos de la versión web: exportá el JSON allá e importalo acá (Ajustes > Datos).

## Si `npm install` falla o quedó a medias


Borrá la carpeta `node_modules` y el archivo `package-lock.json` (si existen) y volvé a ejecutar
`npm install`. Si vuelve a fallar, copiá el mensaje de error completo.

La base de datos usa el SQLite que ya trae Electron, así que no hace falta Python ni compiladores.

## Novedades de la versión 1.1.0

- Pantalla de inicio con usuario (Tomás) y PIN de 4 dígitos. Se cambia en Ajustes > Seguridad.
- Aviso sonoro y notificación al iniciar un bloque y al cumplir su tiempo planificado (no cambia de bloque solo).
- Checklists recurrentes: botón "Elegir recurrentes" y tareas de una sola vez.
- Registro rápido (+1) con hora, y tareas vinculables a un indicador.
- Indicadores automáticos, productividad, objetivos y reporte en PDF (Historial > Reporte).

Para actualizar: reemplazá los archivos, ejecutá `npm run dist` e instalá encima. Los datos se conservan.

## Linux Mint

- `jornada_1.1.0_amd64.deb`: instalar con doble clic (Instalador de paquetes) o `sudo apt install ./jornada_1.1.0_amd64.deb`.
- `Jornada-1.1.0.AppImage`: sin instalar. Botón derecho > Propiedades > Permisos > "Permitir ejecutar", y doble clic.
- Para recompilar en Linux: `npm install` y `npm run dist:linux`.
- Datos: `~/.config/jornada/jornada.db`. Respaldos: `~/Documentos/Jornada/Respaldos`.

## Sincronización entre dispositivos (versión 1.2.0)

Ajustes > Datos y seguridad > Sincronización entre dispositivos. Se sincronizan los datos (un archivo JSON por día), no el archivo .db.
Cada día se compara por fecha de modificación y gana el más reciente; los borrados también se propagan.

- **Carpeta compartida:** elegí la misma carpeta sincronizada (Drive, OneDrive, Dropbox, Syncthing) en cada equipo.
- **Git:** creá un repositorio privado vacío (por ejemplo en GitHub) y pegá su dirección. Git tiene que estar instalado y
  funcionar sin pedir contraseña desde la consola (clave SSH o credenciales guardadas). Probalo antes con `git clone <dirección>`.
- Al unir un equipo nuevo, sus ajustes se reemplazan por los de la carpeta o repositorio. Empezá sincronizando desde el equipo con más datos.
- Se sincronizan también los ajustes y el PIN. Usá un repositorio privado.

## Versión 1.3.0

- Pantalla de inicio de sesión con la J como logo; ya iniciada la sesión, el logo es la inicial del usuario.
- "Cerrar sesión" con confirmación: cierra la jornada de hoy (detiene temporizadores, guarda la hora de cierre), bloquea la app y sincroniza.
- Botón "Sincronización" en el menú lateral (también en Ajustes > Datos y seguridad).
- Reporte PDF rediseñado: indicadores grandes, embudo comercial, evolución y gráficos al inicio, tiempo por categoría y tabla completa.

## Versión 1.4.0

Actualizaciones desde GitHub Releases: ver RELEASING.md.
Para subir el proyecto a GitHub: `git init`, `git add .`, `git commit -m "Jornada"`, y `git remote add origin <dirección>` + `git push -u origin main`.
