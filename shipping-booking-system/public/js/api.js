const API_BASE = '/api';

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'same-origin',
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function showAlert(container, message, type = 'error') {
  const el = document.createElement('div');
  el.className = `alert alert-${type}`;
  el.textContent = message;
  container.prepend(el);
  setTimeout(() => el.remove(), 5000);
}

function statusBadge(status) {
  const label = (status || 'draft').replace(/_/g, ' ');
  return `<span class="badge badge-${status || 'draft'}">${label}</span>`;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

async function requireAuth() {
  try {
    const data = await api('/auth/me');
    return data;
  } catch {
    window.location.href = '/';
    return null;
  }
}

function renderAppShell(user, modules, activeModule) {
  const navItems = modules.map((m) =>
    `<a href="${m.path}" class="${activeModule === m.key ? 'active' : ''}">${m.label}</a>`
  ).join('');

  return `
    <header class="app-header">
      <div class="brand">⚓ Liners Booking System</div>
      <div class="user-info">
        <span class="user-badge">${user.full_name} · ${user.branch_code} · ${user.department_code}</span>
        <button class="btn btn-sm btn-outline" id="logoutBtn" style="color:white;border-color:rgba(255,255,255,0.5)">Logout</button>
      </div>
    </header>
    <div class="app-layout">
      <aside class="sidebar">
        <nav>
          <a href="/dashboard.html">🏠 Dashboard</a>
          ${navItems}
        </nav>
      </aside>
      <main class="main-content" id="mainContent"></main>
    </div>
  `;
}

function setupLogout() {
  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await api('/auth/logout', { method: 'POST' });
    window.location.href = '/';
  });
}

async function loadMasterData() {
  const [ports, branches, vessels, customers, shippers, consignees] = await Promise.all([
    api('/masterdata/ports'),
    api('/masterdata/branches'),
    api('/masterdata/vessels'),
    api('/masterdata/customers'),
    api('/masterdata/shippers'),
    api('/masterdata/consignees'),
  ]);
  return { ports, branches, vessels, customers, shippers, consignees };
}

async function loadDepots(portId) {
  const params = portId ? `?port_id=${portId}` : '';
  return api(`/masterdata/depots${params}`);
}

async function searchPlaces(query, portId) {
  const params = new URLSearchParams({ q: query, limit: 30 });
  if (portId) params.set('port_id', portId);
  return api(`/masterdata/places?${params}`);
}

function populateSelect(selectEl, items, valueKey = 'id', labelFn) {
  const current = selectEl.value;
  selectEl.innerHTML = '<option value="">— Select —</option>';
  for (const item of items) {
    const opt = document.createElement('option');
    opt.value = item[valueKey];
    opt.textContent = labelFn ? labelFn(item) : item.name;
    selectEl.appendChild(opt);
  }
  if (current) selectEl.value = current;
}

function setupPlaceAutocomplete(inputEl, hiddenEl, portId) {
  let timer;
  const list = document.createElement('div');
  list.className = 'autocomplete-list hidden';
  inputEl.parentElement.classList.add('autocomplete-wrap');
  inputEl.parentElement.appendChild(list);

  inputEl.addEventListener('input', () => {
    clearTimeout(timer);
    const q = inputEl.value.trim();
    if (q.length < 2) { list.classList.add('hidden'); return; }
    timer = setTimeout(async () => {
      const places = await searchPlaces(q, portId);
      list.innerHTML = places.map((p) =>
        `<div data-id="${p.id}" data-name="${p.name}">${p.name} (${p.code})</div>`
      ).join('');
      list.classList.remove('hidden');
      list.querySelectorAll('div').forEach((div) => {
        div.addEventListener('click', () => {
          inputEl.value = div.dataset.name;
          hiddenEl.value = div.dataset.id;
          list.classList.add('hidden');
        });
      });
    }, 300);
  });

  document.addEventListener('click', (e) => {
    if (!inputEl.parentElement.contains(e.target)) list.classList.add('hidden');
  });
}

window.App = {
  api, showAlert, statusBadge, formatDate, getQueryParam,
  requireAuth, renderAppShell, setupLogout,
  loadMasterData, loadDepots, searchPlaces,
  populateSelect, setupPlaceAutocomplete,
};
