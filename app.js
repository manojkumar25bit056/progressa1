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
    category: 'Technology',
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
    category: 'Healthcare',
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
    category: 'Community Development',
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
let priorityFilter = 'all';
let deadlineFilter = 'all';
let managerFilter = '';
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

const STATUS_LABELS = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  'on-hold': 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
  active: 'In Progress',
  planning: 'Not Started',
  'at-risk': 'On Hold'
};

function statusLabel(status) {
  return STATUS_LABELS[status] || status;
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
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const mQ = managerFilter.trim().toLowerCase();
  const q = searchQuery.trim().toLowerCase();

  return initiatives.filter((item) => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
    const itemPriority = (item.priority || 'medium').toLowerCase();
    const matchesPriority = priorityFilter === 'all' || itemPriority === priorityFilter;
    const matchesManager = !mQ || (item.lead || '').toLowerCase().includes(mQ);

    let matchesDeadline = true;
    if (deadlineFilter !== 'all') {
      if (item.status === 'completed' || !item.due) {
        matchesDeadline = false;
      } else {
        const due = new Date(item.due + 'T00:00:00');
        const diffDays = Math.ceil((due - today) / 86400000);
        if (deadlineFilter === 'overdue') matchesDeadline = diffDays < 0;
        else if (deadlineFilter === 'soon') matchesDeadline = diffDays >= 0 && diffDays <= 14;
        else if (deadlineFilter === 'upcoming') matchesDeadline = diffDays >= 0;
      }
    }

    const matchesSearch = !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.lead.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      itemPriority.includes(q);
    return matchesStatus && matchesCat && matchesPriority && matchesManager && matchesDeadline && matchesSearch;
  });
}

function getDueIndicator(dueStr, status) {
  if (status === 'completed') {
    return { label: 'Completed', cls: 'badge-completed' };
  }
  if (!dueStr) return { label: 'No date', cls: 'badge-neutral' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueStr + 'T00:00:00');
  const diffDays = Math.ceil((due - today) / 86400000);
  if (diffDays < 0) return { label: `Overdue ${Math.abs(diffDays)}d`, cls: 'badge-cancelled' };
  if (diffDays === 0) return { label: 'Due Today', cls: 'badge-on-hold' };
  if (diffDays <= 14) return { label: `${diffDays}d left`, cls: 'badge-on-hold' };
  return { label: `${diffDays}d left`, cls: 'badge-neutral' };
}

