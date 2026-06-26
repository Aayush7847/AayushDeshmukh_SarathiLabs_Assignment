/* =========================================================
   FieldOps — Device Health & Complaint Tracker
   Vanilla ES6. No frameworks, no libraries.

   Architecture
   ------------
   DATA      hardcoded machine fleet (frozen)
   STATE     current filters/search + complaints (persisted)
   STORAGE   localStorage read/write
   RENDER    pure-ish functions that paint the DOM from state
   EVENTS    delegated listeners that mutate state -> re-render
   ========================================================= */

'use strict';

/* ---------------------------------------------------------
   DATA — hardcoded machine fleet.
   `syncedMinutesAgo` is converted to a human label at render
   time so timestamps read naturally without external libs.
   --------------------------------------------------------- */
const MACHINES = Object.freeze([
  { id: 'M001', name: 'Water Purifier 01',  location: 'Mumbai',    status: 'Online',  syncedMinutesAgo: 2,    temperature: 31, battery: 87, needsAttention: false },
  { id: 'M002', name: 'Vending Unit 04',    location: 'Pune',      status: 'Offline', syncedMinutesAgo: 185,  temperature: 38, battery: 12, needsAttention: true  },
  { id: 'M003', name: 'Air Purifier 02',    location: 'New Delhi', status: 'Online',  syncedMinutesAgo: 5,    temperature: 29, battery: 64, needsAttention: false },
  { id: 'M004', name: 'Coffee Dispenser 07',location: 'Bengaluru', status: 'Online',  syncedMinutesAgo: 1,    temperature: 46, battery: 23, needsAttention: true  },
  { id: 'M005', name: 'Water Purifier 09',  location: 'Hyderabad', status: 'Offline', syncedMinutesAgo: 1490, temperature: 27, battery: 0,  needsAttention: true  },
  { id: 'M006', name: 'Snack Vendor 03',    location: 'Chennai',   status: 'Online',  syncedMinutesAgo: 8,    temperature: 33, battery: 91, needsAttention: false },
]);

/* Fast lookup: machine id -> machine */
const MACHINE_BY_ID = new Map(MACHINES.map((m) => [m.id, m]));

const STORAGE_KEY = 'fieldops.complaints.v1';
const SUBMIT_LOCK_MS = 900; // guard against duplicate rapid submissions

/* ---------------------------------------------------------
   STATE
   --------------------------------------------------------- */
const state = {
  machineFilter: 'all',     // all | online | offline | attention
  machineSearch: '',
  complaintFilter: 'all',   // all | Open | In Progress | Resolved
  complaints: [],           // loaded from storage on init
};

let isSubmitting = false;   // submission lock flag

/* ---------------------------------------------------------
   TINY DOM HELPERS
   --------------------------------------------------------- */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Escape user text before inserting into HTML to avoid XSS. */
function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

