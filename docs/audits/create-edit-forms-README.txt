BELIVRHQ CREATE / EDIT FORM AUDIT — 28 NOVEMBER 2026

Open index.html to browse and compare the full inventory offline.

90 catalogued form/editor/supporting families.
89 families have rendered visual evidence; the disabled offline workspace editor is documented from source.
381 form screenshots, including desktop/mobile, create/edit, guided sections, provider/channel choices, generated question types and scrolling views.
All 404 TSX source files were scanned; 171 files with form/control/overlay evidence were classified. The 90 named families link to 82 principal source files.

FILES
index.html — searchable report, screenshots, comparison tool and reusable-component guidance
create-edit-forms-inventory.txt — complete human-readable list, fields and variations
create-edit-forms-inventory.csv — one row per catalogued family
create-edit-form-fields.csv — source control attributes, bindings, choices, conditions and source lines; composite wrappers and nested controls can both appear
create-edit-forms-data.json — complete structured evidence: source schemas, defaults, submit logic, modes, permissions, helper composition, source hashes and capture metadata
screens/ — the 381 form captures
captures/ — per-capture field/surface metadata
fonts/ — the application's local fonts used by the report

SCOPE
This is a source and UI inventory, not a backend mutation test. Captures use fixture records in an isolated preview of the real form components. No form is saved to the real backend. The authenticator setup picture uses an explicitly fake setup response.

Families include nested editors, hosts, preview-only controls and retained implementations; they are not a count of independent persisted-create pages. Variation entries list branches/axes rather than every possible combination of dynamic data values. Public/custom forms are documented through their eight field types and intake/provider definitions.

The report describes two shared presenters (ModalForm and PageForm) with reusable domain field sections. It does not replace application forms.
