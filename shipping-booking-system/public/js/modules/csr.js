(async () => {
  const session = await App.requireAuth();
  if (!session) return;
  const { user, modules } = session;

  document.getElementById('app').innerHTML = App.renderAppShell(user, modules, 'csr');
  App.setupLogout();

  const main = document.getElementById('mainContent');
  const bookingId = App.getQueryParam('id');
  const master = await App.loadMasterData();

  if (bookingId) {
    await renderBookingDetail(main, user, master, bookingId);
  } else {
    await renderBookingList(main, user);
  }
})();

async function renderBookingList(main, user) {
  main.innerHTML = `
    <div class="page-header">
      <h1>CSR Module</h1>
      <button class="btn btn-primary" id="newBookingBtn">+ New Booking (CSR-OUT)</button>
    </div>
    <div class="tabs" id="sideTabs">
      <button class="tab active" data-side="">All Bookings</button>
      <button class="tab" data-side="out"><span class="side-tag side-out">OUT</span> Origin (${user.branch_code})</button>
      <button class="tab" data-side="in"><span class="side-tag side-in">IN</span> Destination (${user.branch_code})</button>
    </div>
    <div class="filter-bar">
      <input type="text" id="searchQ" placeholder="Search booking no. or container...">
      <select id="statusFilter">
        <option value="">All Statuses</option>
        <option value="draft">Draft</option>
        <option value="csr_out_complete">CSR-OUT Complete</option>
        <option value="in_transit">In Transit</option>
        <option value="csr_in_complete">CSR-IN Complete</option>
        <option value="closed">Closed</option>
      </select>
    </div>
    <div class="card"><div class="table-wrap" id="bookingTable">Loading...</div></div>
    <div id="createModal" class="hidden"></div>
  `;

  let currentSide = '';
  async function loadBookings() {
    const q = document.getElementById('searchQ').value;
    const status = document.getElementById('statusFilter').value;
    const params = new URLSearchParams();
    if (currentSide) params.set('side', currentSide);
    if (q) params.set('q', q);
    if (status) params.set('status', status);

    const bookings = await App.api(`/bookings?${params}`);
    const table = document.getElementById('bookingTable');
    if (!bookings.length) {
      table.innerHTML = '<p style="padding:1rem;color:#868e96">No bookings found.</p>';
      return;
    }

    table.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Booking No.</th>
            <th>Route</th>
            <th>Customer</th>
            <th>Container</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map((b) => `
            <tr class="clickable" data-id="${b.id}">
              <td><strong>${b.booking_no}</strong></td>
              <td>${b.pol_code} → ${b.pod_code}</td>
              <td>${b.customer_name || '—'}</td>
              <td>${b.container_type || ''} ${b.container_qty ? '×' + b.container_qty : ''}</td>
              <td>${App.statusBadge(b.status)}</td>
              <td>${App.formatDate(b.created_at)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    table.querySelectorAll('tr.clickable').forEach((row) => {
      row.addEventListener('click', () => {
        window.location.href = `?id=${row.dataset.id}`;
      });
    });
  }

  document.getElementById('sideTabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#sideTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    currentSide = e.target.dataset.side;
    loadBookings();
  });

  document.getElementById('searchQ').addEventListener('input', debounce(loadBookings, 400));
  document.getElementById('statusFilter').addEventListener('change', loadBookings);
  document.getElementById('newBookingBtn').addEventListener('click', () => showCreateForm(user, master, loadBookings));

  await loadBookings();
}

function showCreateForm(user, master, onSuccess) {
  const modal = document.getElementById('createModal');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="card" style="max-width:900px;margin:0 auto">
      <h2>Create New Booking <span class="side-tag side-out">CSR-OUT</span></h2>
      <form id="createForm" class="form-grid">
        <div class="form-group">
          <label>Origin Branch</label>
          <input type="text" value="${user.branch_name} (${user.branch_code})" readonly>
        </div>
        <div class="form-group">
          <label>Destination Branch *</label>
          <select name="destination_branch_id" required>
            <option value="">— Select —</option>
            ${master.branches.filter((b) => b.id !== user.branch_id).map((b) =>
              `<option value="${b.id}">${b.name} (${b.code})</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Port of Loading (POL) *</label>
          <select name="pol_id" required>
            ${master.ports.map((p) => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Port of Destination (POD) *</label>
          <select name="pod_id" required>
            ${master.ports.map((p) => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Agreement Party (Customer)</label>
          <select name="customer_id">
            <option value="">— Select —</option>
            ${master.customers.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Shipper</label>
          <select name="shipper_id">
            <option value="">— Select —</option>
            ${master.shippers.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Vessel</label>
          <select name="vessel_id">
            <option value="">— Select —</option>
            ${master.vessels.map((v) => `<option value="${v.id}">${v.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Voyage No.</label>
          <input type="text" name="voyage_no">
        </div>
        <div class="form-group">
          <label>Container Type</label>
          <select name="container_type">
            <option value="20GP">20GP</option>
            <option value="40GP">40GP</option>
            <option value="40HC">40HC</option>
            <option value="20RF">20RF (Reefer)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Container Qty</label>
          <input type="number" name="container_qty" value="1" min="1">
        </div>
        <div class="form-group">
          <label>Transport Service</label>
          <select name="transport_service">
            <option value="CY-CY">CY-CY</option>
            <option value="CY-DOOR">CY-DOOR</option>
            <option value="DOOR-CY">DOOR-CY</option>
            <option value="DOOR-DOOR">DOOR-DOOR</option>
          </select>
        </div>
        <div class="form-group full-width">
          <label>Charges Remarks</label>
          <textarea name="charges_remarks" rows="2"></textarea>
        </div>
        <div class="btn-group full-width">
          <button type="submit" class="btn btn-success">Create Booking</button>
          <button type="button" class="btn btn-outline" id="cancelCreate">Cancel</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById('cancelCreate').addEventListener('click', () => {
    modal.classList.add('hidden');
    modal.innerHTML = '';
  });

  document.getElementById('createForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    for (const key of ['destination_branch_id', 'pol_id', 'pod_id', 'customer_id', 'shipper_id', 'vessel_id', 'container_qty']) {
      if (data[key]) data[key] = parseInt(data[key], 10);
    }
    try {
      const booking = await App.api('/bookings', { method: 'POST', body: JSON.stringify(data) });
      modal.classList.add('hidden');
      window.location.href = `?id=${booking.id}`;
    } catch (err) {
      alert(err.message);
    }
  });
}

async function renderBookingDetail(main, user, master, bookingId) {
  const booking = await App.api(`/bookings/${bookingId}`);
  const isOrigin = booking.origin_branch_id === user.branch_id;
  const isDest = booking.destination_branch_id === user.branch_id;

  main.innerHTML = `
    <div class="page-header">
      <div>
        <a href="?" style="font-size:0.85rem;color:#1a4f8b">&larr; Back to list</a>
        <h1>${booking.booking_no}</h1>
      </div>
      <div>${App.statusBadge(booking.status)}</div>
    </div>

    <div class="tabs" id="csrTabs">
      ${isOrigin ? '<button class="tab active" data-tab="csr-out">CSR-OUT <span class="side-tag side-out">OUT</span></button>' : ''}
      ${isDest ? `<button class="tab ${!isOrigin ? 'active' : ''}" data-tab="csr-in">CSR-IN <span class="side-tag side-in">IN</span></button>` : ''}
    </div>

    ${isOrigin ? `
    <div class="tab-panel active" id="panel-csr-out">
      <div class="card">
        <h2>CSR-OUT — Booking Creation (Origin: ${booking.origin_branch_code})</h2>
        <form id="csrOutForm" class="form-grid">
          <div class="form-group"><label>Booking No.</label><input value="${booking.booking_no}" readonly></div>
          <div class="form-group"><label>CRO No.</label><input value="${booking.cro_no || ''}" readonly></div>
          <div class="form-group">
            <label>Customer</label>
            <select name="customer_id">
              <option value="">— Select —</option>
              ${master.customers.map((c) => `<option value="${c.id}" ${c.id == booking.customer_id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Shipper</label>
            <select name="shipper_id">
              <option value="">— Select —</option>
              ${master.shippers.map((s) => `<option value="${s.id}" ${s.id == booking.shipper_id ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Destination Branch</label>
            <select name="destination_branch_id">
              ${master.branches.map((b) => `<option value="${b.id}" ${b.id == booking.destination_branch_id ? 'selected' : ''}>${b.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>POL</label>
            <select name="pol_id">${master.ports.map((p) => `<option value="${p.id}" ${p.id == booking.pol_id ? 'selected' : ''}>${p.code}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label>POD</label>
            <select name="pod_id">${master.ports.map((p) => `<option value="${p.id}" ${p.id == booking.pod_id ? 'selected' : ''}>${p.code}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label>Vessel</label>
            <select name="vessel_id">
              <option value="">—</option>
              ${master.vessels.map((v) => `<option value="${v.id}" ${v.id == booking.vessel_id ? 'selected' : ''}>${v.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Voyage</label><input name="voyage_no" value="${booking.voyage_no || ''}"></div>
          <div class="form-group">
            <label>Container Type</label>
            <select name="container_type">
              ${['20GP','40GP','40HC','20RF'].map((t) => `<option ${t === booking.container_type ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Qty</label><input type="number" name="container_qty" value="${booking.container_qty}"></div>
          <div class="form-group"><label>Container No.</label><input name="container_no" value="${booking.container_no || ''}"></div>
          <div class="form-group"><label>Seal No.</label><input name="seal_no" value="${booking.seal_no || ''}"></div>
          <div class="form-group">
            <label>Transport Service</label>
            <select name="transport_service">
              ${['CY-CY','CY-DOOR','DOOR-CY','DOOR-DOOR'].map((t) => `<option ${t === booking.transport_service ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width"><label>Charges Remarks</label><textarea name="charges_remarks">${booking.charges_remarks || ''}</textarea></div>
          <div class="btn-group full-width">
            <button type="submit" class="btn btn-success">Save & Complete CSR-OUT</button>
          </div>
        </form>
      </div>
    </div>` : ''}

    ${isDest ? `
    <div class="tab-panel ${!isOrigin ? 'active' : ''}" id="panel-csr-in">
      <div class="card">
        <h2>CSR-IN — Consignee Confirmation (Destination: ${booking.destination_branch_code})</h2>
        <p style="font-size:0.85rem;color:#868e96;margin-bottom:1rem">
          Route: ${booking.pol_code} → ${booking.pod_code} · Shipper: ${booking.shipper_name || '—'}
        </p>
        <form id="csrInForm" class="form-grid">
          <div class="form-group">
            <label>Consignee</label>
            <select name="consignee_id">
              <option value="">— Select —</option>
              ${master.consignees.map((c) => `<option value="${c.id}" ${c.id == booking.consignee_id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label>Delivery Address</label>
            <textarea name="delivery_address">${booking.delivery_address || ''}</textarea>
          </div>
          <div class="form-group"><label>Container No. (Confirmed)</label><input name="container_no_confirmed" value="${booking.subModules?.booking_csr_in?.container_no_confirmed || booking.container_no || ''}"></div>
          <div class="form-group"><label>Seal No. (Confirmed)</label><input name="seal_no_confirmed" value="${booking.subModules?.booking_csr_in?.seal_no_confirmed || booking.seal_no || ''}"></div>
          <div class="form-group full-width"><label>Remarks</label><textarea name="remarks">${booking.subModules?.booking_csr_in?.remarks || ''}</textarea></div>
          <div class="btn-group full-width">
            <button type="submit" class="btn btn-success">Save & Complete CSR-IN</button>
          </div>
        </form>
      </div>
    </div>` : ''}
  `;

  document.getElementById('csrTabs')?.addEventListener('click', (e) => {
    if (!e.target.closest('.tab')) return;
    const tab = e.target.closest('.tab');
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.tab}`)?.classList.add('active');
  });

  document.getElementById('csrOutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    for (const k of Object.keys(data)) if (data[k] && !isNaN(data[k])) data[k] = parseInt(data[k], 10);
    try {
      await App.api(`/bookings/${bookingId}/csr-out`, { method: 'PUT', body: JSON.stringify(data) });
      alert('CSR-OUT saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });

  document.getElementById('csrInForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.consignee_id) data.consignee_id = parseInt(data.consignee_id, 10);
    try {
      await App.api(`/bookings/${bookingId}/csr-in`, { method: 'PUT', body: JSON.stringify(data) });
      alert('CSR-IN saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
