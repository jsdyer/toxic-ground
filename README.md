# Toxic Ground

[Open Toxic Ground](https://coolcode.ca/toxic-ground/)

Explore federal inventory records across all ten provinces and three territories. Browse regional guides or [search all of Canada](https://coolcode.ca/toxic-ground/?region=all#filters).

<!-- coolcode:guide -->
Use the marine claims comparison to see where Spill Ledger and the federal inventory name the same place. A matching site links back to the relevant cases, with partial location matches labelled separately. The records do not establish a common cause.

Open Port Hope to see how spending changed while the reported management step stayed the same. At Giant Mine in Yellowknife, compare the recorded contaminants by medium. Choose a regional guide for local examples or search all of Canada. The annual chart combines reporting organizations and the table preserves their individual rows.
<!-- /coolcode:guide -->

## Coverage

The December 4, 2026 federal source contained 24,433 entries. Of these, 24,277 named a Canadian province or territory and 23,464 of those had usable coordinates. The other 156 source entries lacked a recognized regional label. The collector does not infer one from coordinates. Live totals, the download hash and regional counts are in [the edition metadata](https://coolcode.ca/toxic-ground/data/status.json).

This is a federal inventory. It includes suspected and closed sites and does not cover every contaminated property in Canada. A site point does not define a boundary or establish exposure. Counts by place or status describe the inventory and cannot establish relative risk.

Every build generates a [regional guide for Ontario](https://coolcode.ca/toxic-ground/regions/on/) and equivalent pages for the other twelve regions. The guide links filter by the exact place, custodian or status supplied by the inventory. Place labels can include unorganized areas. The main map opens in Nova Scotia. All Canada loads all thirteen files on demand. [Port Hope](https://coolcode.ca/toxic-ground/?region=ON&id=00013280#detail) and [Giant Mine](https://coolcode.ca/toxic-ground/?region=NT&id=C1048001#detail) open individual fiscal histories.

## Using the records

Choose a region or All Canada and type a place, contaminant or site number.
The opening example is in Nova Scotia. A single hit shows the status, custodian
details, reported spending and history. Find goes to the record or to the first
of multiple matches. Search from a regional page to keep that region selected.
Filters & sort shows the active choices. Reset clears the search within the region.
For example, search Nova Scotia for `00012632` to see the closed Railway Wharf
record, open its fiscal rows or follow the links to other Lunenburg records.


A Federal Property Atlas lookup compares the published province or territory and all five digits of the federal property number. Short values and the all-zero placeholder remain visible without guessing a number. Historical inventory entries can outlast their listing in the current property directory.

The unit is one federal site ID. Search names, municipalities, IDs, contaminants or media. The fiscal table preserves each reporting organization, its four total expenditure categories and its reported highest completed step. Amounts are reported CAD, summed across observations with at least one numeric value. The narrower FCSAP program funding columns are never added to these totals. Dashes denote missing fields. Site classification and inventory status are different fields. Use the consecutive-years filter to find the latest step repeated in five or more consecutive fiscal years. The count stops at a gap, missing step, conflicting steps in the same year, or a change. A repeat step is an annual observation and does not establish that work stopped. Search a property number to find linked DFRP parcels if available.

The spending chart sums available fields within each fiscal year in nominal CAD. An asterisk marks a partial year total with at least one blank amount. Missing fiscal years are omitted. Each chart uses its own scale. Compare values using the labels.

Search, filter and download every matching record. The address includes filters and the selected ID. Use Link to this site for a direct record URL without the other filters. The local Natural Earth backdrop and zoomable point groups work from the deployed files. The optional street-map switch requests tiles from OpenStreetMap. Sources without coordinates still appear in the list and export.

## Marine cases in the same area

[Compare shared places](https://coolcode.ca/spillledger/shared-places/) or open [Railway Wharf in Lunenburg](https://coolcode.ca/toxic-ground/?region=NS&id=00012632#detail). The selected site links to marine compensation cases that name its region and locality. Full place labels ignore differences in case, accents, apostrophes and spacing. A separately labelled match can use the final part of a longer location after a comma. A shared label does not establish proximity or identify the source, timing or cost of contamination.

The build publishes `data/places.json` with counts by reported place and region. The browser reads Spill Ledger’s public place index from the same origin. If the other tool is unavailable, site records still open. The comparison link carries the selected public site ID and place to keep that record visible. The Fund report covers a different population and period from the inventory. Keep compensation and site spending separate.

## Sources and verification

- [Federal Contaminated Sites Inventory](https://open.canada.ca/data/en/dataset/1d42f7b9-1549-40aa-8ac6-0e0302ff2902)

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Province and state outlines derive from the [Natural Earth 1:50m admin-1 with lakes](https://www.naturalearthdata.com/) public-domain dataset. The bundled [Leaflet](https://leafletjs.com/) license is in web/vendor/LICENSE. The street layer contains © OpenStreetMap contributors.

The site derives dates and counts from each successfully retrieved edition. A weekly GitHub Actions job fetches and validates the source files, checks the app and commits the resulting snapshot. A failed refresh leaves the last working deployment available. The static build expands checked-in regional gzip files. No registration or API key is required.

Run `python scripts/refresh.py` to retrieve sources, `python -m unittest discover -s tests` and `node --test tests/*.test.mjs` for validation, and `python scripts/build.py` to build the site. For local preview run `python -m http.server --directory dist`.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/toxic-ground/actions) with the [published freshness data](https://coolcode.ca/toxic-ground/data/status.json).
<!-- /schedule-reliability -->
