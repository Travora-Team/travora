# Sources, provenance and attribution

## OpenStreetMap expansion

© OpenStreetMap contributors. The extracted OpenStreetMap database content is available under the Open Database License (ODbL) 1.0.

- Copyright and attribution: https://www.openstreetmap.org/copyright
- License text: https://opendatacommons.org/licenses/odbl/1-0/
- Extraction service: https://overpass-api.de/api/interpreter
- Query language/service documentation: https://wiki.openstreetmap.org/wiki/Overpass_API
- Place snapshot: 2026-09-09T15:42:36Z, area snapshot: 2026-09-08T17:15:46Z.
- Locality snapshot: 2026-09-09T15:54:35Z, area snapshot: 2026-09-08T23:13:50Z.
- Query files and original responses are in `sources/raw/`.
- The `osm_type` plus `osm_id` pair defines a source identity. Node and way numeric IDs are separate namespaces.
- Per-record OSM links, raw tags, dataset snapshot and retrieval time are present in `expanded/osm_places.csv`.

The expansion includes a filtered OSM extract, derived category mappings and geographic proximity fields. Preserve the OSM attribution and consult the linked license when sharing adapted databases. Bundling user-supplied files does not establish that those separate files have the same license.

No website scraping or automatic image downloading was used for the expansion. A listed external website, image or Wikimedia link has its own content rights and has not been fully verified. Raw OSM responses may contain contact tags supplied by contributors; model inputs do not include contact-phone or email columns.

Geofabrik was inspected as a possible source but was not used to produce this package. The delivered expansion is the Overpass extract described above.

## User-supplied datasets

`original/Dataset_Travora.zip` and the four CSVs in `original/earlier_uploads/` are preserved as supplied. Source licensing and collection dates were not provided. Hotel source URL fields are retained but were not recrawled. Recipe narratives and photos have not been assigned a new open license. Restaurant branch identity and coordinates were not independently confirmed.

The original archive contains 120 attraction, 712 hotel, 68 recipe, 1,016 restaurant, 1,193 religious and 15 wellness/medical listings, plus 100 preference profiles. The original religious GeoJSON duplicates the CSV's source records; it is not counted as additional observations. The earlier attraction CSV includes 879 wholly blank rows. Earlier versions are reconciled by record ID rather than stacked as extra observations.

## Field-specific correction references

Egyptian Ministry of Tourism and Antiquities pages were consulted for the museum-city corrections only:

- EM_002, Sharm El Sheikh Museum: https://egymonuments.gov.eg/en/museums/sharm-al-sheikh-museum
- EM_003, Hurghada Museum: https://egymonuments.gov.eg/en/museums/hurghada-museum
- EM_026, The National Museum of Suez: https://egymonuments.gov.eg/en/museums/the-national-museum-of-suez

No prices, medical effectiveness claims, image ownership or opening-hour freshness were verified through these corrections. Other category/name/format corrections are rule-based or inferred from internal record consistency and are identified as such in the cleaning script and audit log.

## Dates and reliability

Snapshot timestamps describe the database extract, not the latest edit or real-world verification of every object. `last_verified_at` remains unset without independent verification. OpenStreetMap is a community map and may contain errors, omissions, outdated tags and overlapping representations of one place. Centroids for ways/relations are bounding-box centers, not verified entrances.
