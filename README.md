# Roadster

A fan-built interactive design study. Unaffiliated with Tesla, Inc. The original photography, films, brand marks and vehicle data belong to their respective owners. The three alpine views are AI-generated concept images based on the provided studio references. The interactive finishes are illustrative.

## Run locally

```sh
cd site
npm ci
npm run dev
```

Use `npm run build` for the static production site in `site/dist` and `npm run preview` to check that build. Serve at the domain root so absolute asset URLs resolve.

## Experience

- Switch the exterior angle with the thumbnails, arrow buttons or a swipe. Watch the full film from the opening view or the film chapter.
- Play, pause or scrub the 18-second performance sequence. Jump to Doors, Rear wing or Thrust to inspect a still pose. Left and right arrows on the timeline step one second at a time. Select an aerodynamic mode to seek to the corresponding shot.
- Explore material details, then use 3D Studio to change the paint, drag to orbit, zoom, choose a camera or move the X-ray slider. Focus the model and use the arrow keys to orbit.
- Browse two sets of gallery photographs. Open a photo to enlarge it. Arrow keys navigate while the viewer is open and Escape closes it.
- Reservations go to Tesla's own Roadster page. This site does not take orders or collect details.

## Project files

| Path | Contents |
| --- | --- |
| `site/index.html` | Page structure, navigation, SVG lettering and media viewer |
| `site/src/style.css` | Responsive layouts and locally hosted Manrope type |
| `site/src/main.js` | GSAP ScrollTrigger, gallery, video controls and deferred scene loading |
| `site/src/stage.js` | Shared Three.js renderer, materials, studio lighting, presets and X-ray shader |
| `site/src/thrust.js` | Instanced vapour simulation |
| `site/scripts/refine.mjs` | Vehicle geometry generation and Draco compression |
| `site/public/models/refined` | Runtime GLBs for the studio, performance animation and X-ray |
| `site/public/models` | Original compressed GLB inputs |
| `site/public/video`, `site/public/img` | Local H.264 films and web images |

## Models

Run `npm run models` from `site` to regenerate the three refined GLBs from the supplied exports. This is optional because the outputs are included. The script adds shared wheel faces, machined inserts, centre caps, wheel liners, a splitter and side skirts. The wheel parts follow the suspension rigs and the lower panels are attached to the sprung chassis. The static studio export uses fixed wheel transforms. The script reads the exports back to check the new wheel nodes and camera and animation counts.

The studio uses WebGL 2 and local Draco decoders. Still photography is available if WebGL is unavailable. Reduced motion starts the animation paused and disables autoplay. The original Blender, video and ZIP sources at the project root may require Git LFS and are not needed to run the site.
