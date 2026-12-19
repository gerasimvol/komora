# Komora

[Open the 3D viewer](https://gerasimvol.github.io/komora/)

Komora compares a storeroom before and after a proposed renovation. The interface is in Ukrainian. The viewer opens in the original room with wiring visible and the light off.

## Explore the room

- Switch between **До** (before) and **Після** (after).
- Drag to rotate the room. Scroll up for a floor plan. Reset restores the original camera angle.
- Toggle dimensions, stored items, wiring and the ceiling. With wiring visible, use the plug or pull cord to switch the light.
- Open **Фото** to see the original room. Short mobile screens place the controls in a menu.

The model uses approximate measurements. The wiring and shelving illustrate the layout and are not installation plans.

## Run locally

Open [docs/index.html](docs/index.html) in a WebGL 2 browser. The file includes the JavaScript, styles, photos and textures, so it also works offline.

## Develop

Use Node.js and npm. The build has been tested with Node.js 24.

```sh
npm ci
npm run build
npm run check
```

`npm run build` generates `docs/index.html`. The check rebuilds in memory and fails if the committed page is missing or stale.

| Path | Purpose |
| --- | --- |
| `src/scene.js` | Three.js scene, room dimensions in metres, lighting, camera and labels |
| `src/controls.js` | Responsive toolbar, mobile menu and gallery behavior |
| `src/template.html` | Ukrainian interface, initial switch states and image references |
| `src/styles.css` | Desktop and mobile styles |
| `assets/photos/` | Gallery photos. The window photo also supplies surface textures. |
| `assets/textures/` | OSB texture for the renovated room |
| `lib/` | Vendored Three.js r180, OrbitControls and their [MIT license](lib/LICENSE) |
| `scripts/build.cjs` | Bundles the viewer and embeds its assets |

To add a photo, remove location metadata, place the JPEG in `assets/photos/` and add an image with Ukrainian alt text to the gallery in `src/template.html`. The build embeds images whose paths start with `assets/`. Keep the `windowPhoto` ID on the photo used for surface textures.

## Publish

Rebuild after editing the source or assets. Check both room views, the photo gallery and the mobile layout. Commit the updated `docs/index.html` alongside your changes. GitHub Pages publishes the `docs/` directory from `main` after a push.