/** Reasonably unique id for a complaint. */
function uid() {
  return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Convert "minutes ago" into a friendly relative label. */
function relativeSync(minutes) {
  if (minutes < 1)    return 'Just now';
  if (minutes < 60)   return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)     return `${hours} hr${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

/** Format an ISO timestamp for display in complaint cards. */
function formatDate(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/* ---------------------------------------------------------
   STORAGE
   --------------------------------------------------------- */
function loadComplaints() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return []; // corrupt/blocked storage -> start clean rather than crash
  }
}

function saveComplaints() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.complaints));
  } catch {
    /* storage full or disabled — app still works in-memory */
  }
}

/* ---------------------------------------------------------
   DERIVED SELECTORS
   --------------------------------------------------------- */
function visibleMachines() {
  const q = state.machineSearch.trim().toLowerCase();
  return MACHINES.filter((m) => {
    const matchesFilter =
      state.machineFilter === 'all' ? true :
      state.machineFilter === 'online'    ? m.status === 'Online' :
      state.machineFilter === 'offline'   ? m.status === 'Offline' :
      state.machineFilter === 'attention' ? m.needsAttention : true;

    if (!matchesFilter) return false;
    if (!q) return true;

    return (
      m.id.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q)
    );
  });
}

function visibleComplaints() {
  if (state.complaintFilter === 'all') return state.complaints;
  return state.complaints.filter((c) => c.status === state.complaintFilter);
}

/** A complaint counts as "open" unless it's been resolved. */
const isOpen = (c) => c.status !== 'Resolved';

/* ---------------------------------------------------------
   RENDER — summary
   --------------------------------------------------------- */
function renderSummary() {
  const total   = MACHINES.length;
  const online  = MACHINES.filter((m) => m.status === 'Online').length;
  const offline = total - online;
  const open    = state.complaints.filter(isOpen).length;

  $('#statTotal').textContent   = total;
  $('#statOnline').textContent  = online;
  $('#statOffline').textContent = offline;
  $('#statOpen').textContent    = open;
}

/* ---------------------------------------------------------
   RENDER — machines
   --------------------------------------------------------- */
function batteryClass(level) {
  if (level >= 50) return 'ok';
  if (level >= 20) return 'warn';
  return 'bad';
}

function machineCardHTML(m) {
  const statusClass = m.status === 'Online' ? 'online' : 'offline';
  const tempClass = m.temperature >= 45 ? 'bad' : m.temperature >= 40 ? 'warn' : '';
  const battClass = batteryClass(m.battery);

  const attentionBadge = m.needsAttention
    ? `<span class="badge badge--attention">⚠ Attention</span>` : '';
  const attentionNote = m.needsAttention
    ? `<p class="attention-note">⚠ Needs attention — check temperature &amp; battery</p>` : '';

  return `
    <article class="machine ${m.needsAttention ? 'is-attention' : ''}">
      <div class="machine-top">
        <div>
          <div class="machine-name">${escapeHTML(m.name)}</div>
          <div class="machine-id">${escapeHTML(m.id)}</div>
          <div class="machine-loc">📍 ${escapeHTML(m.location)}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
          <span class="badge badge--${statusClass}"><span class="badge-dot"></span>${m.status}</span>
          ${attentionBadge}
        </div>
      </div>

      <div class="readouts">
        <div>
          <div class="readout-label">Temperature</div>
          <div class="readout-value ${tempClass}">${m.temperature}°C</div>
        </div>
        <div>
          <div class="readout-label">Battery</div>
          <div class="readout-value ${battClass === 'bad' ? 'bad' : battClass === 'warn' ? 'warn' : ''}">${m.battery}%</div>
          <div class="meter"><div class="meter-fill ${battClass}" style="width:${m.battery}%"></div></div>
        </div>
        <div class="readout-full">
          <div class="readout-label">Last Sync</div>
          <div class="readout-value">${relativeSync(m.syncedMinutesAgo)}</div>
        </div>
      </div>
      ${attentionNote}
    </article>`;
}

function renderMachines() {
  const list = visibleMachines();
  const grid = $('#machineGrid');
  const empty = $('#machineEmpty');

  $('#machineCount').textContent = `${list.length} of ${MACHINES.length} shown`;

  if (list.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    empty.textContent = state.machineSearch
      ? 'No machines found for your search.'
      : 'No machines match this filter.';
    return;
  }
  empty.hidden = true;
  grid.innerHTML = list.map(machineCardHTML).join('');
}

/* ---------------------------------------------------------
   RENDER — complaints
   --------------------------------------------------------- */
function statusTagClass(status) {
  return status === 'In Progress' ? 'InProgress' : status; // CSS-safe token
}

function complaintCardHTML(c) {
  const machine = MACHINE_BY_ID.get(c.machineId);
  const machineLabel = machine ? `${machine.name} · ${machine.id}` : c.machineId;
  const resolved = c.status === 'Resolved';

  const footRight = resolved
    ? `<span class="btn-resolved-flag">✓ Resolved</span>`
    : `<button class="btn-resolve" data-action="resolve" data-id="${c.id}">Mark Resolved</button>`;

  return `
    <article class="complaint ${resolved ? 'is-resolved' : ''}" data-priority="${c.priority}">
      <div class="complaint-head">
        <span class="complaint-machine">${escapeHTML(machineLabel)}</span>
        <span class="status-tag status-tag--${statusTagClass(c.status)}">${c.status}</span>
      </div>
      <div class="complaint-meta">
        <span class="tag tag--issue">${escapeHTML(c.issue)}</span>
        <span class="tag tag--${c.priority}">${c.priority} priority</span>
      </div>
      <p class="complaint-desc">${escapeHTML(c.description)}</p>
      <div class="complaint-foot">
        <span class="complaint-date">${formatDate(c.createdAt)}</span>
        ${footRight}
      </div>
    </article>`;
}

function renderComplaints() {
  const list = visibleComplaints();
  const container = $('#complaintList');
  const empty = $('#complaintEmpty');

  const total = state.complaints.length;
  $('#complaintCount').textContent = `${total} complaint${total === 1 ? '' : 's'} logged`;

  if (list.length === 0) {
    container.innerHTML = '';
    empty.hidden = false;
    empty.textContent = total === 0
      ? 'No complaints found. Log one using the form.'
      : `No ${state.complaintFilter.toLowerCase()} complaints.`;
    return;
  }
  empty.hidden = true;
  // newest first
  container.innerHTML = [...list].reverse().map(complaintCardHTML).join('');
}

/** Repaint everything that can change. */
function renderAll() {
  renderSummary();
  renderMachines();
  renderComplaints();
}

/* ---------------------------------------------------------
   FORM — validation + submit
   --------------------------------------------------------- */
const FORM_FIELDS = [
  { id: 'fMachine',     label: 'Please select a machine.' },
  { id: 'fIssue',       label: 'Please choose an issue type.' },
  { id: 'fPriority',    label: 'Please set a priority.' },
  { id: 'fDescription', label: 'Please add a short description.' },
];

function setFieldError(fieldId, message) {
  const input = $('#' + fieldId);
  const wrapper = input.closest('.field');
  const errorEl = $(`[data-error-for="${fieldId}"]`);
  if (message) {
    wrapper.classList.add('has-error');
    errorEl.textContent = message;
  } else {
    wrapper.classList.remove('has-error');
    errorEl.textContent = '';
  }
}

function validateForm() {
  let valid = true;
  for (const { id, label } of FORM_FIELDS) {
    const value = $('#' + id).value.trim();
    if (!value) {
      setFieldError(id, label);
      valid = false;
    } else if (id === 'fDescription' && value.length < 5) {
      setFieldError(id, 'Description should be at least 5 characters.');
      valid = false;
    } else {
      setFieldError(id, '');
    }
  }
  return valid;
}

function showSuccess(message) {
  const el = $('#formSuccess');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(showSuccess._t);
  showSuccess._t = setTimeout(() => { el.hidden = true; }, 3000);
}

function handleSubmit(event) {
  event.preventDefault();
  if (isSubmitting) return;          // block duplicate rapid submissions
  if (!validateForm()) return;

  const complaint = {
    id: uid(),
    machineId: $('#fMachine').value,
    issue: $('#fIssue').value,
    priority: $('#fPriority').value,
    description: $('#fDescription').value.trim(),
    status: $('#fStatus').value || 'Open',
    createdAt: new Date().toISOString(),
  };

  state.complaints.push(complaint);
  saveComplaints();
  renderAll();

  // reset form to defaults
  const form = $('#complaintForm');
  form.reset();
  $('#fStatus').value = 'Open';
  showSuccess('✓ Complaint added successfully.');

  // lock the submit button briefly
  isSubmitting = true;
  const btn = $('#submitBtn');
  btn.disabled = true;
  setTimeout(() => {
    isSubmitting = false;
    btn.disabled = false;
  }, SUBMIT_LOCK_MS);
}

/* ---------------------------------------------------------
   EVENTS
   --------------------------------------------------------- */
function setActiveChip(group, button) {
  $$('.chip', group).forEach((b) => {
    const on = b === button;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function wireEvents() {
  // machine filters (delegated)
  $('#machineFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.machineFilter = btn.dataset.filter;
    setActiveChip(e.currentTarget, btn);
    renderMachines();
  });

  // machine search
  $('#machineSearch').addEventListener('input', (e) => {
    state.machineSearch = e.target.value;
    renderMachines();
  });

  // complaint filters (delegated)
  $('#complaintFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.complaintFilter = btn.dataset.filter;
    setActiveChip(e.currentTarget, btn);
    renderComplaints();
  });

  // resolve action (delegated on the list)
  $('#complaintList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="resolve"]');
    if (!btn) return;
    const target = state.complaints.find((c) => c.id === btn.dataset.id);
    if (!target) return;
    target.status = 'Resolved';
    saveComplaints();
    renderAll();
  });

  // form submit
  $('#complaintForm').addEventListener('submit', handleSubmit);

  // clear a field error as soon as the user fixes it
  FORM_FIELDS.forEach(({ id }) => {
    const input = $('#' + id);
    input.addEventListener('change', () => {
      if (input.value.trim()) setFieldError(id, '');
    });
  });
}

/* ---------------------------------------------------------
   INIT
   --------------------------------------------------------- */
function populateMachineDropdown() {
  const select = $('#fMachine');
  const options = MACHINES
    .map((m) => `<option value="${m.id}">${escapeHTML(m.name)} (${m.id})</option>`)
    .join('');
  select.insertAdjacentHTML('beforeend', options);
}

function startClock() {
  const dateEl = $('#clockDate');
  const timeEl = $('#clockTime');
  const tick = () => {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
    });
    timeEl.textContent = now.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    });
  };
  tick();
  setInterval(tick, 1000);
}

function init() {
  state.complaints = loadComplaints();
  populateMachineDropdown();
  wireEvents();
  startClock();
  renderAll();
}

document.addEventListener('DOMContentLoaded', init);
