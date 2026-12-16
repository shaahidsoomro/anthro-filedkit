// anthro-fieldkit: local-first fieldwork tool.
// All data lives in localStorage under STORAGE_KEY. Nothing is sent to a server.

const STORAGE_KEY = "anthro-fieldkit/v1";

const state = load();

function emptyState() {
  return { notes: [], actors: [], links: [] };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...emptyState(), ...JSON.parse(raw) } : emptyState();
  } catch (err) {
    console.error("Could not read local data", err);
    return emptyState();
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);

// Pseudonyms: a short random code, so the UI never needs a real name.
function autoPseudonym() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return `Actor-${code}`;
}

// Display name: pseudonym only, always. Real name is kept but never shown in lists.
const displayName = (actor) => actor.label;

// ---------- Tabs ----------
document.querySelectorAll("nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    ["notes", "map", "how", "data"].forEach((name) => {
      $(`tab-${name}`).hidden = name !== btn.dataset.tab;
    });
  });
});

// ---------- Fieldnotes ----------
function renderActorSelects() {
  const options = state.actors
    .map((a) => `<option value="${a.id}">${escapeHtml(displayName(a))}</option>`)
    .join("");
  $("note-actor").innerHTML = `<option value="">No actor</option>${options}`;
  $("rel-from").innerHTML = options;
  $("rel-to").innerHTML = options;
}

function renderNotes() {
  const query = $("note-search").value.trim().toLowerCase();
  const notes = [...state.notes]
    .sort((a, b) => b.created.localeCompare(a.created))
    .filter((n) => {
      if (!query) return true;
      return n.text.toLowerCase().includes(query) || n.tags.some((t) => t.includes(query));
    });
  $("note-list").innerHTML = notes.length
    ? notes.map((n) => {
        const actor = state.actors.find((a) => a.id === n.actorId);
        const tags = n.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("");
        return `<li>
          <div class="meta">${new Date(n.created).toLocaleString()}${actor ? " · " + escapeHtml(displayName(actor)) : ""}</div>
          <p>${escapeHtml(n.text)}</p>
          <div>${tags}</div>
          <button class="danger" data-delete-note="${n.id}">Delete</button>
        </li>`;
      }).join("")
    : `<li class="meta">Your notebook is empty. Write your first fieldnote above.</li>`;
}

// ---------- Identifier check (on-device, human-reviewed) ----------
let pendingFindings = [];

function knownNamesForCheck() {
  return state.actors.map((a) => ({ realName: a.consent ? a.realName : "", label: a.label }));
}

function showFindings() {
  const text = $("note-text").value;
  pendingFindings = redact.findIdentifiers(text, knownNamesForCheck());
  $("id-review").hidden = false;
  $("id-list").innerHTML = pendingFindings.length
    ? pendingFindings.map((f) => `<li>
        <label class="check"><input type="checkbox" data-finding="${f.id}" checked>
        "<strong>${escapeHtml(f.match)}</strong>" (${escapeHtml(f.kind)}) → <code>${escapeHtml(f.suggestion)}</code></label>
      </li>`).join("")
    : `<li class="meta">No identifiers found. Still check the text yourself before saving.</li>`;
}

$("check-ids").addEventListener("click", showFindings);

$("apply-ids").addEventListener("click", () => {
  const chosen = [...$("id-list").querySelectorAll("input[data-finding]:checked")]
    .map((el) => pendingFindings.find((f) => String(f.id) === el.dataset.finding));
  $("note-text").value = redact.applyRedactions($("note-text").value, chosen.filter(Boolean));
  pendingFindings = [];
  $("id-review").hidden = true;
});

$("dismiss-ids").addEventListener("click", () => {
  pendingFindings = [];
  $("id-review").hidden = true;
});

$("note-form").addEventListener("submit", (e) => {
  e.preventDefault();
  // If the text still contains identifiers, make the student confirm before saving.
  const remaining = redact.findIdentifiers($("note-text").value, knownNamesForCheck());
  if (remaining.length && !confirm(`This note still has ${remaining.length} possible identifier(s). Save it anyway?`)) {
    return;
  }
  state.notes.push({
    id: uid(),
    created: new Date().toISOString(),
    text: $("note-text").value.trim(),
    tags: $("note-tags").value.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    actorId: $("note-actor").value || null,
  });
  save();
  e.target.reset();
  renderNotes();
});

