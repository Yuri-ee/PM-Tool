(async () => {
  const session = await App.requireAuth();
  if (!session) return;
  const { user, modules } = session;

  document.getElementById('app').innerHTML = App.renderAppShell(user, modules, 'documentation');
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
    <div class="page-header"><h1>Documentation Module</h1></div>
    <div class="tabs" id="sideTabs">
      <button class="tab active" data-side="out"><span class="side-tag side-out">OUT</span> BL & Container Activity</button>
      <button class="tab" data-side="in"><span class="side-tag side-in">IN</span> DO & Delivery</button>
    </div>
    <div class="card"><div class="table-wrap" id="bookingTable">Loading...</div></div>
  `;

  let side = 'out';
  async function load() {
    const bookings = await App.api(`/bookings?side=${side}`);
    document.getElementById('bookingTable').innerHTML = bookings.length ? `
      <table>
        <thead><tr><th>Booking No.</th><th>Route</th><th>Status</th><th>Shipper</th></tr></thead>
        <tbody>${bookings.map((b) => `
          <tr class="clickable" data-id="${b.id}">
            <td><strong>${b.booking_no}</strong></td>
            <td>${b.pol_code} → ${b.pod_code}</td>
            <td>${App.statusBadge(b.status)}</td>
            <td>${b.shipper_name || '—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p style="padding:1rem">No bookings.</p>';

    document.querySelectorAll('tr.clickable').forEach((r) => {
      r.addEventListener('click', () => { window.location.href = `?id=${r.dataset.id}&side=${side}`; });
    });
  }

  document.getElementById('sideTabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    side = tab.dataset.side;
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
    <div class="tab-panel active" id="docs-out">
      <div class="card">
        <h2>DOCS-OUT — Container Activity & Bill of Lading</h2>
        <form id="form-docs-out" class="form-grid">
          <div class="form-group"><label>Pickup MTY Date</label><input type="date" name="pickup_mty_date" value="${sub.booking_docs_out?.pickup_mty_date || ''}"></div>
          <div class="form-group"><label>Gate-In Date</label><input type="date" name="gate_in_date" value="${sub.booking_docs_out?.gate_in_date || ''}"></div>
          <div class="form-group"><label>Gate-In Depot</label><select name="gate_in_depot_id">${depotOpts(depots, sub.booking_docs_out?.gate_in_depot_id)}</select></div>
          <div class="form-group"><label>Seal No.</label><input name="seal_no" value="${sub.booking_docs_out?.seal_no || booking.seal_no || ''}"></div>
          <div class="form-group"><label>BL No.</label><input name="bl_no" value="${sub.booking_docs_out?.bl_no || ''}" placeholder="Auto-generated"></div>
          <div class="form-group"><label>BL Date</label><input type="date" name="bl_date" value="${sub.booking_docs_out?.bl_date || ''}"></div>
          <div class="form-group"><label>EIR No.</label><input name="eir_no" value="${sub.booking_docs_out?.eir_no || ''}"></div>
          <div class="form-group"><label>Shipment Status</label>
            <select name="shipment_status">
              ${['Loaded','Gated In','On Board','Departed'].map((s) =>
                `<option ${s === sub.booking_docs_out?.shipment_status ? 'selected' : ''}>${s}</option>`
              ).join('')}
            </select>
          </div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save DOCS-OUT</button></div>
        </form>
      </div>
    </div>
    <div class="tab-panel" id="docs-hustling-out">
      <div class="card">
        <h2>DOCS HUSTLING-OUT — Depot Transfer Documentation</h2>
        <form id="form-docs-hustling-out" class="form-grid">
          <div class="form-group"><label>From Depot</label><select name="from_depot_id">${depotOpts(depots, sub.booking_docs_hustling_out?.from_depot_id)}</select></div>
          <div class="form-group"><label>To Depot</label><select name="to_depot_id">${depotOpts(depots, sub.booking_docs_hustling_out?.to_depot_id)}</select></div>
          <div class="form-group"><label>Transfer Date</label><input type="date" name="transfer_date" value="${sub.booking_docs_hustling_out?.transfer_date || ''}"></div>
          <div class="form-group"><label>Document Ref</label><input name="document_ref" value="${sub.booking_docs_hustling_out?.document_ref || ''}"></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save</button></div>
        </form>
      </div>
    </div>`;

  const inForms = `
    <div class="tab-panel active" id="docs-in">
      <div class="card">
        <h2>DOCS-IN — Delivery Order & Delivery Activity</h2>
        <form id="form-docs-in" class="form-grid">
          <div class="form-group"><label>DO No.</label><input name="do_no" value="${sub.booking_docs_in?.do_no || ''}" placeholder="Auto-generated"></div>
          <div class="form-group"><label>DO Date</label><input type="date" name="do_date" value="${sub.booking_docs_in?.do_date || ''}"></div>
          <div class="form-group"><label>Delivery Date</label><input type="date" name="delivery_date" value="${sub.booking_docs_in?.delivery_date || ''}"></div>
          <div class="form-group"><label>Payment Status Ref</label><input name="payment_status_ref" value="${sub.booking_docs_in?.payment_status_ref || ''}"></div>
          <div class="form-group full-width"><label>Delivery Remarks</label><textarea name="delivery_remarks">${sub.booking_docs_in?.delivery_remarks || ''}</textarea></div>
          <div class="btn-group full-width"><button type="submit" class="btn btn-success">Save DOCS-IN</button></div>
        </form>
      </div>
    </div>`;

  main.innerHTML = `
    <div class="page-header">
      <div><a href="?" style="font-size:0.85rem">&larr; Back</a><h1>${booking.booking_no} — Documentation</h1></div>
      ${App.statusBadge(booking.status)}
    </div>
    <div class="tabs" id="subTabs">
      ${side === 'out' ? `
        <button class="tab active" data-panel="docs-out">DOCS-OUT</button>
        <button class="tab" data-panel="docs-hustling-out">Hustling-OUT</button>` : `
        <button class="tab active" data-panel="docs-in">DOCS-IN</button>`}
    </div>
    ${side === 'out' ? outForms : inForms}
  `;

  setupTabs();
  bindForm('form-docs-out', 'docs-out', bookingId);
  bindForm('form-docs-hustling-out', 'docs-hustling-out', bookingId);
  bindForm('form-docs-in', 'docs-in', bookingId);
}

function depotOpts(depots, sel) {
  return '<option value="">—</option>' + depots.map((d) =>
    `<option value="${d.id}" ${d.id == sel ? 'selected' : ''}>${d.name}</option>`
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
      await App.api(`/documentation/${bookingId}/${subModule}`, { method: 'PUT', body: JSON.stringify(data) });
      alert('Saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });
}
