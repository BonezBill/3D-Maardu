# 3D Maardu

Browser-based 3D exploration project for Maardu, Estonia.

## Current milestone

**Stage 1 — blocking (foundation):** establish the browser app, coordinate system, scene, camera, mobile controls, and a first set of landmark placeholders. This is an early scaffold, not yet a complete or geographically accurate city.

The project is being built in the requested eight stages:
1. Blocking
2. Instancing
3. Reference-based vehicles
4. PBR materials and lighting
5. Puddles
6. Bloom and volumetrics
7. Rain
8. Color grading

## Source material

- `maardu-center.osm`: OpenStreetMap extract supplied for the project. Attribution: © OpenStreetMap contributors, ODbL.
- `maardu-reference-pack.zip`: photographs and their licence metadata. Follow each source licence and attribution in `commons.json`.
- `maardu-pack2-terrain-facades.zip`: EU-DEM 25 m terrain reference and facade notes.

Google Street View links in the reference pack are visual references only. Do not copy or embed Street View imagery.

## Run locally

```bash
npm install
npm run dev
```

## Next work

Import the supplied OSM extract into optimized geometry, add the terrain heightmap, and replace landmark placeholders with measured building footprints and facade references. Then profile the scene on an iPhone SE-class device before increasing visual complexity.

## Accuracy notes

The OSM extract and 25 m terrain grid are useful foundations but do not by themselves guarantee exact facade geometry, interior layouts, or curb-level elevation. Those require additional authoritative data and reference checks.
