---
name: Orval mutator path resolution
description: The mutator path in orval.config.ts is resolved relative to the output workspace directory, not the config file location.
---

## Rule
In `orval.config.ts`, the `mutator.path` is resolved relative to the `output.workspace` directory, not the config file's directory.

**Why:** Orval's `normalizeMutator()` calls `path.resolve(workspace, mutatorPath)`. If `workspace` is `"../api-client-react/src"` (resolves to `lib/api-client-react/src/`) and mutator path is `"../api-client-react/src/custom-fetch.ts"`, you get `lib/api-client-react/api-client-react/src/custom-fetch.ts` — wrong.

**How to apply:** With `output.workspace = "../api-client-react/src"`, set `mutator.path = "./custom-fetch.ts"` (relative to that workspace). The custom-fetch.ts lives at the workspace root.
