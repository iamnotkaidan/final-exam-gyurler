# Recursion Lab

Live app: https://iamnotkaidan.github.io/final-exam-gyurler/

Shows how recursion works: the result, the number of calls, the call trace, and a plain version next to a memoized one.

## My card

- **Student:** Kamil Gyurler Ali (No 14)
- **Project:** 4. Recursion Lab
- **Theme:** Cyber Neon (dark, green accent)
- **Data:** Factorial and Fibonacci
- **Special rule:** stop at 5000 calls with a warning

## Concept map

| Idea | Where in code |
|---|---|
| Recursion and base case | `factorial`, `fibonacci` in `logic.js` |
| Closure cache (memoization) | `createMemoFactorial`, `createMemoFibonacci` in `logic.js` |
| Closure with private data | `createTracker` in `logic.js` |
| Limit of 5000 calls | `CALL_LIMIT` and `enter` in `logic.js` |
| Custom error class | `CallLimitError`, caught in `measure` in `logic.js` |
| Input check | `parseInput` in `logic.js` |
| Recursion instead of a loop on the page | `addRows`, `addCells` in `app.js` |
| Async database work | `saveRun`, `loadHistory` in `app.js` |
| Table and RLS policies | `schema.sql` |
| Self-tests | `tests.html` |

## AI log

1. Prompt: TODO
2. Prompt: TODO
3. Prompt: TODO

Mistake of the AI and how I fixed it: TODO
