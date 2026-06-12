---
name: Orval schema naming collision — avoid "Body" suffix on component schemas
description: Naming an OpenAPI component schema with the "Body" suffix (e.g. ReassignCustomersBody) collides with the Zod schema orval auto-generates from the operationId + "Body", causing duplicate export errors in api-zod.
---

## Rule
Never name OpenAPI `components/schemas` entries with a "Body" suffix when there is a corresponding operation using that schema as a request body.

**Why:** Orval generates two things from a POST operation:
1. A TypeScript type named after the `$ref` schema (e.g. `ReassignCustomersBody` in `generated/types/`)
2. A Zod schema named `<OperationId>Body` (e.g. `ReassignCustomersBody` from operationId `reassignCustomers`)

When the schema name matches the generated Zod name, both are exported with the same identifier, causing `lib/api-zod/src/index.ts` to fail typecheck with "Module has already exported a member named X".

**How to apply:** Use the "Input" suffix for request body schemas (e.g. `ReassignCustomersInput` instead of `ReassignCustomersBody`). The TypeScript type becomes `ReassignCustomersInput` while the Zod schema remains `ReassignCustomersBody` — no collision.
