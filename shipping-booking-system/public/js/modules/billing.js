(async () => {
  const session = await App.requireAuth();
  if (!session) return;
  const { user, modules } = session;

  document.getElementById('app').innerHTML = App.renderAppShell(user, modules, 'billing');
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
    <div class="page-header"><h1>Billing Module</h1></div>
    <div class="alert alert-info">Billing closes the booking once both branches have completed their processes. Payment status <strong>paid</strong> or <strong>waived</strong> will close the booking.</div>
    <div class="filter-bar">
      <select id="statusFilter">
        <option value="">All Statuses</option>
        <option value="ec_complete">Ready for Billing</option>
        <option value="billing_complete">Billing In Progress</option>
        <option value="closed">Closed</option>
      </select>
    </div>
    <div class="card"><div class="table-wrap" id="bookingTable">Loading...</div></div>
  `;

  async function load() {
    const status = document.getElementById('statusFilter').value;
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    const bookings = await App.api(`/bookings?${params}`);

    document.getElementById('bookingTable').innerHTML = bookings.length ? `
      <table>
        <thead>
          <tr><th>Booking No.</th><th>Route</th><th>Customer</th><th>Status</th><th>Created</th></tr>
        </thead>
        <tbody>${bookings.map((b) => `
          <tr class="clickable" data-id="${b.id}">
            <td><strong>${b.booking_no}</strong></td>
            <td>${b.pol_code} → ${b.pod_code}</td>
            <td>${b.customer_name || '—'}</td>
            <td>${App.statusBadge(b.status)}</td>
            <td>${App.formatDate(b.created_at)}</td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p style="padding:1rem">No bookings found.</p>';

    document.querySelectorAll('tr.clickable').forEach((r) => {
      r.addEventListener('click', () => { window.location.href = `?id=${r.dataset.id}`; });
    });
  }

  document.getElementById('statusFilter').addEventListener('change', load);
  await load();
}

async function renderDetail(main, user, master, bookingId) {
  const booking = await App.api(`/bookings/${bookingId}`);
  const bill = booking.subModules?.billing || {};

  main.innerHTML = `
    <div class="page-header">
      <div><a href="?" style="font-size:0.85rem">&larr; Back</a><h1>${booking.booking_no} — Billing</h1></div>
      ${App.statusBadge(booking.status)}
    </div>

    <div class="card" style="margin-bottom:1rem">
      <h2>Booking Summary</h2>
      <div class="form-grid">
        <div class="form-group"><label>Route</label><input readonly value="${booking.pol_code} → ${booking.pod_code}"></div>
        <div class="form-group"><label>Origin / Destination</label><input readonly value="${booking.origin_branch_code} → ${booking.destination_branch_code}"></div>
        <div class="form-group"><label>Customer (AP)</label><input readonly value="${booking.customer_name || '—'}"></div>
        <div class="form-group"><label>Container</label><input readonly value="${booking.container_type || ''} ${booking.container_no || ''}"></div>
      </div>
    </div>

    <div class="card">
      <h2>Invoice & Payment</h2>
      <form id="billingForm" class="form-grid">
        <div class="form-group">
          <label>Customer (AP)</label>
          <select name="customer_id">
            <option value="">—</option>
            ${master.customers.map((c) => `<option value="${c.id}" ${c.id == (bill.customer_id || booking.customer_id) ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Invoice No.</label><input name="invoice_no" value="${bill.invoice_no || ''}" placeholder="Auto-generated"></div>
        <div class="form-group"><label>Invoice Date</label><input type="date" name="invoice_date" value="${bill.invoice_date || ''}"></div>
        <div class="form-group"><label>Amount</label><input type="number" step="0.01" name="amount" value="${bill.amount || ''}"></div>
        <div class="form-group"><label>Currency</label>
          <select name="currency">
            <option ${(bill.currency || 'PHP') === 'PHP' ? 'selected' : ''}>PHP</option>
            <option ${bill.currency === 'USD' ? 'selected' : ''}>USD</option>
          </select>
        </div>
        <div class="form-group"><label>Payment Mode</label>
          <select name="payment_mode">
            ${['Cash','Check','Bank Transfer','Credit','COD'].map((m) =>
              `<option ${m === bill.payment_mode ? 'selected' : ''}>${m}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group"><label>Payment Status</label>
          <select name="payment_status">
            ${['unpaid','partial','paid','waived'].map((s) =>
              `<option value="${s}" ${s === (bill.payment_status || 'unpaid') ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group full-width"><label>Remarks</label><textarea name="remarks">${bill.remarks || ''}</textarea></div>
        <div class="btn-group full-width">
          <button type="submit" class="btn btn-success">Save Billing</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById('billingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.customer_id) data.customer_id = parseInt(data.customer_id, 10);
    if (data.amount) data.amount = parseFloat(data.amount);
    try {
      await App.api(`/billing/${bookingId}`, { method: 'PUT', body: JSON.stringify(data) });
      alert('Billing saved successfully');
      location.reload();
    } catch (err) { alert(err.message); }
  });
}
