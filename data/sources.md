# Maardu source pack

The following source files were supplied for this project:

- `maardu-center.osm`: OpenStreetMap extract, bounds 59.465–59.492 N and 25.000–25.045 E. It contains the mapped street network, building footprints and tagged places in the extract. Source attribution: © OpenStreetMap contributors, ODbL.
- `maardu-reference-pack.zip`: Wikimedia Commons photos and `commons.json` licensing metadata. The pack README says the photographs may be used under their listed free licences with attribution.
- `maardu-pack2-terrain-facades.zip`: EU-DEM 25 m terrain heightmap (41 × 41) and facade/location notes.

## Reference details from the supplied notes

- Keemikute 39: long five-storey beige brick block, horizontal red-brick accents, brown roof, Maxima entrance, fountain and letter M.
- Keemikute 12a: light beige four-storey block, flat roof and regular windows.
- Keemikute 25, 27, 37, 41, 43: shop locations noted in the supplied reference.
- Keemikute 2: Maxima XX.
- Keemikute 40: Peaingel Miikaeli church, red brick, dome and hill above Kallavere pond.
- Ringi 54: pink house; third floor is the Billy Bones cabin reference.
- Ringi 13: skatepark.
- Keemikute 24: youth centre.
- Keemikute 8a: BOGEMA.
- Nurga 3 and 5: Parli keskus and listed businesses.

The heightmap notes describe EU-DEM 25 m elevations from 8.9 m to 57.2 m. This is suitable for broad relief, not fine curb/sidewalk detail. The supplied notes recommend official Maa- ja Ruumiamet 1 m DTM and LOD2 building data for later refinement.

Google Street View links in the source pack are visual references only. Do not embed Street View images or textures in the game.


## Browser data loading

The current Stage 1 browser build queries OpenStreetMap Overpass for the same bounding box as the supplied extract. This avoids shipping a large generated copy of the OSM XML in the first web build, but means the rendered data follows the current OSM database rather than freezing the user's uploaded snapshot. The Overpass query is limited to building/building-part ways, highways, water polygons and named amenity/shop/leisure/tourism nodes. The current build does not yet include relation-based multipolygon buildings or complete relation-derived landuse.