$("note-search").addEventListener("input", renderNotes);

$("note-list").addEventListener("click", (e) => {
  const id = e.target.dataset.deleteNote;
  if (!id) return;
  state.notes = state.notes.filter((n) => n.id !== id);
  save();
  renderNotes();
});

// ---------- Ethnographic map ----------
$("actor-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const consent = $("actor-consent").checked;
  const real = $("actor-real").value.trim();
  state.actors.push({
    id: uid(),
    label: $("actor-label").value.trim() || autoPseudonym(),
    // Real name is stored only with recorded consent.
    realName: consent ? real : "",
    consent,
  });
  save();
  e.target.reset();
  refreshMap();
});

$("rel-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const from = $("rel-from").value;
  const to = $("rel-to").value;
  if (!from || !to || from === to) return;
  state.links.push({ id: uid(), from, to, type: $("rel-type").value.trim() });
  save();
  e.target.reset();
  refreshMap();
});

function renderMap() {
  const svg = $("map");
  const n = state.actors.length;
  const cx = 300, cy = 250, r = 190;
  const pos = {};
  state.actors.forEach((a, i) => {
    const angle = (2 * Math.PI * i) / Math.max(n, 1) - Math.PI / 2;
    pos[a.id] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  const lines = state.links
    .filter((l) => pos[l.from] && pos[l.to])
    .map((l) => {
      const a = pos[l.from], b = pos[l.to];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#c7a233" stroke-width="2"/>
        <text x="${mx}" y="${my}" font-size="11" fill="#726a57" text-anchor="middle">${escapeHtml(l.type)}</text>`;
    }).join("");

  const nodes = state.actors.map((a) => {
    const p = pos[a.id];
    return `<circle cx="${p.x}" cy="${p.y}" r="22" fill="#15233c"/>
      <text x="${p.x}" y="${p.y + 40}" font-size="12" fill="#15233c" text-anchor="middle">${escapeHtml(displayName(a))}</text>`;
  }).join("");

  svg.innerHTML = lines + nodes;

  const actorOptions = state.actors.map((a) => `
    <li><strong>${escapeHtml(displayName(a))}</strong>
      <span class="meta"> · consent ${a.consent ? "recorded" : "not recorded"}</span>
      <button class="danger" data-delete-actor="${a.id}">Remove</button></li>`).join("");
  $("actor-list").innerHTML = actorOptions || `<li class="meta">No one on the map yet. Add a person or organization above.</li>`;
}

function refreshMap() {
  renderActorSelects();
  renderMap();
  renderNotes();
}

$("actor-list").addEventListener("click", (e) => {
  const id = e.target.dataset.deleteActor;
  if (!id) return;
  state.actors = state.actors.filter((a) => a.id !== id);
  state.links = state.links.filter((l) => l.from !== id && l.to !== id);
  state.notes.forEach((n) => { if (n.actorId === id) n.actorId = null; });
  save();
  refreshMap();
});

// ---------- Backup ----------
function exportable() {
  // Strip real names for actors without recorded consent.
  return {
    version: 1,
    exported: new Date().toISOString(),
    notes: state.notes,
    links: state.links,
    actors: state.actors.map((a) => ({
      id: a.id,
      label: a.label,
      consent: a.consent,
      realName: a.consent ? a.realName : "",
    })),
  };
}

$("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(exportable(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "anthro-fieldkit-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  $("status").textContent = "Backup exported.";
});

$("import-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.notes) || !Array.isArray(data.actors) || !Array.isArray(data.links)) {
      throw new Error("Not an anthro-fieldkit backup.");
    }
    Object.assign(state, { notes: data.notes, actors: data.actors, links: data.links });
    save();
    refreshMap();
    $("status").textContent = "Backup imported.";
  } catch (err) {
    $("status").textContent = `Import failed: ${err.message}`;
  }
});

$("clear-btn").addEventListener("click", () => {
  if (!confirm("Erase all notes and map data in this browser? You cannot undo this. Export a backup first.")) return;
  Object.assign(state, emptyState());
  save();
  refreshMap();
  $("status").textContent = "Local data erased.";
});

// ---------- Helpers ----------
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

refreshMap();

// Offline support: cache the app shell so it works on poor or no connections.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Offline cache unavailable", err));
}
