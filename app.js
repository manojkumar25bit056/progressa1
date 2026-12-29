const STORAGE_KEY = 'progressa_initiatives_v1';
const ACTIVITY_KEY = 'progressa_activity_v1';

const SEED_INITIATIVES = [
  {
    id: 'init-1',
    title: 'Riverside Park Cleanup & Native Planting',
    description: 'Monthly volunteer drive to remove litter along the riverfront and plant 300 native pollinator shrubs to restore the local habitat.',
    category: 'Environment',
    status: 'active',
    lead: 'Maya Patel',
    due: '2027-02-14',
    progress: 72,
    volunteers: 28,
    milestones: [
      { id: 'm-1', title: 'Secure city park permits & supplies', done: true },
      { id: 'm-2', title: 'Complete north bank debris removal', done: true },
      { id: 'm-3', title: 'Plant 300 native shrubs', done: false }
    ]
  },
  {
    id: 'init-2',
    title: 'Neighborhood Digital Literacy Workshop',
    description: 'Free weekend workshops teaching seniors and young families essential online safety, email, and telehealth skills at the public library.',
    category: 'Education',
    status: 'active',
    lead: 'Daniel Brooks',
    due: '2027-01-30',
    progress: 55,
    volunteers: 12,
    milestones: [
      { id: 'm-4', title: 'Reserve library computer lab', done: true },
      { id: 'm-5', title: 'Publish bilingual curriculum handouts', done: true },
      { id: 'm-6', title: 'Host Cohort 2 weekend sessions', done: false }
    ]
  },
  {
    id: 'init-3',
    title: 'Community Solar Microgrid Feasibility',
    description: 'Evaluating rooftop solar and shared battery storage options for the civic center to lower energy costs and provide emergency backup power.',
    category: 'Infrastructure',
    status: 'at-risk',
    lead: 'Elena Rostova',
    due: '2027-03-10',
    progress: 34,
    volunteers: 9,
    milestones: [
      { id: 'm-7', title: 'Complete structural roof inspection', done: true },
      { id: 'm-8', title: 'Finalize utility interconnection review', done: false },
      { id: 'm-9', title: 'Submit grant funding application', done: false }
    ]
  },
  {
    id: 'init-4',
    title: 'Mobile Fresh Produce Market',
    description: 'Partnering with regional growers to bring affordable seasonal produce pop-ups to underserved blocks every Thursday afternoon.',
    category: 'Health & Wellness',
    status: 'completed',
    lead: 'Marcus Chen',
    due: '2026-12-15',
    progress: 100,
    volunteers: 19,
    milestones: [
      { id: 'm-10', title: 'Sign agreements with 5 local farms', done: true },
      { id: 'm-11', title: 'Launch Thursday pop-up schedule', done: true }
    ]
  },
  {
    id: 'init-5',
    title: 'Eastside Mural & Public Art Trail',
    description: 'Co-creating four neighborhood murals with local artists and youth groups celebrating our community heritage.',
    category: 'Culture & Arts',
    status: 'planning',
    lead: 'Sofia Alvarez',
    due: '2027-04-22',
    progress: 18,
    volunteers: 15,
    milestones: [
      { id: 'm-12', title: 'Select wall sites with building owners', done: true },
      { id: 'm-13', title: 'Host community design voting night', done: false }
    ]
  }
];

const SEED_ACTIVITY = [
  { text: 'Maya Patel updated progress on Riverside Park Cleanup to 72%', time: '2 hours ago' },
  { text: 'Mobile Fresh Produce Market reached 100% completion', time: 'Yesterday' },
  { text: 'Daniel Brooks completed milestone "Publish bilingual curriculum handouts"', time: '2 days ago' },
  { text: 'Elena Rostova flagged Community Solar Microgrid as At Risk', time: '3 days ago' }
];

let initiatives = loadJSON(STORAGE_KEY, SEED_INITIATIVES);
let activities = loadJSON(ACTIVITY_KEY, SEED_ACTIVITY);
let currentView = 'dashboard';
let statusFilter = 'all';
let categoryFilter = 'all';
let searchQuery = '';
let activeDetailId = null;

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initiatives));
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities.slice(0, 12)));
}

