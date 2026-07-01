(async () => {
  const session = await App.requireAuth();
  if (!session) return;
  const { user, modules } = session;

  document.getElementById('app').innerHTML = App.renderAppShell(user, modules, 'dispatching');
  App.setupLogout();

  const main = document.getElementById('mainContent');
  const bookingId = App.getQueryParam('id');
  const master = await App.loadMasterData();

  if (bookingId) {
    await renderDetail(main, user, master, bookingId);
  } else {
    await renderList(main, user);
  }
})();

async function renderList(main, user) {
  main.innerHTML = `
    <div class="page-header"><h1>Dispatching Module</h1></div>
    <div class="tabs" id="sideTabs">
      <button class="tab active" data-side="out"><span class="side-tag side-out">OUT</span> Empty Pickup & Hustling</button>
      <button class="tab" data-side="in"><span class="side-tag side-in">IN</span> Delivery & Hustling</button>
    </div>
    <div class="card"><div class="table-wrap" id="bookingTable">Loading...</div></div>
  `;

  let side = 'out';
  async function load() {
    const bookings = await App.api(`/bookings?side=${side}`);
    const table = document.getElementById('bookingTable');
    table.innerHTML = bookings.length ? `
      <table>
        <thead><tr><th>Booking No.</th><th>Route</th><th>Status</th><th>Container</th></tr></thead>
        <tbody>${bookings.map((b) => `
          <tr class="clickable" data-id="${b.id}">
            <td><strong>${b.booking_no}</strong></td>
            <td>${b.pol_code} → ${b.pod_code}</td>
            <td>${App.statusBadge(b.status)}</td>
            <td>${b.container_type || ''} ${b.container_no || ''}</td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p style="padding:1rem">No bookings for this side.</p>';

    table.querySelectorAll('tr.clickable').forEach((r) => {
      r.addEventListener('click', () => { window.location.href = `?id=${r.dataset.id}&side=${side}`; });
    });
  }

  document.getElementById('sideTabs').addEventListener('click', (e) => {
    if (!e.target.closest('.tab')) return;
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    e.target.closest('.tab').classList.add('active');
    side = e.target.closest('.tab').dataset.side;
    load();
  });

  await load();
}

