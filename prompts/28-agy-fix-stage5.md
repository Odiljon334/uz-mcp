You are the coder for uz-mcp. Reviewer findings for stage 5: prompts/27-codex-review-stage5.out.txt. Decisions by the product owner:
- Finding 1 (validate_id valid:false not isError) is REJECTED: an invalid ID is a successful validation result, not a tool failure. Keep it. Just make the tool description say explicitly: "returns valid:false with reasons for invalid input; isError is only for malformed requests".
- Finding 2: make every tool's input schema strict — unknown fields -> isError:true with message naming the unknown field. Add a test.
- Finding 3: uz_calendar description must state coverage honestly: fixed statutory holidays verified from 2000; movable holidays (Hayit) and decree transfers verified only for 2023-2026; outside that, known:false is returned for those parts. Add a test that the 2030 response contains known:false and the description mentions 2023-2026.
- NIT: fix the so\'m escaping in the description.
Run npm test, npm run typecheck, npm run build, node scripts/smoke.mjs until all pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print changes, test count, pass/fail.