function logActivity(text) {
  activities.unshift({ text, time: 'Just now' });
  saveState();
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function statusLabel(status) {
  return status === 'at-risk' ? 'At Risk' : status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function getFilteredInitiatives() {
  return initiatives.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.lead.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesStatus && matchesCat && matchesSearch;
  });
}

function renderAll() {
  renderSidebarSummary();
  renderStats();
  renderDashboard();
  renderInitiativesGrid();
  renderMilestonesView();
  renderMembersView();
  document.getElementById('nav-count-initiatives').textContent = initiatives.length;
}

function renderSidebarSummary() {
  const total = initiatives.length;
  const completed = initiatives.filter((i) => i.status === 'completed').length;
  const avgProgress = total
    ? Math.round(initiatives.reduce((sum, i) => sum + Number(i.progress || 0), 0) / total)
    : 0;
  document.getElementById('sidebar-goal-pct').textContent = `${avgProgress}%`;
  document.getElementById('sidebar-goal-bar').style.width = `${avgProgress}%`;
  document.getElementById('sidebar-goal-note').textContent = `${completed} of ${total} completed`;
}

function renderStats() {
  const total = initiatives.length;
  const active = initiatives.filter((i) => i.status === 'active').length;
  const completed = initiatives.filter((i) => i.status === 'completed').length;
  const atRisk = initiatives.filter((i) => i.status === 'at-risk').length;
  const volunteers = initiatives.reduce((sum, i) => sum + Number(i.volunteers || 0), 0);

  const stats = [
    {
      label: 'Total Initiatives',
      value: total,
      meta: `${active} currently active`,
      tone: 'indigo',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
    },
    {
      label: 'Completed',
      value: completed,
      meta: total ? `${Math.round((completed / total) * 100)}% completion rate` : 'No initiatives yet',
      tone: 'emerald',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
    },
    {
      label: 'At Risk',
      value: atRisk,
      meta: atRisk ? 'Needs community attention' : 'All initiatives on track',
      tone: 'rose',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    },
    {
      label: 'Active Volunteers',
      value: volunteers,
      meta: 'Across all community projects',
      tone: 'teal',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
    }
  ];

  document.getElementById('stats-grid').innerHTML = stats.map((s) => `
    <div class="stat-card">
      <div class="stat-top">
        <div class="stat-label">${escapeHtml(s.label)}</div>
        <div class="stat-icon ${s.tone}" aria-hidden="true">${s.icon}</div>
      </div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-meta">${escapeHtml(s.meta)}</div>
    </div>
  `).join('');
}

function renderDashboard() {
  const q = searchQuery.trim().toLowerCase();
  const list = initiatives
    .filter((i) => i.status !== 'completed')
    .filter((i) => !q || i.title.toLowerCase().includes(q) || i.lead.toLowerCase().includes(q))
    .slice(0, 4);

  const container = document.getElementById('dashboard-initiatives');
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">No active initiatives match your filter.</div>`;
  } else {
    container.innerHTML = list.map((item) => `
      <div class="initiative-row" data-open-detail="${item.id}">
        <div class="initiative-row-top">
          <span class="initiative-row-title">${escapeHtml(item.title)}</span>
          <span class="badge badge-${item.status}">${statusLabel(item.status)}</span>
        </div>
        <div class="initiative-row-meta">
          <span>Lead: ${escapeHtml(item.lead)}</span>
          <span>Due: ${formatDate(item.due)}</span>
          <span>${item.volunteers} volunteers</span>
        </div>
        <div class="row-progress">
          <div class="progress-track">
            <div class="progress-fill ${item.status}" style="width:${item.progress}%"></div>
          </div>
          <span>${item.progress}%</span>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('activity-feed').innerHTML = activities.slice(0, 6).map((act) => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div>
        <div>${escapeHtml(act.text)}</div>
        <div class="activity-time">${escapeHtml(act.time)}</div>
      </div>
    </div>
  `).join('');
}

