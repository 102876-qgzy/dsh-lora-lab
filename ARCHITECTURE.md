# Architecture / 实现原理

## Components

```text
DeepSeek Harness native sidebar & main panel
            ↓ Host Typert RPC (owner-only)
    Native job manager (single active job)
            ↓ explicit request-local lora scales
     llama.cpp /completion, /v1/chat/completions
            ↓
   compare / grid or beam search / holdout validation
            ↓
          JSON + HTML reports
```

- `src/client.js`: prebuilt Harness lazy-CJS client bundle from the `ui/` templates
- `scripts/build-client.mjs`: deterministic client generation, no external web server
- `src/native-remote.js` and `src/typert.js`: host RPC service with explicit owner and payload bounds
- `src/native-jobs.js`: bounded asynchronous jobs, cancellation and lifecycle cleanup
- `src/lab.js`: endpoint validation, request-local scale materialization, response checks and A/B scoring
- `src/search.js`: exact grid or beam search, independent validation, pairwise interaction analysis
- `src/report.js`: offline report generation with escaped data

## The scoring and weight model

With compatible low-rank adapters, the inference engine applies a weighted LoRA update conceptually represented by W + Σ(sᵢ ΔWᵢ). LoRA Lab sends scale values to llama.cpp; the change occurs in its inference calculation, not in the original base-model file

For requests whose response includes `generation_settings.lora`, the requested and returned scales are checked. A mismatch is an error. If an endpoint does not return resolved scales, the report marks confirmation unavailable rather than claiming proof

Pairwise interaction: I = S(A+B) − S(A) − S(B) + S(0). We additionally compare the pair to the better singleton when labelling conflict or synergy. This is behavior-level interaction on the measured validation dataset, not matrix analysis or statistical significance

## Reproduce experiments

Use the pinned model/adapter files in [QUICKSTART.md](../QUICKSTART.md), the model hashes in the source archive, and examples/experiment.json or examples/search.json. Record engine build and hardware. Same configuration hash is not a guarantee of same model files

Run the unit tests with `npm test`. A browser regression against the actual DSH UI and llama.cpp is available in `tests/native-browser.py`. Evidence includes screenshots, per-request JSON and completed HTML reports. Previous version results are kept in versioned evidence folders

## Safety and boundaries

Only local literal loopback model endpoints, no redirects, no model downloads or paid API requests initiated by the plugin. The UI uses official Harness remote calls and the Host rejects non-owner callers. No global adapter writes, arbitrary command execution or remote inference routing. No persistent prompt storage or telemetry; export results manually
