# Recursion Lab

Live app: https://iamnotkaidan.github.io/final-exam-gyurler/

Shows how recursion works: the result, the number of calls, the call trace, and a plain version next to a memoized one.

## My card

- **Student:** Kamil Gyurler Ali (No 14)
- **Project:** 4. Recursion Lab
- **Theme:** Cyber Neon on the card. The final design is a minimal light theme with animated trees; the neon version is in the commit history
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
| Recursion instead of a loop on the page | `addRows`, `addCells`, `addChartRows` in `app.js` |
| Tree built from the trace | `buildCallTree` in `logic.js` |
| Recursive drawing of the call trees | `drawCall`, `drawCallBranches` in `trees.js` |
| Living tree of fibonacci(10) | `drawBranch` in `trees.js` |
| Closure with the state of the animation | `createTreePlayer` in `trees.js` |
| Async database work | `saveRun`, `loadHistory` in `app.js` |
| Table and RLS policies | `schema.sql` |
| Self-tests | `tests.html` |

## AI log

AI used: Claude Code. My prompts were in Russian, the English meaning is next to them.

1. Prompt: "распиши что нужно сделать" (explain what needs to be done, with the exam PDF attached)
2. Prompt: "Начинай" (start building, after the AI described the plan for my project No 14)
3. Prompt: "у меня подключен гитхаб, создай репозиторий по требованиям pdf файла" (create the repository by the rules in the PDF)

Mistake of the AI and how it was fixed: in the first version the form could be sent before `app.js` was loaded, so the page just reloaded and showed no result. A browser test found it. Now the Run button is `disabled` in `index.html`, and `app.js` turns it on when it is ready.
