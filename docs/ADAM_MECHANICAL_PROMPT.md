# Adam.new prompt — LumaSense Motor M1 mechanical concept

Design a **parametric preliminary mechanical concept** for the ESP32-S3-based LumaSense Motor M1 motor-condition monitoring node. Prepare editable CAD and the deliverables listed below for engineering review, not fabrication. Clearly label the design **prototype concept / dimensions unvalidated / not approved for manufacture or operation**.

## Design basis and limitations

- Use a provisional external enclosure envelope of **80 × 60 × 40 mm**. Make overall dimensions, wall thickness, mounting interfaces, board locations, seal geometry and clearances named parameters. Target **2.5–3.0 mm walls**, adjusted locally where engineering requires.
- No actual motor, sensor board, battery, connector or other hardware has been measured. Do not present assumed dimensions or component models as verified. Create adjustable placeholders, document every assumption and identify the measurements needed before release.
- The electronic architecture is based on an **ESP32-S3**. Reserve a parameterized space and mounting provisions for its board, but do not assume a specific board footprint, pinout, power design or peripheral interface.
- Provide configurations for installation near the motor **drive end (DE)** or **non-drive end (NDE)**, subject to available space and thermal conditions. Do not drill, tap, weld or otherwise modify the motor housing.

## Mechanical architecture

1. Create a two-part PETG or ASA enclosure with an accessible lid, captive or retained lid fasteners where practical, serviceable internal supports and sufficient clearances for assembly, wiring and tool access. Recommend print orientation and local reinforcement; avoid relying on unsupported printed threads for repeated servicing.
2. Provide a **rigid metal base / mounting insert** with a short, stiff and repeatable mechanical load path from the motor surface to the **IIS3DWB vibration sensor**. Locate the sensor as close as practical to this path and specify its intended rigid attachment to the metal insert, subject to actual board layout and electrical isolation requirements. Do not route the vibration path primarily through a flexible lid, foam, adhesive pad or long plastic standoffs.
3. Design two interchangeable, non-destructive mounting concepts:
   - An adjustable bracket using a suitable **existing motor screw or threaded feature**; identify assumptions about screw size, engagement, torque, surface geometry and access. Do not compromise the original fastener's function; installation requires motor manufacturer / qualified engineer approval.
   - A removable **magnetic mount** with a suitable metal contact interface and retention strategy. Treat magnet strength, temperature rating, slip resistance, safety retention and vibration-frequency response as unverified. Require experimental comparison with the existing-screw mount before accepting magnetic vibration measurements.
4. Allow mounting on realistic curved or irregular motor surfaces using a parameterized interface or interchangeable adapters, without assuming a particular motor frame. Avoid obstructing cooling airflow, shaft, fan, guards, maintenance access or nameplate.
5. Include adjustable locations and mounting provisions for the sensor electronics, power source, wiring and any antenna or connectors; represent unspecified components as labeled placeholders. Accommodate the IIS3DWB orientation and document the sensor axes relative to the enclosure and motor. Avoid inventing electrical interfaces or fixed component dimensions.
6. Provide a **temperature sensor mounting provision** that makes repeatable thermal contact with the motor surface, such as a mechanically retained probe or contact pad, thermally coupled and electrically insulated as appropriate. Isolate it from internal electronics heat where practical; provide cable strain relief and document that the reading is surface temperature, not winding temperature. Sensor type and exact dimensions remain to be selected.
7. Include a replaceable lid gasket and appropriate sealing around any cable entries. Specify a preliminary gasket groove and compression target as adjustable values subject to gasket selection and testing. Design for environmental protection, but **do not claim an IP rating** without appropriate validation.
8. Allow for an **optional second accelerometer** at the other motor end, so DE and NDE can each be monitored. Provide an adjustable remote sensor mounting concept with its own short, stiff path to the local motor surface, plus protected cable routing, strain relief, appropriate electrical isolation and separation from power cables and hot or moving parts. Do not assume the second sensor, cable length, connector or interface has been selected. If two sensors are connected through the same FPGA, document that as an unverified architecture option: shared FPGA connection alone does **not** establish simultaneous sampling or synchronization; confirm the actual acquisition design and timing experimentally.
9. Reserve optional provisions for RPM measurement using a stationary Hall or optical sensor, or an interface to an existing variable-frequency drive, subject to electrical and mechanical design validation. Do **not** add magnets, targets, fasteners or other attachments to rotating parts without explicit authorization and a separate safety review. Do not assume an existing target or drive output is available. Keep any sensor and wiring clear of rotating components and guards; drive-interface isolation and compatibility must be verified.
10. Reserve adjustable placeholder space for a DS18B20 probe, optional microSD, three LEDs, serviceable USB / 5 V power connector and optional external SCT-013 connector. Include protected wiring channels, cable glands and strain relief; do not infer electrical isolation from enclosure design.
11. Use matte graphite and restrained electric-blue accents, with LumaControl and LumaSense Motor M1 identifiers and clear X/Y/Z axis marks. Minimize unnecessary FDM support and make printable parts replaceable. The rigid measurement path takes precedence over appearance.

## Engineering and verification

- State units in mm and define a dimensioned coordinate system. Specify preliminary general tolerances appropriate for printed PETG / ASA, tighter functional fits only where necessary, clearance for fasteners, and allowances for printer variation, shrinkage and thermal expansion. Mark all values as provisional until print and assembly trials.
- Identify candidate metal insert material, thickness, fasteners and contact-surface preparation as assumptions, with corrosion and galvanic compatibility considered. Ensure no electrical short to the motor.
- Identify mounting loads, expected motor surface temperature, vibration spectrum, resonance, magnet holding force, enclosure clearance, gasket compression and service environment as validation inputs, not established facts. Recommend bench and motor tests including vibration transfer / frequency response for both mounts, retention, thermal exposure, fit and sealing.
- Flag any conflict between the requested envelope and actual components or a robust sensor path rather than silently enlarging the design or claiming compliance.
- Prioritize safe operation: installation and inspection require appropriately qualified personnel, isolation and lockout of hazardous energy, and compliance with motor manufacturer instructions and applicable safety rules. Never operate with guards removed or use this concept until the installation and its electrical, mechanical and thermal safety have been independently reviewed and validated. All dimensions remain unvalidated prototype assumptions; these deliverables are not authorization for fabrication.

## Deliverables

- Native editable parametric CAD assembly and individual part files, plus **STEP** exports of the assembly and each part.
- Print-ready **STL** files for each printable part, with orientation and material notes.
- Dimensioned manufacturing / assembly drawings in PDF, including critical interfaces, tolerances, section views of the gasket and rigid vibration path, and DE / NDE mounting configurations.
- A **BOM** identifying proposed materials, quantities, fasteners, gasket, metal insert, magnet and placeholder electronics; distinguish selected parts from assumptions and items requiring measurement.
- A short assumptions, open questions and validation checklist, including required on-site measurements and any design limitations.
- An exploded assembly view, installation illustration and photorealistic rendering for review, separate from engineering drawings.

This request is for a proposed design only: do not claim that hardware has been measured, that tests have passed, or that external CAD has already been created.