function renderDeadlinesOverview() {
  const overdueEl = document.getElementById('overdue-list');
  const upcomingEl = document.getElementById('upcoming-list');
  const completedEl = document.getElementById('completed-list');
  if (!overdueEl || !upcomingEl || !completedEl) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdue = [];
  const upcoming = [];
  const completed = [];

  initiatives.forEach((item) => {
    if (item.status === 'completed') {
      completed.push(item);
      return;
    }
    if (!item.due) return;
    const due = new Date(item.due + 'T00:00:00');
    if (due < today) overdue.push(item);
    else upcoming.push(item);
  });

  upcoming.sort((a, b) => new Date(a.due) - new Date(b.due));

  const renderMini = (list, emptyText) =>
    list.length
      ? list.map((item) => {
          const ind = getDueIndicator(item.due, item.status);
          return `
            <div class="initiative-row" data-open-detail="${item.id}" style="padding:10px 12px;">
              <div class="initiative-row-top" style="margin-bottom:4px;">
                <span class="initiative-row-title" style="font-size:0.86rem;">${escapeHtml(item.title)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; color:var(--text-muted);">
                <span>${formatDate(item.due)}</span>
                <span class="badge ${ind.cls}">${ind.label}</span>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="muted-text">${emptyText}</div>`;

  overdueEl.innerHTML = renderMini(overdue, 'No overdue initiatives.');
  upcomingEl.innerHTML = renderMini(upcoming.slice(0, 4), 'No upcoming deadlines.');
  completedEl.innerHTML = renderMini(completed.slice(0, 4), 'No completed activities yet.');

  const summary = document.getElementById('deadlines-summary');
  if (summary) {
    summary.textContent = `${overdue.length} overdue · ${upcoming.length} upcoming · ${completed.length} completed`;
  }
}

let activityFilter = 'all';

function inferActivityType(act) {
  if (act.type) return act.type;
  const t = (act.text || '').toLowerCase();
  if (t.includes('created new initiative') || t.includes('created initiative')) return 'created';
  if (t.includes('task')) return 'task';
  if (t.includes('100%') || t.includes('completed')) return 'completed';
  if (t.includes('progress')) return 'progress';
  if (t.includes('status') || t.includes('flagged') || t.includes('risk')) return 'status';
  return 'progress';
}

function renderTimeline() {
  const listEl = document.getElementById('timeline-list');
  if (!listEl) return;
  const items = activities
    .map((a) => ({ ...a, type: inferActivityType(a) }))
    .filter((a) => activityFilter === 'all' || a.type === activityFilter);

  if (!items.length) {
    listEl.innerHTML = `<div class="empty-state">No activity entries match this filter.</div>`;
    return;
  }

  listEl.innerHTML = items.map((act) => `
    <div class="timeline-item">
      <div class="timeline-dot ${act.type}"></div>
      <div class="timeline-top">
        <span class="badge badge-neutral">${act.type}</span>
        <span class="timeline-time">${escapeHtml(act.time)}</span>
      </div>
      <div class="timeline-text">${escapeHtml(act.text)}</div>
    </div>
  `).join('');
}

function renderAll() {
  renderSidebarSummary();
  renderStats();
  renderDashboard();
  renderDeadlinesOverview();
  renderInitiativesGrid();
  renderMilestonesView();
  renderMembersView();
  renderTimeline();
  if (typeof renderAnalytics === 'function') renderAnalytics();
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
  const active = initiatives.filter((i) => i.status === 'in-progress' || i.status === 'active').length;
  const completed = initiatives.filter((i) => i.status === 'completed').length;
  const pending = initiatives.filter((i) => ['not-started', 'on-hold', 'planning', 'at-risk'].includes(i.status)).length;

  const stats = [
    {
      label: 'Total Initiatives',
      value: total,
      meta: `${active} active · ${pending} pending`,
      tone: 'indigo',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
    },
    {
      label: 'Active Initiatives',
      value: active,
      meta: 'Currently in progress',
      tone: 'teal',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>'
    },
    {
      label: 'Completed Initiatives',
      value: completed,
      meta: total ? `${Math.round((completed / total) * 100)}% completion rate` : 'No initiatives yet',
      tone: 'emerald',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
    },
    {
      label: 'Pending Initiatives',
      value: pending,
      meta: pending ? 'Planning or needs attention' : 'All initiatives on track',
      tone: 'rose',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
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
  const tbody = document.getElementById('initiatives-table-body');
  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No initiatives found. Try adjusting your filters or create a new initiative.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((item) => {
    const priority = item.priority || 'medium';
    return `
      <tr data-open-detail="${item.id}">
        <td class="table-title">${escapeHtml(item.title)}</td>
        <td><span class="badge badge-neutral">${escapeHtml(item.category)}</span></td>
        <td>${escapeHtml(item.lead)}</td>
        <td style="min-width:130px;">
          <div class="row-progress">
            <div class="progress-track small">
              <div class="progress-fill ${item.status}" style="width:${item.progress}%"></div>
            </div>
            <span>${item.progress}%</span>
          </div>
        </td>
        <td>
          <div>${formatDate(item.due)}</div>
          <span class="badge ${getDueIndicator(item.due, item.status).cls}" style="margin-top:3px;">${getDueIndicator(item.due, item.status).label}</span>
        </td>
        <td><span class="priority-badge priority-${priority}">${priority}</span></td>
        <td><span class="badge badge-${item.status}">${statusLabel(item.status)}</span></td>
      </tr>
    `;
  }).join('');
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
    members: ['Members', 'Community leads coordinating local impact.'],
    activity: ['Activity Timeline', 'Chronological history of initiatives, tasks, progress, and completions.'],
    announcements: ['Announcements', 'Important community information and official initiative updates.'],
    analytics: ['Analytics Dashboard', 'Track completion rates, pending tasks, overdue projects, and community impact.']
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
  document.getElementById('form-status').value = editItem ? editItem.status : 'not-started';
  document.getElementById('form-priority').value = editItem ? (editItem.priority || 'medium') : 'medium';
  document.getElementById('form-lead').value = editItem ? editItem.lead : '';
  document.getElementById('form-location').value = editItem ? (editItem.location || '') : '';
  document.getElementById('form-start').value = editItem ? (editItem.startDate || '2026-12-29') : '2026-12-29';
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

  const objectives = item.objectives || [
    `Deliver core goals for ${item.category.toLowerCase()} impact`,
    'Coordinate volunteers and track milestone completion',
    'Share transparent progress updates with the community'
  ];
  const team = item.team || [{ name: item.lead, role: 'Assigned Manager' }];
  const normalizedTeam = team.map((t) => (typeof t === 'string' ? { name: t, role: 'Contributor' } : t));
  const files = item.files || [];
  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };
  const filesHtml = files.length
    ? files.map((f, idx) => `
      <div class="milestone-item" style="gap:10px;">
        ${f.dataUrl && (f.type || '').startsWith('image/')
          ? `<img src="${f.dataUrl}" alt="${escapeHtml(f.name)}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid var(--border); flex-shrink:0;" />`
          : `<span class="badge badge-neutral">${escapeHtml((f.name.split('.').pop() || 'FILE').toUpperCase())}</span>`}
        <div class="milestone-info">
          <div class="milestone-text">${escapeHtml(f.name)}</div>
          <div class="milestone-sub">${formatFileSize(f.size)} · Uploaded by ${escapeHtml(f.uploadedBy || 'Member')} · ${escapeHtml(f.uploadedAt || 'Recent')}</div>
        </div>
        ${f.dataUrl ? `<a class="btn btn-secondary" style="padding:5px 10px; font-size:0.78rem; text-decoration:none;" href="${f.dataUrl}" download="${escapeHtml(f.name)}">View</a>` : ''}
        ${canManageTasks ? `<button type="button" class="icon-btn" data-remove-file="${item.id}:${idx}" title="Remove file" aria-label="Remove file">×</button>` : ''}
      </div>
    `).join('')
    : `<div class="muted-text">No files uploaded yet.</div>`;

  const resources = item.resources || ['Volunteer Handbook', 'Community Budget Sheet', 'Local Venue Permit'];
  const tasks = item.tasks || [];
  const tasksDone = tasks.filter((t) => t.done).length;
  const tasksHtml = tasks.map((t) => `
    <div class="milestone-item ${t.done ? 'done' : ''}">
      <input type="checkbox" ${t.done ? 'checked' : ''} data-toggle-task="${item.id}:${t.id}" aria-label="Toggle task" />
      <div class="milestone-info">
        <div class="milestone-text">${escapeHtml(t.title)}</div>
        <div class="milestone-sub">Assigned to: ${escapeHtml(t.assignee || 'Unassigned')} · Due: ${formatDate(t.due)}</div>
      </div>
    </div>
  `).join('') || `<div class="muted-text">No tasks created yet.</div>`;

  const canManageTasks = getPermissions().canAddMilestone;

  const comments = item.comments || [
    { id: 'c-1', author: item.lead, type: 'comment', text: 'Welcome everyone! Feel free to share suggestions or questions about this initiative here.', time: 'Initial' }
  ];

  const updates = item.updates || [
    { text: `Initiative "${item.title}" is currently ${statusLabel(item.status).toLowerCase()} at ${item.progress}% progress.`, author: item.lead, time: 'Recent' }
  ];

  document.getElementById('detail-body').innerHTML = `
    <div class="detail-section">
      <div class="detail-section-title">Description</div>
      <p style="font-size:0.9rem; color: var(--text-muted);">${escapeHtml(item.description)}</p>
    </div>
    <div class="detail-meta-grid">
      <div>
        <div class="detail-meta-label">Status</div>
        <div class="detail-meta-value"><span class="badge badge-${item.status}">${statusLabel(item.status)}</span></div>
      </div>
      <div>
        <div class="detail-meta-label">Assigned Manager</div>
        <div class="detail-meta-value">${escapeHtml(item.lead)}</div>
      </div>
      <div>
        <div class="detail-meta-label">Location</div>
        <div class="detail-meta-value">${escapeHtml(item.location || 'TBD')}</div>
      </div>
      <div>
        <div class="detail-meta-label">Start Date</div>
        <div class="detail-meta-value">${formatDate(item.startDate)}</div>
      </div>
      <div>
        <div class="detail-meta-label">Deadline</div>
        <div class="detail-meta-value">${formatDate(item.due)}</div>
      </div>
      <div>
        <div class="detail-meta-label">Volunteers</div>
        <div class="detail-meta-value">${item.volunteers}</div>
      </div>
    </div>
    <div class="detail-section">
      <div style="display:flex; justify-content:space-between; font-size:0.84rem; font-weight:700;">
        <span>Overall Progress</span>
        <span id="detail-progress-label">${item.progress}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${item.status}" id="detail-progress-fill" style="width:${item.progress}%"></div>
      </div>
      <div class="add-milestone-row" style="align-items:center; margin-top:4px;">
        <input type="range" id="detail-progress-slider" min="0" max="100" value="${item.progress}" style="flex:1; accent-color: var(--primary);" aria-label="Update completion percentage" />
        <button type="button" class="btn btn-secondary" id="btn-save-progress">Save Progress</button>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Objectives</div>
      <ul class="detail-list">
        ${objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
      </ul>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Team Members &amp; Responsibilities</div>
      <div class="team-chips">
        ${normalizedTeam.map((t, idx) => `
          <span class="team-chip" style="display:inline-flex; align-items:center; gap:6px;">
            <span><strong>${escapeHtml(t.name)}</strong> · ${escapeHtml(t.role || 'Contributor')}</span>
            ${canManageTasks ? `<button type="button" data-remove-member="${item.id}:${idx}" aria-label="Remove member" style="border:none; background:none; color:inherit; cursor:pointer; font-weight:700; padding:0 2px;">×</button>` : ''}
          </span>
        `).join('')}
      </div>
      ${canManageTasks ? `
        <div class="add-milestone-row" style="flex-wrap:wrap; margin-top:4px;">
          <input type="text" id="new-member-name" placeholder="Member name..." style="flex:1; min-width:130px;" />
          <input type="text" id="new-member-role" placeholder="Responsibility..." style="flex:1; min-width:130px;" />
          <button type="button" class="btn btn-secondary" id="btn-add-member">Add Member</button>
        </div>
      ` : ''}
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Resources</div>
      <ul class="detail-list">
        ${resources.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
      </ul>
    </div>
    <div class="detail-section">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div class="detail-section-title">Documents &amp; Files (${files.length})</div>
      </div>
      <div class="milestone-board" style="margin-bottom:6px;">${filesHtml}</div>
      <div class="add-milestone-row" style="align-items:center;">
        <input type="file" id="new-file-input" style="flex:1; font-size:0.82rem;" aria-label="Upload supporting file" />
        <button type="button" class="btn btn-secondary" id="btn-upload-file">Upload</button>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Milestones</div>
      <div class="milestone-board" style="margin-bottom:6px;">${milestonesHtml}</div>
      <div class="add-milestone-row">
        <input type="text" id="new-milestone-input" placeholder="Add a new milestone..." />
        <button type="button" class="btn btn-secondary" id="btn-add-milestone">Add</button>
      </div>
    </div>
    <div class="detail-section">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div class="detail-section-title">Tasks</div>
        <span class="muted-text">${tasksDone} of ${tasks.length} completed</span>
      </div>
      <div class="milestone-board" style="margin-bottom:6px;">${tasksHtml}</div>
      ${canManageTasks ? `
        <div class="add-milestone-row" style="flex-wrap:wrap;">
          <input type="text" id="new-task-title" placeholder="Task title..." style="flex:2; min-width:140px;" />
          <input type="text" id="new-task-assignee" placeholder="Assign to..." style="flex:1; min-width:110px;" />
          <input type="date" id="new-task-due" style="padding:8px 10px; border:1px solid var(--border); border-radius:var(--radius-sm); font:inherit; font-size:0.84rem;" />
          <button type="button" class="btn btn-secondary" id="btn-add-task">Add Task</button>
        </div>
      ` : ''}
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Updates</div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${updates.map((u) => `
          <div class="update-item">
            <div>${escapeHtml(u.text)}</div>
            <div class="update-meta">${escapeHtml(u.author)} · ${escapeHtml(u.time)}</div>
          </div>
        `).join('')}
      </div>
      <div class="add-milestone-row">
        <input type="text" id="new-update-input" placeholder="Post a progress update..." />
        <button type="button" class="btn btn-secondary" id="btn-add-update">Post</button>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Discussion &amp; Comments (${comments.length})</div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${comments.map((c) => `
          <div class="update-item" style="border-left-color: ${c.type === 'suggestion' ? 'var(--accent)' : c.type === 'question' ? 'var(--warning)' : 'var(--purple)'};">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
              <span class="badge badge-neutral">${escapeHtml(c.type || 'comment')}</span>
              <span class="update-meta" style="margin:0;">${escapeHtml(c.author)} · ${escapeHtml(c.time)}</span>
            </div>
            <div>${escapeHtml(c.text)}</div>
          </div>
        `).join('')}
      </div>
      <div class="add-milestone-row" style="flex-wrap:wrap;">
        <select id="new-comment-type" style="padding:8px 10px; border:1px solid var(--border); border-radius:var(--radius-sm); font:inherit; font-size:0.84rem; background:var(--surface);">
          <option value="comment">Comment</option>
          <option value="suggestion">Suggestion</option>
          <option value="question">Question</option>
        </select>
        <input type="text" id="new-comment-input" placeholder="Share a suggestion, question, or comment..." style="flex:1; min-width:180px;" />
        <button type="button" class="btn btn-secondary" id="btn-add-comment">Send</button>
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

  if (e.target.id === 'btn-upload-file' && activeDetailId) {
    const fileInput = document.getElementById('new-file-input');
    const file = fileInput?.files?.[0];
    if (!file) {
      showToast('Please choose a file to upload.');
      return;
    }
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    const uploader = getActiveSession()?.username || 'Member';
    const saveFileEntry = (dataUrl) => {
      item.files = item.files || [];
      item.files.unshift({
        id: 'f-' + Date.now(),
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl: dataUrl || null,
        uploadedBy: uploader,
        uploadedAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      });
      logActivity(`${uploader} uploaded file "${file.name}" to ${item.title}`);
      saveState();
      renderAll();
      openDetailModal(activeDetailId);
      showToast(`Uploaded ${file.name}`);
    };
    if (file.size <= 512000) {
      const reader = new FileReader();
      reader.onload = () => saveFileEntry(reader.result);
      reader.onerror = () => saveFileEntry(null);
      reader.readAsDataURL(file);
    } else {
      saveFileEntry(null);
    }
  }

  const removeFileKey = e.target.dataset?.removeFile;
  if (removeFileKey) {
    if (!getPermissions().canAddMilestone) return;
    const [initId, idxStr] = removeFileKey.split(':');
    const item = initiatives.find((i) => i.id === initId);
    if (!item || !item.files) return;
    const removed = item.files.splice(Number(idxStr), 1)[0];
    if (removed) {
      logActivity(`Removed file "${removed.name}" from ${item.title}`);
      saveState();
      renderAll();
      openDetailModal(initId);
      showToast(`Removed ${removed.name}`);
    }
  }

  if (e.target.id === 'btn-add-comment' && activeDetailId) {
    const input = document.getElementById('new-comment-input');
    const type = document.getElementById('new-comment-type').value;
    const text = input.value.trim();
    if (!text) return;
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    const author = getActiveSession()?.username || 'Community Member';
    item.comments = item.comments || [];
    item.comments.push({ id: 'c-' + Date.now(), author, type, text, time: 'Just now' });
    logActivity(`${author} posted a ${type} on ${item.title}`);
    if (typeof pushNotification === 'function') {
      pushNotification('update', `${author} added a ${type} on "${item.title}".`);
    }
    saveState();
    renderAll();
    openDetailModal(activeDetailId);
    showToast(`${type.charAt(0).toUpperCase() + type.slice(1)} posted`);
  }

  if (e.target.id === 'btn-add-update' && activeDetailId) {
    const input = document.getElementById('new-update-input');
    const text = input.value.trim();
    if (!text) return;
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    const author = getActiveSession()?.username || item.lead;
    item.updates = item.updates || [];
    item.updates.unshift({ text, author, time: 'Just now' });
    logActivity(`${author} posted an update on ${item.title}`);
    saveState();
    renderAll();
    openDetailModal(activeDetailId);
    showToast('Update posted');
  }

  if (e.target.id === 'btn-add-member' && activeDetailId) {
    if (!getPermissions().canAddMilestone) {
      showToast('Only Admins and Initiative Managers can manage team members.');
      return;
    }
    const name = document.getElementById('new-member-name').value.trim();
    const role = document.getElementById('new-member-role').value.trim() || 'Contributor';
    if (!name) return;
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    item.team = (item.team || [{ name: item.lead, role: 'Assigned Manager' }]).map((t) =>
      typeof t === 'string' ? { name: t, role: 'Contributor' } : t
    );
    item.team.push({ name, role });
    logActivity(`Added ${name} (${role}) to ${item.title}`);
    saveState();
    renderAll();
    openDetailModal(activeDetailId);
    showToast(`${name} added to team`);
  }

  const removeMemberKey = e.target.dataset?.removeMember;
  if (removeMemberKey) {
    if (!getPermissions().canAddMilestone) return;
    const [initId, idxStr] = removeMemberKey.split(':');
    const item = initiatives.find((i) => i.id === initId);
    if (!item || !item.team) return;
    const removed = item.team.splice(Number(idxStr), 1)[0];
    if (removed) {
      const rName = typeof removed === 'string' ? removed : removed.name;
      logActivity(`Removed ${rName} from ${item.title}`);
      saveState();
      renderAll();
      openDetailModal(initId);
      showToast(`${rName} removed from team`);
    }
  }

  if (e.target.id === 'btn-add-task' && activeDetailId) {
    if (!getPermissions().canAddMilestone) {
      showToast('Only Admins and Initiative Managers can create tasks.');
      return;
    }
    const title = document.getElementById('new-task-title').value.trim();
    const assignee = document.getElementById('new-task-assignee').value.trim() || 'Unassigned';
    const due = document.getElementById('new-task-due').value;
    if (!title) return;
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    item.tasks = item.tasks || [];
    item.tasks.push({ id: 't-' + Date.now(), title, assignee, due, done: false });
    logActivity(`Created task "${title}" assigned to ${assignee} in ${item.title}`);
    saveState();
    renderAll();
    openDetailModal(activeDetailId);
    showToast('Task created');
  }

  if (e.target.id === 'btn-save-progress' && activeDetailId) {
    const slider = document.getElementById('detail-progress-slider');
    const value = Number(slider.value);
    const item = initiatives.find((i) => i.id === activeDetailId);
    if (!item) return;
    item.progress = value;
    if (value === 100) item.status = 'completed';
    else if (item.status === 'completed') item.status = 'active';
    const actor = getActiveSession()?.username || item.lead;
    logActivity(`${actor} updated progress on ${item.title} to ${value}%`);
    saveState();
    renderAll();
    openDetailModal(activeDetailId);
    showToast(`Progress updated to ${value}%`);
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'detail-progress-slider') {
    const val = e.target.value;
    const label = document.getElementById('detail-progress-label');
    const fill = document.getElementById('detail-progress-fill');
    if (label) label.textContent = `${val}%`;
    if (fill) fill.style.width = `${val}%`;
  }
});

document.addEventListener('change', (e) => {
  const toggleKey = e.target.dataset?.toggleMilestone;
  if (toggleKey) {
    const [initId, mId] = toggleKey.split(':');
    toggleMilestone(initId, mId);
  }
  const taskKey = e.target.dataset?.toggleTask;
  if (taskKey) {
    const [initId, taskId] = taskKey.split(':');
    const item = initiatives.find((i) => i.id === initId);
    const task = (item?.tasks || []).find((t) => t.id === taskId);
    if (!task) return;
    task.done = !task.done;
    logActivity(`${task.done ? 'Completed' : 'Reopened'} task "${task.title}" (${task.assignee}) in ${item.title}`);
    saveState();
    renderAll();
    if (activeDetailId === initId) openDetailModal(initId);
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

document.getElementById('activity-filters')?.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  activityFilter = chip.dataset.actType;
  document.querySelectorAll('#activity-filters .chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
  renderTimeline();
});

document.getElementById('category-filter').addEventListener('change', (e) => {
  categoryFilter = e.target.value;
  renderInitiativesGrid();
});

document.getElementById('priority-filter')?.addEventListener('change', (e) => {
  priorityFilter = e.target.value;
  renderInitiativesGrid();
});

document.getElementById('deadline-filter')?.addEventListener('change', (e) => {
  deadlineFilter = e.target.value;
  renderInitiativesGrid();
});

document.getElementById('manager-filter')?.addEventListener('input', (e) => {
  managerFilter = e.target.value;
  renderInitiativesGrid();
});

document.getElementById('btn-clear-filters')?.addEventListener('click', () => {
  statusFilter = 'all';
  categoryFilter = 'all';
  priorityFilter = 'all';
  deadlineFilter = 'all';
  managerFilter = '';
  searchQuery = '';
  document.getElementById('global-search').value = '';
  document.getElementById('category-filter').value = 'all';
  document.getElementById('priority-filter').value = 'all';
  document.getElementById('deadline-filter').value = 'all';
  document.getElementById('manager-filter').value = '';
  document.querySelectorAll('#status-filters .chip').forEach((c) => {
    c.classList.toggle('active', c.dataset.status === 'all');
  });
  renderDashboard();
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
    priority: document.getElementById('form-priority').value,
    lead: document.getElementById('form-lead').value.trim(),
    location: document.getElementById('form-location').value.trim(),
    startDate: document.getElementById('form-start').value,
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
  if (!getPermissions().canEdit) {
    showToast('You do not have permission to edit initiatives.');
    return;
  }
  const item = initiatives.find((i) => i.id === activeDetailId);
  closeDetailModal();
  if (item) openInitiativeModal(item);
});

document.getElementById('detail-delete').addEventListener('click', () => {
  if (!getPermissions().canDelete) {
    showToast('Only Admins can delete initiatives.');
    return;
  }
  const item = initiatives.find((i) => i.id === activeDetailId);
  if (!item) return;
  if (!confirm(`Are you sure you want to permanently delete "${item.title}"?`)) {
    return;
  }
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

// =========================
// Authentication Module
// =========================
const USERS_KEY = 'progressa_users_v1';
const SESSION_KEY = 'progressa_session_v1';

let pendingReset = null;

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  member: 'Member'
};

const ROLE_PERMISSIONS = {
  admin: { canCreate: true, canEdit: true, canDelete: true, canAddMilestone: true },
  manager: { canCreate: true, canEdit: true, canDelete: false, canAddMilestone: true },
  member: { canCreate: false, canEdit: false, canDelete: false, canAddMilestone: false }
};

function getCurrentRole() {
  return getActiveSession()?.role || 'member';
}

function getPermissions() {
  return ROLE_PERMISSIONS[getCurrentRole()] || ROLE_PERMISSIONS.member;
}

async function ensureDemoUser() {
  const users = getUsers();
  const demoAccounts = [
    { id: 'user-admin', username: 'maya_patel', email: 'maya@progressa.local', role: 'admin' },
    { id: 'user-manager', username: 'daniel_brooks', email: 'daniel@progressa.local', role: 'manager' },
    { id: 'user-member', username: 'sofia_alvarez', email: 'sofia@progressa.local', role: 'member' }
  ];
  let changed = false;
  for (const acc of demoAccounts) {
    if (!users.some((u) => u.email.toLowerCase() === acc.email)) {
      const salt = generateSalt();
      const passwordHash = await hashPassword('Progressa#2026', salt);
      users.push({ ...acc, salt, passwordHash, createdAt: new Date().toISOString() });
      changed = true;
    }
  }
  if (changed) saveUsers(users);
}

function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setActiveSession(user, remember) {
  const session = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role || 'member',
    signedInAt: new Date().toISOString()
  };
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  applySessionUI(session);
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  applySessionUI(null);
}

function applySessionUI(session) {
  const authScreen = document.getElementById('auth-screen');
  const appShell = document.getElementById('app-shell');
  if (!session) {
    authScreen.hidden = false;
    appShell.hidden = true;
    return;
  }
  authScreen.hidden = true;
  appShell.hidden = false;
  const initials = session.username.slice(0, 2).toUpperCase();
  const role = session.role || 'member';
  const perms = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.member;

  document.getElementById('user-avatar').textContent = initials;
  document.getElementById('user-name').textContent = session.username;
  document.getElementById('user-email').textContent = session.email;

  const badge = document.getElementById('user-role-badge');
  badge.textContent = ROLE_LABELS[role] || 'Member';
  badge.className = `role-badge role-${role}`;

  // Role-based UI access
  const newBtn = document.getElementById('btn-new-initiative');
  if (newBtn) newBtn.style.display = perms.canCreate ? '' : 'none';
  const editBtn = document.getElementById('detail-edit');
  if (editBtn) editBtn.style.display = perms.canEdit ? '' : 'none';
  const delBtn = document.getElementById('detail-delete');
  if (delBtn) delBtn.style.display = perms.canDelete ? '' : 'none';
}

function showAuthAlert(message, type = 'error') {
  const el = document.getElementById('auth-alert');
  el.textContent = message;
  el.className = `auth-alert ${type}`;
  el.hidden = false;
}

function clearAuthAlert() {
  const el = document.getElementById('auth-alert');
  el.hidden = true;
  el.textContent = '';
}

function switchAuthMode(mode) {
  clearAuthAlert();
  document.querySelectorAll('.auth-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.authMode === mode);
  });
  document.getElementById('auth-tabs').hidden = mode === 'forgot';
  document.getElementById('login-form').hidden = mode !== 'login';
  document.getElementById('register-form').hidden = mode !== 'register';
  document.getElementById('forgot-form').hidden = mode !== 'forgot';
  if (mode === 'forgot') {
    pendingReset = null;
    document.getElementById('forgot-reset-fields').hidden = true;
    document.getElementById('forgot-submit-btn').textContent = 'Send Reset Code';
  }
}

function evaluatePasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak password', cls: 'weak' };
  if (score <= 3) return { label: 'Medium strength', cls: 'medium' };
  return { label: 'Strong password', cls: 'strong' };
}

document.querySelectorAll('.auth-tab').forEach((tab) => {
  tab.addEventListener('click', () => switchAuthMode(tab.dataset.authMode));
});

document.getElementById('btn-open-forgot').addEventListener('click', () => switchAuthMode('forgot'));
document.getElementById('btn-back-login').addEventListener('click', () => switchAuthMode('login'));

document.querySelectorAll('.toggle-pw').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.toggleTarget);
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.textContent = showing ? 'Show' : 'Hide';
  });
});

document.getElementById('reg-password').addEventListener('input', (e) => {
  const el = document.getElementById('pw-strength');
  const val = e.target.value;
  if (!val) {
    el.textContent = '';
    el.className = 'pw-strength';
    return;
  }
  const res = evaluatePasswordStrength(val);
  el.textContent = res.label;
  el.className = `pw-strength ${res.cls}`;
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAuthAlert();
  const identifier = document.getElementById('login-identifier').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const remember = document.getElementById('login-remember').checked;

  const user = getUsers().find(
    (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier
  );
  if (!user) {
    showAuthAlert('No account found with that email or username.');
    return;
  }

  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    showAuthAlert('Incorrect password. Please try again.');
    return;
  }

  setActiveSession(user, remember);
  showToast(`Welcome back, ${user.username}!`);
  e.target.reset();
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAuthAlert();
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const role = document.getElementById('reg-role').value;
  const password = document.getElementById('reg-password').value;
  const confirm = document.getElementById('reg-confirm').value;

  if (password !== confirm) {
    showAuthAlert('Passwords do not match.');
    return;
  }
  if (password.length < 8) {
    showAuthAlert('Password must be at least 8 characters long.');
    return;
  }

  const users = getUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    showAuthAlert('An account with that email already exists.');
    return;
  }
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    showAuthAlert('That username is already taken.');
    return;
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser = {
    id: 'user-' + Date.now(),
    username,
    email,
    role,
    salt,
    passwordHash,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  saveUsers(users);
  setActiveSession(newUser, true);
  showToast(`Account created! Welcome, ${username}.`);
  e.target.reset();
});

document.getElementById('forgot-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAuthAlert();
  const email = document.getElementById('forgot-email').value.trim().toLowerCase();
  const users = getUsers();
  const user = users.find((u) => u.email.toLowerCase() === email);

  if (!pendingReset) {
    if (!user) {
      showAuthAlert('No account found with that email address.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingReset = { email, code };
    document.getElementById('forgot-reset-fields').hidden = false;
    document.getElementById('forgot-submit-btn').textContent = 'Reset Password';
    showAuthAlert(`Verification code sent (demo code: ${code}).`, 'success');
    return;
  }

  const enteredCode = document.getElementById('forgot-code').value.trim();
  const newPassword = document.getElementById('forgot-new-password').value;

  if (enteredCode !== pendingReset.code || email !== pendingReset.email) {
    showAuthAlert('Invalid verification code.');
    return;
  }
  if (newPassword.length < 8) {
    showAuthAlert('New password must be at least 8 characters long.');
    return;
  }
  if (!user) return;

  const salt = generateSalt();
  user.salt = salt;
  user.passwordHash = await hashPassword(newPassword, salt);
  saveUsers(users);
  pendingReset = null;
  e.target.reset();
  switchAuthMode('login');
  showAuthAlert('Password updated! You can now sign in.', 'success');
});

document.getElementById('btn-logout').addEventListener('click', () => {
  clearSession();
  switchAuthMode('login');
  showToast('You have been logged out.');
});

(async function initAuth() {
  await ensureDemoUser();
  applySessionUI(getActiveSession());
})();

// =========================
// Notifications System
// =========================
const NOTIF_KEY = 'progressa_notifications_v1';

let notifications = loadJSON(NOTIF_KEY, [
  {
    id: 'n-1',
    type: 'initiative',
    text: 'New initiative "Riverside Park Cleanup & Native Planting" is now active.',
    time: 'Today',
    read: false
  },
  {
    id: 'n-2',
    type: 'task',
    text: 'Task reminder: Check assigned deliverables for Neighborhood Digital Literacy Workshop.',
    time: 'Yesterday',
    read: false
  },
  {
    id: 'n-3',
    type: 'update',
    text: 'Mobile Fresh Produce Market reached 100% completion!',
    time: '2 days ago',
    read: true
  }
]);

function saveNotifications() {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications.slice(0, 25)));
}

function pushNotification(type, text) {
  notifications.unshift({
    id: 'n-' + Date.now() + Math.floor(Math.random() * 100),
    type,
    text,
    time: 'Just now',
    read: false
  });
  saveNotifications();
  renderNotifications();
}

function syncDeadlineNotifications() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  initiatives.forEach((item) => {
    if (item.status === 'completed' || !item.due) return;
    const due = new Date(item.due + 'T00:00:00');
    const diffDays = Math.ceil((due - today) / 86400000);
    if (diffDays <= 14 && diffDays >= 0) {
      const marker = `Approaching deadline: "${item.title}"`;
      if (!notifications.some((n) => n.text.startsWith(marker))) {
        notifications.unshift({
          id: 'n-dl-' + item.id,
          type: 'deadline',
          text: `${marker} is due in ${diffDays === 0 ? 'today' : diffDays + ' day' + (diffDays === 1 ? '' : 's')}.`,
          time: 'Deadline Alert',
          read: false
        });
      }
    }
  });
  saveNotifications();
}

function renderNotifications() {
  const listEl = document.getElementById('notif-list');
  const badgeEl = document.getElementById('notif-badge');
  if (!listEl || !badgeEl) return;

  const unreadCount = notifications.filter((n) => !n.read).length;
  badgeEl.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
  badgeEl.hidden = unreadCount === 0;

  if (!notifications.length) {
    listEl.innerHTML = `<div class="empty-state" style="padding:20px;">No notifications yet.</div>`;
    return;
  }

  listEl.innerHTML = notifications.map((n) => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${n.id}">
      <div class="notif-dot ${n.type}"></div>
      <div class="notif-content">
        <div>${escapeHtml(n.text)}</div>
        <div class="notif-time">${escapeHtml(n.time)}</div>
      </div>
    </div>
  `).join('');
}

document.getElementById('btn-notifications')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const panel = document.getElementById('notif-panel');
  panel.hidden = !panel.hidden;
});

