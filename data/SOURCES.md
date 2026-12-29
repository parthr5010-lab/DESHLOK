# Battle sector provenance

The per-sector JSON files in `dist/maps/` contain a derivative geographic database. The road, railway, coastline, green space, waterway and building layers are © OpenStreetMap contributors, available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap copyright](https://www.openstreetmap.org/copyright). Download the same game data via the sector selector. Data came from [Geofabrik India zone extracts](https://download.geofabrik.de/asia/india.html). Each file records its source date.

Each sector is 2,000 metres square. The centre is in WGS84 degrees. X is east, Z north. Multiply the change in longitude by 111320 times the cosine of centre latitude and latitude by 110950. Values are rounded to the nearest metre. Road widths use class estimates. Shapes are clipped and simplified. Very large buildings, polygon holes, some multipolygon relations, small paths, tunnels and sparse contributions can be missing. The importer keeps up to 2,300 building footprints per sector. No completeness claim is made.

Regional true-colour JPEGs are from NASA EOSDIS [GIBS](https://www.earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs), Terra MODIS Corrected Reflectance, 15 January 2025, zoom 9. These images provide regional context only. The crosshair marks the selected WGS84 centre. No affiliation or endorsement is implied.

Elevation samples are from [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), Terrarium zoom 11. The 33 × 33 grid is sampled at 150 m intervals, ordered south to north. Sources include NASA SRTM, USGS, GMTED and ETOPO1. See [source credits and licences](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Elevation and imagery retain their own terms.

## Rebuild

Use Python 3 with osmium and shapely, curl and ImageMagick. Download all six India zone PBFs as western.pbf, southern.pbf, northern.pbf, central.pbf, eastern.pbf and north-eastern.pbf. Run the following from the project root with a clean map output directory.

```sh
python3 tools/import_osm.py /path/to/zones/*.pbf
python3 tools/earth.py
python3 tools/package_maps.py
node tests/geography.cjs
```

Fresh upstream data may differ. Only selected map files are fetched by the game. No device geolocation, passwords or map API tokens are required.

## Kankaria and district selector

The 79th sector uses the Geofabrik western-zone extract dated 2026-12-27. The lake perimeter, access corridor, pedestrian loop, nearby roads and BRTS alignments are mapped. Lamps, paving, garden details, signs and supplies are reconstructed. The district table groups playable sector centres for search. It contains no survey boundaries. A sector can cross a district line. See [Vav-Tharad district history](https://s3500e75a036dc2d7d2fec5da1b71d36cc.s3waas.gov.in/about-district/history/) and [Mahisagar district history](https://mahisagar.dcourts.gov.in/about-department/history/).
