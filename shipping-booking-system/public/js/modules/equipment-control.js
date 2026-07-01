(async () => {
  const session = await App.requireAuth();
  if (!session) return;
  const { user, modules } = session;

  document.getElementById('app').innerHTML = App.renderAppShell(user, modules, 'equipment-control');
  App.setupLogout();

  const main = document.getElementById('mainContent');
  const bookingId = App.getQueryParam('id');

  if (bookingId) {
    await renderDetail(main, user, bookingId);
  } else {
    await renderList(main, user);
  }
})();

async function renderList(main, user) {
  main.innerHTML = `
    <div class="page-header"><h1>Equipment Control (Branch)</h1></div>
    <div class="alert alert-info">Equipment Control processes are <strong>Inbound-only</strong> — empty container return and depot hustling at the destination branch.</div>
    <div class="card"><div class="table-wrap" id="bookingTable">Loading...</div></div>
  `;

  const bookings = await App.api('/bookings?side=in');
  document.getElementById('bookingTable').innerHTML = bookings.length ? `
    <table>
      <thead><tr><th>Booking No.</th><th>Route</th><th>Status</th><th>Container</th></tr></thead>
      <tbody>${bookings.map((b) => `
        <tr class="clickable" data-id="${b.id}">
          <td><strong>${b.booking_no}</strong></td>
          <td>${b.pol_code} → ${b.pod_code}</td>
          <td>${App.statusBadge(b.status)}</td>
          <td>${b.container_no || b.container_type || '—'}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : '<p style="padding:1rem">No inbound bookings.</p>';

  document.querySelectorAll('tr.clickable').forEach((r) => {
    r.addEventListener('click', () => { window.location.href = `?id=${r.dataset.id}`; });
  });
}

async function renderDetail(main, user, bookingId) {
  const booking = await App.api(`/bookings/${bookingId}`);
  const depots = await App.loadDepots(booking.pod_id);
  const sub = booking.subModules || {};

  main.innerHTML = `
    <div class="page-header">
      <div><a href="?" style="font-size:0.85rem">&larr; Back</a><h1>${booking.booking_no} — Equipment Control</h1></div>
      ${App.statusBadge(booking.status)}
    </div>
    <div class="tabs" id="subTabs">
      <button class="tab active" data-panel="ec-hustling-in">EC HUSTLING-IN</button>
      <button class="tab" data-panel="ec-in">EC-IN (Empty Return)</button>
    </div>

    <div class="tab-panel active" id="ec-hustling-in">
      <div class="card">
        <h2>EC HUSTLING-IN — Depot Transfer After Arrival</h2>
        <form id="form-ec-hustling-in" class="form-grid">
          <div class="form-group"><label>From Depot</label><select name="from_depot_id">${depotOpts(depots, sub.booking_ec_hustling_in?.from_depot_id)}</select></div>
          <div class="form-group"><label>To Depot</label><select name="to_depot_id">${depotOpts(depots, sub.booking_ec_hustling_in?.to_depot_id)}</select></div>
          <div class="form-group"><label>Transfer Date</label><input type="date" name="transfer_date" value="${sub.booking_ec_hustling_in?.transfer_date || ''}"></div>
          <div class="form-group full-width"><label>Remarks</label><textarea name="remarks">${sub.booking_ec_hustling_in?.remarks || ''}</textarea></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save EC Hustling-IN</button></div>
        </form>
      </div>
    </div>

    <div class="tab-panel" id="ec-in">
      <div class="card">
        <h2>EC-IN — Empty Container Return <span class="side-tag side-in">Closes Equipment Cycle</span></h2>
        <form id="form-ec-in" class="form-grid">
          <div class="form-group"><label>Return Depot</label><select name="return_depot_id">${depotOpts(depots, sub.booking_ec_in?.return_depot_id)}</select></div>
          <div class="form-group"><label>Return Date</label><input type="date" name="return_date" value="${sub.booking_ec_in?.return_date || ''}"></div>
          <div class="form-group"><label>Container Condition</label>
            <select name="container_condition">
              ${['Good','Damaged','Dirty'].map((c) =>
                `<option ${c === sub.booking_ec_in?.container_condition ? 'selected' : ''}>${c}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group"><label>EIR No.</label><input name="eir_no" value="${sub.booking_ec_in?.eir_no || ''}" placeholder="Auto-generated"></div>
          <div class="form-group full-width"><label>Remarks</label><textarea name="remarks">${sub.booking_ec_in?.remarks || ''}</textarea></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save & Complete EC-IN</button></div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('subTabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.panel)?.classList.add('active');
  });

  bindForm('form-ec-hustling-in', 'ec-hustling-in', bookingId);
  bindForm('form-ec-in', 'ec-in', bookingId);
}

function depotOpts(depots, sel) {
  return '<option value="">—</option>' + depots.map((d) =>
    `<option value="${d.id}" ${d.id == sel ? 'selected' : ''}>${d.name} (${d.code})</option>`
  ).join('');
}

function bindForm(formId, subModule, bookingId) {
  document.getElementById(formId)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    for (const k of Object.keys(data)) {
      if (k.includes('depot_id') && data[k]) data[k] = parseInt(data[k], 10);
      if (!data[k]) data[k] = null;
    }
    try {
      await App.api(`/equipment-control/${bookingId}/${subModule}`, { method: 'PUT', body: JSON.stringify(data) });
      alert('Saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });
}