document.getElementById('btn-mark-all-read')?.addEventListener('click', () => {
  notifications.forEach((n) => { n.read = true; });
  saveNotifications();
  renderNotifications();
});

document.getElementById('notif-list')?.addEventListener('click', (e) => {
  const itemEl = e.target.closest('[data-notif-id]');
  if (!itemEl) return;
  const n = notifications.find((x) => x.id === itemEl.dataset.notifId);
  if (n && !n.read) {
    n.read = true;
    saveNotifications();
    renderNotifications();
  }
});

document.addEventListener('click', (e) => {
  const panel = document.getElementById('notif-panel');
  const wrapper = e.target.closest('.notif-wrapper');
  if (panel && !panel.hidden && !wrapper) {
    panel.hidden = true;
  }
});

syncDeadlineNotifications();
renderNotifications();

// =========================
// Announcements Module
// =========================
const ANN_KEY = 'progressa_announcements_v1';

let announcements = loadJSON(ANN_KEY, [
  {
    id: 'ann-1',
    title: 'Welcome to Progressa Community Hub',
    tag: 'Community Info',
    body: 'All neighborhood initiatives, milestones, and team updates are now tracked in one centralized platform. Reach out to your Initiative Manager to join a project.',
    author: 'maya_patel',
    date: 'Dec 29, 2026'
  },
  {
    id: 'ann-2',
    title: 'Q1 Grant Applications Now Open',
    tag: 'Initiative Update',
    body: 'Initiative Managers may submit updated proposals and supporting documents inside each initiative detail view before January 20, 2027.',
    author: 'maya_patel',
    date: 'Dec 28, 2026'
  }
]);

