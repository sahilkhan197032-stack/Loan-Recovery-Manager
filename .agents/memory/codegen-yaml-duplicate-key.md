---
name: Codegen YAML duplicate key failure
description: Duplicate property keys in openapi.yaml silently break orval codegen — the YAML parser throws inside @scalar/json-magic, readFile catches it and returns {ok:false}, causing "Failed to resolve input" error.
---

## Rule
Never allow duplicate property keys in openapi.yaml. They cause orval codegen to fail with a cryptic "Failed to resolve input" error.

**Why:** `@scalar/json-magic@0.12.12` uses `yaml.parse()` inside `normalize()` to parse the spec file. If `yaml.parse()` throws (e.g. on duplicate keys), the outer `readFile()` catch block returns `{ok: false}`. Since no loader plugin returns a valid object, `resolveContents()` fails with "Failed to resolve input: Please provide a valid string value or pass a loader to process the input".

**How to apply:** When codegen fails with "Failed to resolve input", first check `openapi.yaml` for duplicate keys before investigating orval config or plugin issues. Run `grep -n "<property>" lib/api-spec/openapi.yaml` to find duplicates. The task merge that introduced `fileNumber` added it twice to each of: Customer, CustomerDetail, CustomerInput, CustomerUpdate schemas, plus both schema and defaultValues/reset in admin panel form pages.
