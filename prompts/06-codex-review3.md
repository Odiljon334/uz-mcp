You are the reviewer for uz-mcp (read-only: do NOT modify files). Final review of stage 1. Round 2 findings: prompts/04-codex-review2.out.txt. Coder fix report: prompts/05-agy-fix2.out.txt. Changes since round 2 = `git diff` (staged = before, working tree = after).
1. Verify every round-2 finding is fixed by probing real outputs.
2. Look for NEW real bugs or regressions (crashes, lost/duplicated characters, broken case, broken native-Uzbek words, quotes, numbers).
ACCEPTANCE CRITERIA: verdict is PASS if no BUG remains and native Uzbek words transliterate correctly. Additional Russian-loanword spellings not in the dictionary are a documented, accepted limitation: list them as NIT (dictionary candidates), they do NOT block PASS.
Output: findings (severity BUG/WRONG-RULE/NIT, file:line, input -> actual -> expected), then PASS or FIX-REQUIRED. Max 250 words.