function renderInitiativesGrid() {
  const list = getFilteredInitiatives();
  const grid = document.getElementById('initiatives-grid');

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state">No initiatives found. Try adjusting your filters or create a new initiative.</div>`;
    return;
  }

  grid.innerHTML = list.map((item) => `
    <article class="initiative-card" data-open-detail="${item.id}">
      <div class="card-top">
        <span class="badge badge-neutral">${escapeHtml(item.category)}</span>
        <span class="badge badge-${item.status}">${statusLabel(item.status)}</span>
      </div>
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      <p class="card-desc">${escapeHtml(item.description)}</p>
      <div class="row-progress">
        <div class="progress-track small">
          <div class="progress-fill ${item.status}" style="width:${item.progress}%"></div>
        </div>
        <span>${item.progress}%</span>
      </div>
      <div class="card-footer">
        <span>Lead: <strong>${escapeHtml(item.lead)}</strong></span>
        <span>${formatDate(item.due)}</span>
      </div>
    </article>
  `).join('');
}

function renderMilestonesView() {
  const allMilestones = [];
  initiatives.forEach((init) => {
    (init.milestones || []).forEach((m) => {
      allMilestones.push({ ...m, initId: init.id, initTitle: init.title, category: init.category });
    });
  });

  const doneCount = allMilestones.filter((m) => m.done).length;
  document.getElementById('milestones-summary').textContent = `${doneCount} of ${allMilestones.length} completed`;

  const board = document.getElementById('milestone-board');
  if (!allMilestones.length) {
    board.innerHTML = `<div class="empty-state">No milestones yet. Open an initiative to add milestones.</div>`;
    return;
  }

  board.innerHTML = allMilestones.map((m) => `
    <div class="milestone-item ${m.done ? 'done' : ''}">
      <input type="checkbox" ${m.done ? 'checked' : ''} data-toggle-milestone="${m.initId}:${m.id}" aria-label="Toggle milestone" />
      <div class="milestone-info">
        <div class="milestone-text">${escapeHtml(m.title)}</div>
        <div class="milestone-sub">${escapeHtml(m.initTitle)}</div>
      </div>
      <span class="badge badge-neutral">${escapeHtml(m.category)}</span>
    </div>
  `).join('');
}

function renderMembersView() {
  const memberMap = new Map();
  initiatives.forEach((init) => {
    const key = init.lead.trim();
    if (!memberMap.has(key)) {
      memberMap.set(key, { name: key, initiatives: 0, volunteers: 0, categories: new Set() });
    }
    const m = memberMap.get(key);
    m.initiatives += 1;
    m.volunteers += Number(init.volunteers || 0);
    m.categories.add(init.category);
  });

  const members = Array.from(memberMap.values());
  document.getElementById('members-grid').innerHTML = members.map((m) => {
    const initials = m.name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
    return `
      <div class="member-card">
        <div class="avatar">${escapeHtml(initials)}</div>
        <div>
          <div class="member-name">${escapeHtml(m.name)}</div>
          <div class="member-role">${m.initiatives} initiative${m.initiatives === 1 ? '' : 's'} · ${m.volunteers} volunteers</div>
          <div class="member-role">${escapeHtml(Array.from(m.categories).join(', '))}</div>
        </div>
      </div>
    `;
  }).join('');
}

