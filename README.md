# 3D Maardu

A browser-based 3D exploration project for Maardu, Estonia. The first target device is iPhone SE (3rd generation).

## Current build

**Stage 1 — real-city blockout with a first on-foot controller.** The app requests OpenStreetMap ways for the supplied Maardu extract's bounding box and constructs:
- mapped building footprints, extruded into approximate-height 3D blocks;
- road, residential street, service road, footway and path geometry;
- mapped water polygons and small markers for named amenities/shops;
- a mobile-friendly third-person camera (drag to orbit, pinch to zoom);\n- a simple procedural player avatar with keyboard and on-screen mobile movement controls, jumping and approximate building-footprint collision;\n- instanced facade glazing with separate light window surrounds, derived from building footprints and estimated floor counts;\n- roof colours from OSM tags, low-key roof-edge lines for flat roofs, and simple hipped/pyramidal roof meshes only where OSM roof-shape tags support them.

Building heights are taken from OSM tags when available; otherwise they are estimates by building type. This is a geographic blockout, not yet a photorealistic city. It does not claim that every facade, entrance, roof, interior or POI is exact.

The source OSM extract was inspected: 22,056 nodes, 3,801 ways, 2,065 building/building-part ways and 1,219 highway ways. The browser build currently fetches current OSM data for the same bounds from Overpass, rather than bundling the uploaded snapshot. A working internet connection is required. If both Overpass endpoints are unavailable, the map will show an error instead of silently substituting invented geometry.

## Run locally

Serve the repository over HTTP (ES modules do not reliably run from file://):

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. Three.js is loaded from jsDelivr and map geometry is fetched from OpenStreetMap Overpass.

## Visual stages

1. Blockout — current
2. Instancing
3. Vehicles based on references
4. PBR textures, materials and lighting
5. Puddles
6. Bloom and volumetrics
7. Rain
8. Color grading

## Source data and attribution

See [data/sources.md](data/sources.md). Google Street View imagery is visual reference only and must not be embedded. Attribute Wikimedia Commons photographs according to their accompanying commons.json metadata. OSM data is © OpenStreetMap contributors, ODbL. Terrain notes in the supplied pack describe EU-DEM 25 m data; finer official Maa- ja Ruumiamet elevation/building data is still needed for accurate terrain and LOD2 structures.

## Not implemented yet

The current player avatar is a temporary procedural placeholder, not a finished character model. Its movement and jump have been added but are not yet user-tested. Detailed facade materials and textures, accurate individual window layouts, most non-flat roof forms, DEM-driven terrain mesh, vehicles, NPCs, interiors, multiplayer, hiding mechanics, persistent player profiles and public deployment are not implemented. Do not treat this build as the finished game.

## Project principles

- Use real Maardu geometry and verified references wherever available.
- Never label placeholder geometry or inferred heights as exact.
- Prioritize mobile performance and WebGL stability.
- Do not claim multiplayer, public hosting, or device testing until implemented and tested.
