"use strict";
const $ = (id) => document.getElementById(id),
  percent = (v) => (100 * v).toFixed(2) + "%";
let data,
  budget = 122,
  allocation,
  side = "lower",
  timer = null,
  active = -1,
  traceCursor = -1;
const motion = matchMedia("(prefers-reduced-motion: reduce)"),
  tabValues = new Map(),
  noteKey = "question-ledger:note:v1";
let noteIsPersistent = true;
function readNote() {
  if (tabValues.has(noteKey)) return tabValues.get(noteKey);
  try {
    return localStorage.getItem(noteKey);
  } catch {
    noteIsPersistent = false;
    return null;
  }
}
function writeNote(value) {
  try {
    localStorage.setItem(noteKey, value);
    tabValues.delete(noteKey);
    noteIsPersistent = true;
    return true;
  } catch {
    tabValues.set(noteKey, value);
    noteIsPersistent = false;
    return false;
  }
}
function noteMessage() {
  const saved = readNote();
  $("note-status").textContent =
    saved === null
      ? noteIsPersistent
        ? "No saved note yet."
        : "Browser storage is unavailable. Download a copy to keep your note."
      : noteIsPersistent
        ? "Saved note loaded from this browser."
        : "Note kept in this tab until you reload or close it. Download a copy to keep it.";
}
function syncMotion() {
  if (motion.matches) stop();
  $("explain").hidden = motion.matches;
}
function describeWeight() {
  const p = participants()[active];
  $("weight-status").textContent = p
    ? `P${p.pid}: each allocated error contributes 1 ÷ (20 × ${p.questions}) to the participant mean. This is a hypothetical allocation.`
    : "";
}
function nextWeight() {
  stop();
  traceCursor = (traceCursor + 1) % 20;
  active = traceCursor;
  render();
  describeWeight();
}
async function hash(bytes) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
function stop() {
  clearInterval(timer);
  timer = null;
  active = -1;
  $("explain").textContent = "Play weight trace";
  document
    .querySelectorAll("#participants .active")
    .forEach((e) => e.classList.remove("active"));
}
function participants() {
  return [...data.source.participants].sort((a, b) => a.pid - b.pid);
}
function currentMean() {
  return (
    participants().reduce(
      (sum, p) => sum + allocation[p.pid] / p.questions,
      0,
    ) / 20
  );
}
function endpoint(which) {
  stop();
  traceCursor = -1;
  $("weight-status").textContent = "";
  side = which;
  allocation = { ...data.analysis.envelope[which][budget].allocation };
  render();
}
function render() {
  const e = data.analysis.envelope,
    lo = e.lower[budget].rate,
    hi = e.upper[budget].rate,
    mean = currentMean();
  $("budget").value = budget;
  $("budget-value").textContent = budget + " / 626 questions";
  $("budget-context").textContent =
    budget === 122
      ? "Published total: 43 partially incorrect + 79 incorrect responses. Participant allocation remains hypothetical."
      : "Counterfactual total. This setting is not a new observed result.";
  $("original").textContent = percent(data.analysis.pooled_answerable);
  $("pooled").textContent = percent(budget / 626);
  $("lower").setAttribute("aria-pressed", String(side === "lower"));
  $("upper").setAttribute("aria-pressed", String(side === "upper"));
  $("allocation-status").textContent =
    `Hypothetical participant mean: ${percent(mean)} · compatible range ${percent(lo)}–${percent(hi)}.`;
  const x = (v) => 80 + 800 * v;
  $("range").innerHTML =
    `<svg viewBox="0 0 960 170" role="img" aria-label="Compatible participant mean from ${percent(lo)} to ${percent(hi)}. Current hypothetical allocation ${percent(mean)}. Not a confidence interval."><text x="80" y="24" fill="#202f44" font-size="16">Equally weighted participant mean · identification range</text><line x1="80" x2="880" y1="80" y2="80" stroke="#8590a0"/><line x1="${x(lo)}" x2="${x(hi)}" y1="80" y2="80" stroke="#8a4429" stroke-width="12"/><circle cx="${x(mean)}" cy="80" r="9" fill="#fbf9f4" stroke="#202f44" stroke-width="3"/><text x="80" y="125" fill="#47576b" font-size="16">0%</text><text x="840" y="125" fill="#47576b" font-size="16">100%</text><text x="80" y="155" fill="#202f44" font-size="16">Bounds ${percent(lo)}–${percent(hi)} · selected allocation ${percent(mean)}</text></svg>`;
  const container = $("participants");
  container.replaceChildren();
  for (const [i, p] of participants().entries()) {
    const row = document.createElement("div");
    row.className = "row" + (i === active ? " active" : "");
    const id = document.createElement("strong");
    id.textContent = "P" + p.pid;
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.setAttribute("role", "img");
    bar.setAttribute(
      "aria-label",
      `Hypothetical: ${allocation[p.pid]} documented errors in ${p.questions} questions for P${p.pid}`,
    );
    const fill = document.createElement("span");
    fill.style.width = (allocation[p.pid] / p.questions) * 100 + "%";
    bar.append(fill);
    const text = document.createElement("small");
    text.textContent = `${allocation[p.pid]} / ${p.questions} questions · ${percent(allocation[p.pid] / p.questions)}`;
    row.append(id, bar, text);
    container.append(row);
  }
}
async function load() {
  $("status").textContent = "Checking the saved public counts and bounds…";
  stop();
  $("workspace").hidden = true;
  $("retry").hidden = true;
  try {
    const m = await fetch("manifest.json", { cache: "no-store" });
    if (!m.ok) throw Error("Manifest HTTP " + m.status);
    const manifest = await m.json(),
      r = await fetch("study.json");
    if (!r.ok) throw Error("Data HTTP " + r.status);
    const raw = await r.arrayBuffer();
    if ((await hash(raw)) !== manifest["study.json"])
      throw Error("Saved data checksum mismatch");
    data = JSON.parse(new TextDecoder().decode(raw));
    if (data.source.participants.reduce((s, p) => s + p.questions, 0) !== 626)
      throw Error("Source margin mismatch");
    for (const id of ["from", "to"]) {
      $(id).replaceChildren();
      for (const p of participants()) {
        const o = document.createElement("option");
        o.value = p.pid;
        o.textContent = "P" + p.pid + " · " + p.questions + " questions";
        $(id).append(o);
      }
    }
    $("from").value = "20";
    $("to").value = "3";
    $("note").value = readNote() || "";
    noteMessage();
    $("workspace").hidden = false;
    $("status").textContent =
      "Verified · 20 participants · 626 questions · 627 exact budget states.";
    endpoint("lower");
    syncMotion();
  } catch (e) {
    $("workspace").hidden = true;
    $("status").textContent = "Could not load verified results: " + e.message;
    $("retry").hidden = false;
  }
}
$("retry").onclick = async () => {
  await load();
  if (!$("workspace").hidden) $("budget").focus();
};
$("budget").oninput = (e) => {
  budget = Number(e.target.value);
  endpoint(side === "upper" ? "upper" : "lower");
};
$("reset").onclick = () => {
  budget = 122;
  endpoint("lower");
};
$("lower").onclick = () => endpoint("lower");
$("upper").onclick = () => endpoint("upper");
$("transfer").onclick = () => {
  stop();
  const from = $("from").value,
    to = $("to").value,
    p = participants().find((p) => String(p.pid) === to);
  if (from === to || allocation[from] < 1 || allocation[to] >= p.questions) {
    $("allocation-status").textContent =
      "No transfer made: choose different participants, a nonempty source and a target with free capacity.";
    return;
  }
  allocation[from]--;
  allocation[to]++;
  side = "custom";
  render();
};
$("explain").onclick = () => {
  if (timer) {
    stop();
    render();
    return;
  }
  if (motion.matches) return;
  active = 0;
  traceCursor = 0;
  $("explain").textContent = "Stop weight trace";
  render();
  describeWeight();
  timer = setInterval(() => {
    active++;
    if (active >= 20) {
      stop();
      render();
      return;
    }
    traceCursor = active;
    render();
    describeWeight();
  }, 500);
};
$("next").onclick = nextWeight;
motion.addEventListener("change", syncMotion);
$("note").addEventListener("focus", stop);
$("note").addEventListener("input", () => {
  stop();
  $("note-status").textContent =
    $("note").value === (readNote() || "")
      ? "Current note matches the saved value."
      : "Unsaved note edits. Save or download a copy to keep them.";
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((e) => {
  if (!e[0].isIntersecting && timer) {
    stop();
    render();
  }
}).observe($("participants"));
$("save").onclick = () => {
  stop();
  $("note-status").textContent = writeNote($("note").value)
    ? "Note saved in this browser."
    : "Note kept in this tab until you reload or close it. Browser storage is unavailable; download a copy.";
};
$("cancel").onclick = () => {
  stop();
  $("note").value = readNote() || "";
  noteMessage();
};
$("export").onclick = () => {
  stop();
  const saved = readNote();
  const payload = {
    application: "Question Ledger",
    paper: data.source.paper,
    pdf_sha256: data.source.pdf_sha256,
    protocol_commit: data.protocol_commit,
    question_counts: participants(),
    documented_error_total: budget,
    budget_is_observed: budget === 122,
    allocation_is_hypothetical: true,
    allocation,
    participant_mean: currentMean(),
    identification_bounds: {
      lower: data.analysis.envelope.lower[budget].fraction,
      upper: data.analysis.envelope.upper[budget].fraction,
    },
    estimand: data.analysis.estimand,
    assumptions:
      "Only published per-participant question capacities and total documented false responses; no diary labels inferred.",
    data_request: [
      "Per-participant answerable-question counts",
      "Per-participant response-category counts",
      "Denominator definitions and privacy-preserving aggregate cross-tab",
    ],
    note: $("note").value,
    note_is_saved: saved !== null && $("note").value === saved,
    note_storage:
      saved === null
        ? noteIsPersistent
          ? "none"
          : "unavailable"
        : noteIsPersistent
          ? "browser"
          : "tab",
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `question-ledger-${budget}-${side}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("note-status").textContent =
    "Download requested. The JSON includes the current allocation, assumptions, note and data-request checklist.";
};
load();
