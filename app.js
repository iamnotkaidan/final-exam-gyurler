// app.js: page and database. The rules are in logic.js.

// Values from Supabase. Only the public (anon / publishable) key, never service_role.
const SUPABASE_URL = "https://dheareiqcdzxnmcatvxq.supabase.co";
const SUPABASE_KEY = "sb_publishable_sVE7k3iUIQei9ahCa6VJAA_1ZUajqKZ";

const $ = (id) => document.getElementById(id);
const db = connect();

function connect() {
  if (SUPABASE_URL.startsWith("YOUR_") || !window.supabase) return null;
  return window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// type: "", "success", "warning" or "error"
function showMessage(id, text, type = "") {
  $(id).textContent = text;
  $(id).className = `message ${type}`;
  $(id).hidden = text === "";
}

function formatTime(ms) {
  return ms < 0.1 ? "under 0.1" : ms.toFixed(1);
}

function describe(version) {
  const calls = version.stopped ? `stopped at ${version.calls} calls` : `${version.calls} calls`;
  return `${calls}, ${formatTime(version.timeMs)} ms`;
}

function compareNote(run) {
  if (run.plain.stopped) return "The plain version repeats the same work again and again. The cache avoids that.";
  if (run.plain.calls > run.memo.calls) return `The cache saved ${run.plain.calls - run.memo.calls} calls.`;
  return "Same number of calls: here no value is needed twice, so the cache cannot help.";
}

function showResult(run) {
  const most = Math.max(run.plain.calls, run.memo.calls);
  const result = String(run.result);
  $("result-title").textContent = `${run.name}(${run.n})`;
  $("result-value").textContent = result;
  $("result-value").classList.toggle("long", result.length > 40);
  $("plain-numbers").textContent = describe(run.plain);
  $("memo-numbers").textContent = describe(run.memo);
  $("plain-bar").style.width = `${(run.plain.calls / most) * 100}%`;
  $("memo-bar").style.width = `${(run.memo.calls / most) * 100}%`;
  $("compare-note").textContent = compareNote(run);
  $("plain-trace").textContent = run.plain.trace.join("\n");
  $("memo-trace").textContent = run.memo.trace.join("\n");
  showMessage(
    "limit-warning",
    run.plain.stopped
      ? `Warning: the plain version was stopped at ${CALL_LIMIT} calls. The result comes from the memoized version.`
      : "",
    "warning"
  );
  $("result").hidden = false;
}

async function saveRun(run) {
  const { error } = await db.from("runs").insert({
    function_name: run.name,
    input: run.n,
    result: String(run.result),
    plain_calls: run.plain.calls,
    memo_calls: run.memo.calls,
    plain_ms: run.plain.timeMs,
    memo_ms: run.memo.timeMs,
    stopped: run.plain.stopped,
  });
  if (error) throw error;
}

// Recursive instead of a loop: adds one cell, then the rest.
function addCells(row, values, i = 0) {
  if (i === values.length) return;
  row.insertCell().textContent = values[i];
  addCells(row, values, i + 1);
}

function addRows(runs, i = 0) {
  if (i === runs.length) return;
  const run = runs[i];
  addCells($("history-rows").insertRow(), [
    `${run.function_name}(${run.input})`,
    shorten(run.result),
    run.stopped ? `${run.plain_calls} (stopped)` : run.plain_calls,
    run.memo_calls,
    formatTime(run.plain_ms),
    formatTime(run.memo_ms),
    new Date(run.created_at).toLocaleString(),
  ]);
  addRows(runs, i + 1);
}

async function loadHistory() {
  if (!db) {
    showMessage("history-status", "The database is not connected. Add the Supabase URL and key in app.js.", "error");
    return;
  }
  const { data, error } = await db
    .from("runs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error(error);
    showMessage("history-status", "Could not load the history. Check your connection and reload the page.", "error");
    return;
  }
  $("history-rows").replaceChildren();
  addRows(data);
  $("history-wrap").hidden = data.length === 0;
  showMessage("history-status", data.length === 0 ? "No runs yet. Run a function to save the first one." : "");
}

async function handleSubmit(event) {
  event.preventDefault();
  const input = parseInput($("number-input").value);
  $("number-input").setAttribute("aria-invalid", String(!input.ok));
  if (!input.ok) {
    showMessage("status", input.message, "error");
    return;
  }
  const run = runExperiment($("function-select").value, input.value);
  showResult(run);
  if (!db) {
    showMessage("status", "Done, but not saved: the database is not connected.", "warning");
    return;
  }
  $("run-button").disabled = true;
  showMessage("status", "Saving the run...");
  try {
    await saveRun(run);
    showMessage("status", "Run saved.", "success");
    await loadHistory();
  } catch (error) {
    console.error(error);
    showMessage("status", "The result is ready, but the run was not saved. Try again.", "error");
  } finally {
    $("run-button").disabled = false;
  }
}

$("run-form").addEventListener("submit", handleSubmit);
$("run-button").disabled = false; // off in index.html until this script is ready
loadHistory();
