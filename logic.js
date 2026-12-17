// logic.js: all rules of Recursion Lab. No page code and no loops here.

const CALL_LIMIT = 5000; // special rule: stop at 5000 calls
const MAX_INPUT = 200; // bigger numbers get a friendly message

class CallLimitError extends Error {}

// Checks the text from the form. Returns { ok, value } or { ok, message }.
function parseInput(text) {
  const clean = String(text).trim();
  if (clean === "") return { ok: false, message: "Enter a number first." };
  if (!/^-?\d+([.,]\d+)?$/.test(clean)) return { ok: false, message: "That is not a number. Try 10." };
  if (clean.startsWith("-")) return { ok: false, message: "Use 0 or a positive number." };
  if (!/^\d+$/.test(clean)) return { ok: false, message: "Use a whole number, without a decimal part." };
  if (Number(clean) > MAX_INPUT) {
    return { ok: false, message: `That number is too big for the lab. Use ${MAX_INPUT} or less.` };
  }
  return { ok: true, value: Number(clean) };
}

// Long results are shortened so the trace stays readable.
function shorten(value) {
  const text = String(value);
  if (text.length <= 20) return text;
  return `${text.slice(0, 6)}...${text.slice(-4)} (${text.length} digits)`;
}

// Closure: calls and trace are private, only these functions can change them.
function createTracker(limit = CALL_LIMIT) {
  let calls = 0;
  const trace = [];
  return {
    enter(name, n, depth) {
      if (calls >= limit) throw new CallLimitError(`Stopped at ${limit} calls.`);
      calls += 1;
      trace.push(`${"  ".repeat(depth)}${name}(${n})`);
      return trace.length - 1;
    },
    leave(line, value, note = "") {
      trace[line] += ` = ${shorten(value)}${note}`;
      return value;
    },
    getCalls: () => calls,
    getTrace: () => trace,
  };
}

// Results are BigInt (1n), because big factorials do not fit in a normal number.
function factorial(n, tracker = createTracker(), depth = 0) {
  const line = tracker.enter("factorial", n, depth);
  if (n <= 1) return tracker.leave(line, 1n); // base case
  return tracker.leave(line, BigInt(n) * factorial(n - 1, tracker, depth + 1));
}

function fibonacci(n, tracker = createTracker(), depth = 0) {
  const line = tracker.enter("fibonacci", n, depth);
  if (n < 2) return tracker.leave(line, BigInt(n)); // base case
  const left = fibonacci(n - 1, tracker, depth + 1);
  const right = fibonacci(n - 2, tracker, depth + 1);
  return tracker.leave(line, left + right);
}

// Closure cache: the inner function remembers "cache" between its calls.
function createMemoFactorial() {
  const cache = new Map();
  return function memoFactorial(n, tracker = createTracker(), depth = 0) {
    const line = tracker.enter("factorial", n, depth);
    if (cache.has(n)) return tracker.leave(line, cache.get(n), " [cache]");
    const value = n <= 1 ? 1n : BigInt(n) * memoFactorial(n - 1, tracker, depth + 1);
    cache.set(n, value);
    return tracker.leave(line, value);
  };
}

function createMemoFibonacci() {
  const cache = new Map();
  return function memoFibonacci(n, tracker = createTracker(), depth = 0) {
    const line = tracker.enter("fibonacci", n, depth);
    if (cache.has(n)) return tracker.leave(line, cache.get(n), " [cache]");
    const value = n < 2
      ? BigInt(n)
      : memoFibonacci(n - 1, tracker, depth + 1) + memoFibonacci(n - 2, tracker, depth + 1);
    cache.set(n, value);
    return tracker.leave(line, value);
  };
}

const FUNCTIONS = {
  factorial: { plain: factorial, createMemo: createMemoFactorial },
  fibonacci: { plain: fibonacci, createMemo: createMemoFibonacci },
};

// Runs one version and reports value, calls, time, trace and if it was stopped.
function measure(fn, n) {
  const tracker = createTracker();
  const start = performance.now();
  let value = null;
  let stopped = false;
  try {
    value = fn(n, tracker);
  } catch (error) {
    if (!(error instanceof CallLimitError)) throw error;
    stopped = true;
  }
  const timeMs = performance.now() - start;
  return { value, stopped, timeMs, calls: tracker.getCalls(), trace: tracker.getTrace() };
}

// Plain and memoized side by side. The cache is new for every run, so it is fair.
function runExperiment(name, n) {
  const plain = measure(FUNCTIONS[name].plain, n);
  const memo = measure(FUNCTIONS[name].createMemo(), n);
  return { name, n, plain, memo, result: plain.stopped ? memo.value : plain.value };
}

// Turns a call trace into a tree, so the page can draw it. Every node knows its
// order, depth, its row (leaves are numbered 0, 1, 2...) and the calls it made.
function buildCallTree(trace) {
  let next = 0;
  let leaves = 0;
  let maxDepth = 0;
  const depthOf = (line) => (line.length - line.trimStart().length) / 2;

  function readNode() {
    const order = next; // the number of this call: 0, 1, 2...
    const line = trace[next];
    const depth = depthOf(line);
    next += 1;
    maxDepth = Math.max(maxDepth, depth);
    const children = readChildren(depth + 1);
    const row = children.length === 0 ? leaves : (children[0].row + children[children.length - 1].row) / 2;
    if (children.length === 0) leaves += 1;
    return { order, depth, row, children, n: line.match(/\((\d+)\)/)[1], cached: line.endsWith("[cache]") };
  }

  function readChildren(depth) {
    if (next >= trace.length || depthOf(trace[next]) !== depth) return [];
    const child = readNode();
    return [child, ...readChildren(depth)];
  }

  const root = readNode();
  return { root, leaves, maxDepth };
}
