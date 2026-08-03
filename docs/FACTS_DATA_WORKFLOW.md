# Full Cut & Fill Facts Data Workflow

This boundary was derived from visual review of:

- `Cut and Fill Report Template.pdf` (20 pages)
- `รายงาน Cut _ Fill_DOH.2182_อุบล_บริษัท ส.เขมราฐอินดัสตร, updated.pdf`
  (25 pages)

## 1. Initial intake: field and project sources

Record these before analysis starts:

| Source | Typical format | Facts produced |
| --- | --- | --- |
| Project brief / contract | PDF, XLSX, manual | project, client, route, province, survey scope |
| Alignment / design model | DWG | chainage, design surface, route geometry |
| Station volume table | CSV | station cut, fill, cumulative and net series |
| Orthomosaic | TIF | route/site visual and coverage evidence |
| DTM / DSM / DEM | TIF | existing-ground surface |
| Point cloud | LAS, LAZ | measured elevation source |
| Contours | SHP, DWG | elevation/context source |
| Ground control points | CSV | control-point coordinates and elevations |
| GNSS / base station report | PDF | coordinate reference and control evidence |
| Processing QA report | PDF | RMSE, checkpoints, accuracy class and status |
| BOQ | XLSX, PDF | approved cut/fill quantities for comparison |
| Field photo / video | JPG, MP4 | supporting report visuals |

The Source Data Register records receipt and review state for every input. CSV
station rows are directly importable. Specialist geospatial/CAD formats remain
registered for traceability until a dedicated parser or processing service
produces structured values.

## 2. Facts: authoritative structured inputs and results

Facts contains:

- report/project/client identity;
- highway, route, province, restrictions and factual project notes;
- survey date, segments, station limits, coordinates and distances;
- existing/design surface names, processing software, coordinate reference,
  vertical datum, AEA cross-section interval and volume unit;
- station cut/fill/net values imported from CSV or entered manually;
- calculated results for Average End Area and Surface to Surface;
- BOQ source values and calculated differences;
- measured QA values: RMSE Z, check-point count, accuracy class, standard and
  pass/review/fail status.

## 3. Automation: derived, not manually duplicated

Automation should calculate or populate:

- interval and cumulative station values where the source columns permit;
- total cut, total fill, net volume and net classification;
- differences and percentage differences between calculation methods;
- BOQ differences;
- dominant cut/fill ranges and station rankings;
- linked tables, charts, KPI cards and segment references;
- truck-trip counts after an analyst chooses truck assumptions in Body.

Derived values should not be copied into multiple editable fields.

## 4. Body: analyst and designer refinement

Keep these out of Facts:

- executive summaries and interpretation;
- key findings and risk statements;
- reasons for differences between methods;
- mass-haul recommendations and source/destination pairing;
- truck type, load efficiency and operational assumptions;
- caveats, limitations and engineering qualification;
- image selection, captions, credits and page composition;
- client-facing wording, recommendations, approvals and signatures;
- deliverable descriptions and links.

These remain editable report components because they require professional
judgment, project context or presentation decisions rather than source truth.