async function renderDetail(main, user, master, bookingId) {
  const side = App.getQueryParam('side') || 'out';
  const booking = await App.api(`/bookings/${bookingId}`);
  const depots = await App.loadDepots(side === 'out' ? booking.pol_id : booking.pod_id);
  const sub = booking.subModules || {};

  const outForms = `
    <div class="tab-panel active" id="disp-out">
      <div class="card">
        <h2>DISP-OUT — Empty Container Pickup</h2>
        <form id="form-dispatch-out" class="form-grid">
          <div class="form-group"><label>TDN No.</label><input name="tdn_no" value="${sub.booking_dispatch_out?.tdn_no || ''}" placeholder="Auto-generated if blank"></div>
          <div class="form-group"><label>Appointment Date</label><input type="date" name="appointment_date" value="${sub.booking_dispatch_out?.appointment_date || ''}"></div>
          <div class="form-group"><label>Trucker Name</label><input name="trucker_name" value="${sub.booking_dispatch_out?.trucker_name || ''}"></div>
          <div class="form-group"><label>Plate No.</label><input name="trucker_plate" value="${sub.booking_dispatch_out?.trucker_plate || ''}"></div>
          <div class="form-group"><label>Driver Name</label><input name="driver_name" value="${sub.booking_dispatch_out?.driver_name || ''}"></div>
          <div class="form-group"><label>Driver Contact</label><input name="driver_contact" value="${sub.booking_dispatch_out?.driver_contact || ''}"></div>
          <div class="form-group full-width"><label>Remarks</label><textarea name="remarks">${sub.booking_dispatch_out?.remarks || ''}</textarea></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save DISP-OUT</button></div>
        </form>
      </div>
    </div>
    <div class="tab-panel" id="disp-hustling-out">
      <div class="card">
        <h2>DISP HUSTLING-OUT — Inter-depot Transfer</h2>
        <form id="form-dispatch-hustling-out" class="form-grid">
          <div class="form-group"><label>From Depot</label><select name="from_depot_id">${depotOptions(depots, sub.booking_dispatch_hustling_out?.from_depot_id)}</select></div>
          <div class="form-group"><label>To Depot</label><select name="to_depot_id">${depotOptions(depots, sub.booking_dispatch_hustling_out?.to_depot_id)}</select></div>
          <div class="form-group"><label>Trucker</label><input name="trucker_name" value="${sub.booking_dispatch_hustling_out?.trucker_name || ''}"></div>
          <div class="form-group"><label>Plate</label><input name="trucker_plate" value="${sub.booking_dispatch_hustling_out?.trucker_plate || ''}"></div>
          <div class="form-group"><label>Transfer Date</label><input type="date" name="transfer_date" value="${sub.booking_dispatch_hustling_out?.transfer_date || ''}"></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save Hustling-OUT</button></div>
        </form>
      </div>
    </div>`;

  const inForms = `
    <div class="tab-panel active" id="disp-in">
      <div class="card">
        <h2>DISP-IN — Delivery Dispatch</h2>
        <form id="form-dispatch-in" class="form-grid">
          <div class="form-group"><label>TDN No.</label><input name="tdn_no" value="${sub.booking_dispatch_in?.tdn_no || ''}"></div>
          <div class="form-group"><label>Appointment Date</label><input type="date" name="appointment_date" value="${sub.booking_dispatch_in?.appointment_date || ''}"></div>
          <div class="form-group"><label>Trucker Name</label><input name="trucker_name" value="${sub.booking_dispatch_in?.trucker_name || ''}"></div>
          <div class="form-group"><label>Plate No.</label><input name="trucker_plate" value="${sub.booking_dispatch_in?.trucker_plate || ''}"></div>
          <div class="form-group"><label>Driver Name</label><input name="driver_name" value="${sub.booking_dispatch_in?.driver_name || ''}"></div>
          <div class="form-group"><label>Driver Contact</label><input name="driver_contact" value="${sub.booking_dispatch_in?.driver_contact || ''}"></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save DISP-IN</button></div>
        </form>
      </div>
    </div>
    <div class="tab-panel" id="disp-hustling-in">
      <div class="card">
        <h2>DISP HUSTLING-IN — Empty Return Transfer</h2>
        <form id="form-dispatch-hustling-in" class="form-grid">
          <div class="form-group"><label>From Depot</label><select name="from_depot_id">${depotOptions(depots, sub.booking_dispatch_hustling_in?.from_depot_id)}</select></div>
          <div class="form-group"><label>To Depot</label><select name="to_depot_id">${depotOptions(depots, sub.booking_dispatch_hustling_in?.to_depot_id)}</select></div>
          <div class="form-group"><label>Trucker</label><input name="trucker_name" value="${sub.booking_dispatch_hustling_in?.trucker_name || ''}"></div>
          <div class="form-group"><label>Plate</label><input name="trucker_plate" value="${sub.booking_dispatch_hustling_in?.trucker_plate || ''}"></div>
          <div class="form-group"><label>Transfer Date</label><input type="date" name="transfer_date" value="${sub.booking_dispatch_hustling_in?.transfer_date || ''}"></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save Hustling-IN</button></div>
        </form>
      </div>
    </div>`;

  main.innerHTML = `
    <div class="page-header">
      <div><a href="?" style="font-size:0.85rem">&larr; Back</a><h1>${booking.booking_no} — Dispatching</h1></div>
      ${App.statusBadge(booking.status)}
    </div>
    <div class="tabs" id="subTabs">
      ${side === 'out' ? `
        <button class="tab active" data-panel="disp-out">DISP-OUT</button>
        <button class="tab" data-panel="disp-hustling-out">Hustling-OUT</button>` : `
        <button class="tab active" data-panel="disp-in">DISP-IN</button>
        <button class="tab" data-panel="disp-hustling-in">Hustling-IN</button>`}
    </div>
    ${side === 'out' ? outForms : inForms}
  `;

  setupTabs();
  bindForm('form-dispatch-out', 'dispatch-out', bookingId);
  bindForm('form-dispatch-hustling-out', 'dispatch-hustling-out', bookingId);
  bindForm('form-dispatch-in', 'dispatch-in', bookingId);
  bindForm('form-dispatch-hustling-in', 'dispatch-hustling-in', bookingId);
}

function depotOptions(depots, selected) {
  return '<option value="">—</option>' + depots.map((d) =>
    `<option value="${d.id}" ${d.id == selected ? 'selected' : ''}>${d.name} (${d.code})</option>`
  ).join('');
}

function setupTabs() {
  document.getElementById('subTabs')?.addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.panel)?.classList.add('active');
  });
}

function bindForm(formId, subModule, bookingId) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const k of Object.keys(data)) {
      if (k.includes('depot_id') && data[k]) data[k] = parseInt(data[k], 10);
      if (!data[k]) data[k] = null;
    }
    try {
      await App.api(`/dispatching/${bookingId}/${subModule}`, { method: 'PUT', body: JSON.stringify(data) });
      alert('Saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });
}