function saveAnnouncements() {
  localStorage.setItem(ANN_KEY, JSON.stringify(announcements));
}

function renderAnnouncements() {
  const composer = document.getElementById('announcement-composer-panel');
  const listEl = document.getElementById('announcements-list');
  const countEl = document.getElementById('announcements-count');
  if (!listEl) return;

  const isAdmin = getCurrentRole() === 'admin';
  if (composer) composer.style.display = isAdmin ? '' : 'none';
  if (countEl) countEl.textContent = `${announcements.length} announcement${announcements.length === 1 ? '' : 's'}`;

  if (!announcements.length) {
    listEl.innerHTML = `<div class="empty-state">No announcements published yet.</div>`;
    return;
  }

  listEl.innerHTML = announcements.map((a) => `
    <div class="initiative-row" style="cursor:default;">
      <div class="initiative-row-top">
        <span class="initiative-row-title">${escapeHtml(a.title)}</span>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge ${a.tag === 'Important Alert' ? 'badge-cancelled' : a.tag === 'Initiative Update' ? 'badge-in-progress' : 'badge-completed'}">${escapeHtml(a.tag)}</span>
          ${isAdmin ? `<button type="button" class="icon-btn" data-delete-ann="${a.id}" title="Delete announcement" aria-label="Delete announcement">×</button>` : ''}
        </div>
      </div>
      <p style="font-size:0.875rem; color:var(--text-muted); margin:6px 0 8px;">${escapeHtml(a.body)}</p>
      <div style="font-size:0.75rem; color:var(--text-muted);">Published by <strong>${escapeHtml(a.author)}</strong> · ${escapeHtml(a.date)}</div>
    </div>
  `).join('');
}