function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${viewName}`).classList.add('active');

  document.querySelectorAll('.nav-item').forEach((n) => {
    n.classList.toggle('active', n.dataset.view === viewName);
  });

  const titles = {
    dashboard: ['Overview', 'Monitor community initiatives, progress, and team activity.'],
    initiatives: ['Initiatives', 'Create, filter, and manage all community projects.'],
    milestones: ['Milestones', 'Track deliverables across every active initiative.'],
    members: ['Members', 'Community leads coordinating local impact.']
  };
  document.getElementById('page-title').textContent = titles[viewName][0];
  document.getElementById('page-subtitle').textContent = titles[viewName][1];
  document.getElementById('sidebar').classList.remove('open');
}

function openInitiativeModal(editItem = null) {
  const modal = document.getElementById('initiative-modal');
  document.getElementById('modal-title').textContent = editItem ? 'Edit Initiative' : 'New Initiative';
  document.getElementById('modal-submit').textContent = editItem ? 'Save Changes' : 'Create Initiative';
  document.getElementById('form-id').value = editItem ? editItem.id : '';
  document.getElementById('form-title').value = editItem ? editItem.title : '';
  document.getElementById('form-description').value = editItem ? editItem.description : '';
  document.getElementById('form-category').value = editItem ? editItem.category : 'Environment';
  document.getElementById('form-status').value = editItem ? editItem.status : 'planning';
  document.getElementById('form-lead').value = editItem ? editItem.lead : '';
  document.getElementById('form-due').value = editItem ? editItem.due : '2027-03-31';
  const progress = editItem ? editItem.progress : 0;
  document.getElementById('form-progress').value = progress;
  document.getElementById('progress-label').textContent = `${progress}%`;
  document.getElementById('form-volunteers').value = editItem ? editItem.volunteers : 10;
  modal.hidden = false;
}

function closeInitiativeModal() {
  document.getElementById('initiative-modal').hidden = true;
}

function openDetailModal(id) {
  const item = initiatives.find((i) => i.id === id);
  if (!item) return;
  activeDetailId = id;

  document.getElementById('detail-category').className = 'badge badge-neutral';
  document.getElementById('detail-category').textContent = item.category;
  document.getElementById('detail-title').textContent = item.title;

  const milestonesHtml = (item.milestones || []).map((m) => `
    <div class="milestone-item ${m.done ? 'done' : ''}">
      <input type="checkbox" ${m.done ? 'checked' : ''} data-toggle-milestone="${item.id}:${m.id}" />
      <div class="milestone-info">
        <div class="milestone-text">${escapeHtml(m.title)}</div>
      </div>
    </div>
  `).join('') || `<div class="muted-text">No milestones added yet.</div>`;

  document.getElementById('detail-body').innerHTML = `
    <p style="font-size:0.92rem; color: var(--text-muted);">${escapeHtml(item.description)}</p>
    <div class="detail-meta-grid">
      <div>
        <div class="detail-meta-label">Status</div>
        <div class="detail-meta-value"><span class="badge badge-${item.status}">${statusLabel(item.status)}</span></div>
      </div>
      <div>
        <div class="detail-meta-label">Lead</div>
        <div class="detail-meta-value">${escapeHtml(item.lead)}</div>
      </div>
      <div>
        <div class="detail-meta-label">Target Date</div>
        <div class="detail-meta-value">${formatDate(item.due)}</div>
      </div>
    </div>
    <div>
      <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:600; margin-bottom:6px;">
        <span>Overall Progress</span>
        <span>${item.progress}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${item.status}" style="width:${item.progress}%"></div>
      </div>
    </div>
    <div>
      <div style="font-size:0.85rem; font-weight:700; margin-bottom:8px;">Milestones</div>
      <div class="milestone-board" style="margin-bottom:10px;">${milestonesHtml}</div>
      <div class="add-milestone-row">
        <input type="text" id="new-milestone-input" placeholder="Add a new milestone..." />
        <button type="button" class="btn btn-secondary" id="btn-add-milestone">Add</button>
      </div>
    </div>
  `;

  document.getElementById('detail-modal').hidden = false;
}

function closeDetailModal() {
  document.getElementById('detail-modal').hidden = true;
  activeDetailId = null;
}

function toggleMilestone(initId, milestoneId) {
  const item = initiatives.find((i) => i.id === initId);
  if (!item) return;
  const milestone = (item.milestones || []).find((m) => m.id === milestoneId);
  if (!milestone) return;
  milestone.done = !milestone.done;

  if (item.milestones.length > 0) {
    const done = item.milestones.filter((m) => m.done).length;
    item.progress = Math.round((done / item.milestones.length) * 100);
    if (item.progress === 100) item.status = 'completed';
    else if (item.status === 'completed') item.status = 'active';
  }

  logActivity(`${milestone.done ? 'Completed' : 'Reopened'} milestone "${milestone.title}" in ${item.title}`);
  renderAll();
  if (activeDetailId === initId) openDetailModal(initId);
}

// Event Listeners
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

document.addEventListener('click', (e) => {
  const navTarget = e.target.closest('[data-nav-target]');
  if (navTarget) {
    switchView(navTarget.dataset.navTarget);
    return;
  }

  const detailTrigger = e.target.closest('[data-open-detail]');
  if (detailTrigger) {
    openDetailModal(detailTrigger.dataset.openDetail);
    return;
  }

  if (e.target.id === 'btn-add-milestone' && activeDetailId) {
    const input = document.getElementById('new-milestone-input');
    const title = input.value.trim();
    if (!title) return;
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    item.milestones = item.milestones || [];
    item.milestones.push({ id: 'm-' + Date.now(), title, done: false });
    logActivity(`Added milestone "${title}" to ${item.title}`);
    renderAll();
    openDetailModal(activeDetailId);
    showToast('Milestone added');
  }
});

document.addEventListener('change', (e) => {
  const toggleKey = e.target.dataset?.toggleMilestone;
  if (toggleKey) {
    const [initId, mId] = toggleKey.split(':');
    toggleMilestone(initId, mId);
  }
});

document.getElementById('global-search').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderDashboard();
  renderInitiativesGrid();
});

document.getElementById('status-filters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  statusFilter = chip.dataset.status;
  document.querySelectorAll('#status-filters .chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
  renderInitiativesGrid();
});

document.getElementById('category-filter').addEventListener('change', (e) => {
  categoryFilter = e.target.value;
  renderInitiativesGrid();
});

document.getElementById('btn-new-initiative').addEventListener('click', () => openInitiativeModal(null));
document.getElementById('modal-close').addEventListener('click', closeInitiativeModal);
document.getElementById('modal-cancel').addEventListener('click', closeInitiativeModal);
document.getElementById('detail-close').addEventListener('click', closeDetailModal);
document.getElementById('detail-done').addEventListener('click', closeDetailModal);

document.getElementById('form-progress').addEventListener('input', (e) => {
  document.getElementById('progress-label').textContent = `${e.target.value}%`;
});

document.getElementById('initiative-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('form-id').value;
  const payload = {
    title: document.getElementById('form-title').value.trim(),
    description: document.getElementById('form-description').value.trim(),
    category: document.getElementById('form-category').value,
    status: document.getElementById('form-status').value,
    lead: document.getElementById('form-lead').value.trim(),
    due: document.getElementById('form-due').value,
    progress: Number(document.getElementById('form-progress').value),
    volunteers: Number(document.getElementById('form-volunteers').value)
  };

  if (payload.status === 'completed') payload.progress = 100;

  if (id) {
    const idx = initiatives.findIndex((i) => i.id === id);
    if (idx !== -1) {
      initiatives[idx] = { ...initiatives[idx], ...payload };
      logActivity(`Updated initiative "${payload.title}"`);
      showToast('Initiative updated');
    }
  } else {
    initiatives.unshift({
      id: 'init-' + Date.now(),
      ...payload,
      milestones: []
    });
    logActivity(`Created new initiative "${payload.title}" led by ${payload.lead}`);
    showToast('Initiative created');
  }

  saveState();
  closeInitiativeModal();
  renderAll();
});

document.getElementById('detail-edit').addEventListener('click', () => {
  const item = initiatives.find((i) => i.id === activeDetailId);
  closeDetailModal();
  if (item) openInitiativeModal(item);
});

document.getElementById('detail-delete').addEventListener('click', () => {
  const item = initiatives.find((i) => i.id === activeDetailId);
  if (!item) return;
  initiatives = initiatives.filter((i) => i.id !== activeDetailId);
  logActivity(`Removed initiative "${item.title}"`);
  saveState();
  closeDetailModal();
  renderAll();
  showToast('Initiative deleted');
});

document.getElementById('mobile-menu-btn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// Close modals on backdrop click
document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.hidden = true;
  });
});

// Initial render
renderAll();
