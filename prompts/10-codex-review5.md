You are the reviewer for uz-mcp (read-only: do NOT modify files). Round 4 findings: prompts/08-codex-review4.out.txt. The coder REPLACED the quote logic with a deterministic contract A-E documented at the top of src/lib/transliterate.ts (amended per prompts/09-agy-fix4.md). Changes = `git diff` (staged = before, working tree = after).
1. Verify all round-4 findings are fixed or now fall under the documented contract.
2. Check the code actually implements contract A-E exactly, and look for NEW real bugs (crashes, lost/duplicated chars, broken native Uzbek words, numbers).
ACCEPTANCE: PASS if no BUG remains. Behaviour that follows the documented contract (e.g. ambiguous quoting like ‘TOG’) is NOT a bug. Missing Russian-loanword dictionary entries are NIT and do not block PASS.
Output: findings (BUG/NIT, file:line, input -> actual -> expected), then PASS or FIX-REQUIRED. Max 200 words.