document.getElementById('announcement-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (getCurrentRole() !== 'admin') {
    showToast('Only Admins can publish announcements.');
    return;
  }
  const title = document.getElementById('ann-title').value.trim();
  const tag = document.getElementById('ann-tag').value;
  const body = document.getElementById('ann-body').value.trim();
  if (!title || !body) return;

  const author = getActiveSession()?.username || 'Admin';
  announcements.unshift({
    id: 'ann-' + Date.now(),
    title,
    tag,
    body,
    author,
    date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  });
  saveAnnouncements();
  logActivity(`${author} published announcement "${title}"`);
  if (typeof pushNotification === 'function') {
    pushNotification('update', `Announcement: ${title}`);
  }
  renderAnnouncements();
  renderTimeline();
  e.target.reset();
  showToast('Announcement published');
});

document.addEventListener('click', (e) => {
  const annId = e.target.dataset?.deleteAnn;
  if (!annId || getCurrentRole() !== 'admin') return;
  announcements = announcements.filter((a) => a.id !== annId);
  saveAnnouncements();
  renderAnnouncements();
  showToast('Announcement deleted');
});

renderAnnouncements();

// =========================
// Analytics Dashboard
// =========================
function renderAnalytics() {
  const statsEl = document.getElementById('analytics-stats');
  const catEl = document.getElementById('analytics-categories');
  const statusEl = document.getElementById('analytics-statuses');
  const commEl = document.getElementById('analytics-community');
  if (!statsEl || !catEl || !statusEl || !commEl) return;

  const total = initiatives.length;
  const completed = initiatives.filter((i) => i.status === 'completed').length;
  const completionRate = total ? Math.round((completed / total) * 100) : 0;
  const avgProgress = total
    ? Math.round(initiatives.reduce((sum, i) => sum + Number(i.progress || 0), 0) / total)
    : 0;

  let pendingTasks = 0;
  let completedTasks = 0;
  let completedMilestones = 0;
  let totalMilestones = 0;
  initiatives.forEach((i) => {
    (i.tasks || []).forEach((t) => (t.done ? completedTasks++ : pendingTasks++));
    (i.milestones || []).forEach((m) => {
      totalMilestones++;
      if (m.done) completedMilestones++;
    });
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = initiatives.filter((i) => {
    if (i.status === 'completed' || !i.due) return false;
    return new Date(i.due + 'T00:00:00') < today;
  }).length;

  statsEl.innerHTML = [
    { label: 'Total Initiatives', value: total, meta: `${completed} completed`, tone: 'indigo' },
    { label: 'Completion Rate', value: `${completionRate}%`, meta: `Avg. progress: ${avgProgress}%`, tone: 'emerald' },
    { label: 'Pending Tasks', value: pendingTasks, meta: `${completedTasks} tasks completed`, tone: 'teal' },
    { label: 'Overdue Projects', value: overdue, meta: overdue ? 'Requires follow-up' : 'All projects on schedule', tone: 'rose' }
  ].map((s) => `
    <div class="stat-card">
      <div class="stat-top">
        <div class="stat-label">${escapeHtml(s.label)}</div>
      </div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-meta">${escapeHtml(s.meta)}</div>
    </div>
  `).join('');

  const catCounts = {};
  const statusCounts = {};
  initiatives.forEach((i) => {
    catCounts[i.category] = (catCounts[i.category] || 0) + 1;
    const lbl = statusLabel(i.status);
    statusCounts[lbl] = (statusCounts[lbl] || 0) + 1;
  });

  const renderBars = (map, barClass) => {
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return `<div class="muted-text">No data available yet.</div>`;
    return entries.map(([label, count]) => {
      const pct = total ? Math.round((count / total) * 100) : 0;
      return `
        <div>
          <div style="display:flex; justify-content:space-between; font-size:0.84rem; margin-bottom:4px;">
            <span><strong>${escapeHtml(label)}</strong></span>
            <span class="muted-text">${count} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${barClass}" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  };

  catEl.innerHTML = renderBars(catCounts, '');
  statusEl.innerHTML = renderBars(statusCounts, 'completed');

  const totalVolunteers = initiatives.reduce((sum, i) => sum + Number(i.volunteers || 0), 0);
  commEl.innerHTML = [
    { label: 'Activity Events', value: activities.length, meta: 'Logged community actions' },
    { label: 'Milestones Completed', value: `${completedMilestones}/${totalMilestones}`, meta: 'Across all initiatives' },
    { label: 'Tasks Completed', value: completedTasks, meta: `${pendingTasks} still open` },
    { label: 'Total Volunteers', value: totalVolunteers, meta: 'Active participation' }
  ].map((s) => `
    <div class="stat-card">
      <div class="stat-label">${escapeHtml(s.label)}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-meta">${escapeHtml(s.meta)}</div>
    </div>
  `).join('');
}

renderAnalytics();

// =========================
// Admin Report Export (CSV, Excel, PDF)
// =========================
function updateExportVisibility() {
  const panel = document.getElementById('export-reports-panel');
  if (panel) panel.style.display = getCurrentRole() === 'admin' ? 'flex' : 'none';
}

function getExportRows() {
  const headers = ['Initiative Name', 'Category', 'Status', 'Priority', 'Assigned Manager', 'Location', 'Start Date', 'Deadline', 'Progress (%)', 'Volunteers'];
  const rows = initiatives.map((i) => [
    i.title || '',
    i.category || '',
    statusLabel(i.status),
    i.priority || 'medium',
    i.lead || '',
    i.location || '',
    i.startDate || '',
    i.due || '',
    i.progress ?? 0,
    i.volunteers ?? 0
  ]);
  return { headers, rows };
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

document.getElementById('btn-export-csv')?.addEventListener('click', () => {
  if (getCurrentRole() !== 'admin') {
    showToast('Only Admins can export reports.');
    return;
  }
  const { headers, rows } = getExportRows();
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  downloadBlob(csv, 'progressa-initiatives-report.csv', 'text/csv;charset=utf-8;');
  logActivity('Admin exported initiatives report as CSV');
  showToast('CSV report downloaded');
});

document.getElementById('btn-export-excel')?.addEventListener('click', () => {
  if (getCurrentRole() !== 'admin') {
    showToast('Only Admins can export reports.');
    return;
  }
  const { headers, rows } = getExportRows();
  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head><meta charset="UTF-8"></head>
    <body>
      <table border="1">
        <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </body></html>`;
  downloadBlob(html, 'progressa-initiatives-report.xls', 'application/vnd.ms-excel;charset=utf-8;');
  logActivity('Admin exported initiatives report as Excel');
  showToast('Excel report downloaded');
});

document.getElementById('btn-export-pdf')?.addEventListener('click', () => {
  if (getCurrentRole() !== 'admin') {
    showToast('Only Admins can export reports.');
    return;
  }
  const { headers, rows } = getExportRows();
  const win = window.open('', '_blank', 'width=960,height=700');
  if (!win) {
    showToast('Please allow pop-ups to export PDF.');
    return;
  }
  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Progressa Initiatives Report</title>
      <style>
        body { font-family: Inter, Arial, sans-serif; padding: 24px; color: #0f172a; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        p { font-size: 12px; color: #64748b; margin-top: 0; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; }
        th { background: #f1f5f9; }
      </style>
    </head>
    <body>
      <h1>Progressa — Community Initiatives Report</h1>
      <p>Generated on ${new Date().toLocaleString()} · Total initiatives: ${rows.length}</p>
      <table>
        <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
  logActivity('Admin exported initiatives report as PDF');
  showToast('PDF print view opened');
});

updateExportVisibility();
