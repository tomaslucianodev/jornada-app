# Cómo publicar una versión nueva

La app busca actualizaciones en la sección **Releases** del repositorio de GitHub configurado en
Ajustes > Datos y seguridad > Actualizaciones (por defecto `tomaslucianodev/jornada-app`).
Ese repositorio tiene que ser **público**. Puede tener solo los instaladores, sin el código.

## Numeración de versiones
Se usa mayor.menor.micro (por ejemplo 2.1.3), sin fases como beta:
- **Mayor** (2.0.0): grandes cambios y mejoras.
- **Menor** (2.1.0): pequeños cambios y correcciones.
- **Micro** (2.1.1): una corrección puntual con muy pocos cambios.
El tag de GitHub es siempre `v` + el número de package.json (por ejemplo `v2.1.0`). El texto de cada release se guarda en CHANGELOG.md.

## Una sola vez
1. En GitHub, creá el repositorio `jornada-app` (público).
2. Instalá la versión 1.4.0 o posterior en cada equipo (las anteriores no se actualizan solas).

## Cada versión nueva
1. Subí el número en `package.json` (por ejemplo `1.5.0`).
2. Compilá:
   - Windows: `npm run dist`  ->  `dist\Jornada Setup 1.5.0.exe`
   - Linux:   `npm run dist:linux`  ->  `dist/jornada_1.5.0_amd64.deb` y `dist/Jornada-1.5.0.AppImage`
3. En GitHub: repositorio > Releases > Draft a new release.
   - Tag: `v1.5.0` (siempre con la v y el mismo número de package.json).
   - Escribí las novedades en la descripción: son las que se ven en el aviso de la app.
   - Adjuntá los archivos de `dist` (el .exe, el .deb y el .AppImage). No hace falta ningún otro archivo.
   - **Publish release** (no lo dejes en borrador ni como pre-release).

Con GitHub CLI se puede hacer en un paso:

    gh release create v1.5.0 "dist/Jornada Setup 1.5.0.exe" dist/jornada_1.5.0_amd64.deb dist/Jornada-1.5.0.AppImage \
      --repo tomaslucianodev/jornada-app --title "v1.5.0" --notes "- Novedad 1\n- Novedad 2"

## Qué hace cada equipo
- Windows (instalador): descarga el .exe y lo ejecuta. El Control inteligente de aplicaciones puede bloquearlo si no está firmado;
  en ese caso la app abre la página de descargas.
- Linux AppImage: reemplaza el archivo y se reinicia sola.
- Linux .deb: descarga el paquete y abre el instalador de Mint; después hay que volver a abrir la app.
- La versión portable .zip de Windows no se actualiza sola.

## Automático con GitHub Actions (recomendado)
Si el proyecto está subido al repositorio, no hace falta compilar nada en tu PC: el archivo `.github/workflows/release.yml`
hace que GitHub compile Windows y Linux y publique la release solo.

1. Subí el proyecto una vez:

       git init -b main
       git add .
       git commit -m "Jornada"
       git remote add origin git@github.com:tomaslucianodev/jornada-app.git
       git pull origin main --allow-unrelated-histories   # solo si el repositorio ya tenía un README
       git push -u origin main

2. Para cada versión: subí el número en `package.json`, y ejecutá

       git commit -am "Versión 1.5.0"
       git tag v1.5.0
       git push && git push --tags

3. En la pestaña Actions del repositorio vas a ver el proceso (tarda unos minutos). Al terminar, la release `v1.5.0` aparece
   con el .exe, el .deb y el .AppImage. Podés editarla para escribir las novedades que verá la app.

Si el repositorio es público, el código también lo será. Para una app distribuida a otras personas es lo habitual.
