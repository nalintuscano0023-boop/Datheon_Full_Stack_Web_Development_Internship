/**
 * TaskFlow — Dynamic Task Manager
 * Vanilla ES6+ application with CRUD operations, filtering, quick search,
 * drag-and-drop reordering, due-date indicators, theme toggle, and localStorage persistence.
 */

'use strict';

const STORAGE_KEY = 'taskflow_tasks_v1';
const THEME_KEY = 'taskflow_theme';
const VALID_CATEGORIES = ['Work', 'Personal', 'Study'];
const MAX_TITLE_LENGTH = 140;

/** @type {{ tasks: Array<object>, filter: 'all'|'active'|'completed', searchQuery: string, editingId: string|null, deletingId: string|null, draggedId: string|null, lastAddedId: string|null, lastCompletedId: string|null, lastFocusedElement: HTMLElement|null }} */
const state = {
  tasks: [],
  filter: 'all',
  searchQuery: '',
  editingId: null,
  deletingId: null,
  draggedId: null,
  lastAddedId: null,
  lastCompletedId: null,
  lastFocusedElement: null
};

let toastTimerId = null;

/* ==========================================================================
   DOM References
   ========================================================================== */

const dom = {
  themeToggle: document.getElementById('theme-toggle'),
  statTotal: document.getElementById('stat-total'),
  statActive: document.getElementById('stat-active'),
  statCompleted: document.getElementById('stat-completed'),

  taskForm: document.getElementById('task-form'),
  taskTitle: document.getElementById('task-title'),
  taskCategory: document.getElementById('task-category'),
  taskDueDate: document.getElementById('task-due-date'),
  formError: document.getElementById('form-error'),

  filterGroup: document.getElementById('filter-group'),
  filterCountAll: document.getElementById('filter-count-all'),
  filterCountActive: document.getElementById('filter-count-active'),
  filterCountCompleted: document.getElementById('filter-count-completed'),

  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),

  taskList: document.getElementById('task-list'),
  reorderHint: document.getElementById('reorder-hint'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDescription: document.getElementById('empty-description'),
  emptyResetBtn: document.getElementById('empty-reset-btn'),

  editModal: document.getElementById('edit-modal'),
  editForm: document.getElementById('edit-form'),
  editTitle: document.getElementById('edit-title'),
  editCategory: document.getElementById('edit-category'),
  editDueDate: document.getElementById('edit-due-date'),
  editClearDate: document.getElementById('edit-clear-date'),
  editError: document.getElementById('edit-error'),

  deleteModal: document.getElementById('delete-modal'),
  deleteTaskName: document.getElementById('delete-task-name'),
  confirmDeleteBtn: document.getElementById('confirm-delete-btn'),

  toast: document.getElementById('toast')
};

/* ==========================================================================
   Local Storage Persistence
   ========================================================================== */

/**
 * Generates a unique task ID.
 * @returns {string}
 */
function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Validates and normalizes a raw task object loaded from storage.
 * @param {unknown} raw
 * @returns {object|null}
 */
function sanitizeTask(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, MAX_TITLE_LENGTH) : '';
  if (!title) {
    return null;
  }

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId();
  const category = VALID_CATEGORIES.includes(raw.category) ? raw.category : 'Work';
  const dueDate = typeof raw.dueDate === 'string' && parseLocalDate(raw.dueDate) ? raw.dueDate : '';
  const completed = Boolean(raw.completed);
  const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
    ? raw.createdAt
    : Date.now();

  return { id, title, category, dueDate, completed, createdAt };
}

/**
 * Saves the current tasks array to browser localStorage.
 * Handles storage errors gracefully without interrupting the UI.
 * @param {Array<object>} [tasks]
 * @returns {boolean}
 */
function saveToLocalStorage(tasks = state.tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('Failed to save tasks to localStorage:', error);
    showToast('Could not save changes to browser storage.', true);
    return false;
  }
}

/**
 * Loads tasks from browser localStorage and sanitizes invalid or missing data.
 * Never populates fake or sample data.
 * @returns {Array<object>}
 */
function loadFromLocalStorage() {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      return [];
    }

    const parsed = JSON.parse(serialized);
    if (!Array.isArray(parsed)) {
      console.warn('Invalid task list format in localStorage; resetting to empty.');
      return [];
    }

    return parsed.map(sanitizeTask).filter(Boolean);
  } catch (error) {
    console.warn('Failed to parse tasks from localStorage; starting empty.', error);
    return [];
  }
}

/* ==========================================================================
   Date & Validation Helpers
   ========================================================================== */

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight, or returns null if invalid.
 * @param {string} dateStr
 * @returns {Date|null}
 */
function parseLocalDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Formats a due date and determines overdue / today / upcoming state.
 * @param {string} dateStr
 * @param {boolean} isCompleted
 * @returns {{ label: string, statusClass: string }|null}
 */
function getDueDateInfo(dateStr, isCompleted) {
  const dueDate = parseLocalDate(dateStr);
  if (!dueDate) {
    return null;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((dueDate.getTime() - today.getTime()) / 86400000);

  const formatOptions = dueDate.getFullYear() === today.getFullYear()
    ? { month: 'short', day: 'numeric' }
    : { month: 'short', day: 'numeric', year: 'numeric' };
  const formatted = dueDate.toLocaleDateString(undefined, formatOptions);

  if (isCompleted) {
    return { label: formatted, statusClass: '' };
  }

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    const label = overdueDays === 1
      ? `Overdue · Yesterday (${formatted})`
      : `Overdue · ${overdueDays}d (${formatted})`;
    return { label, statusClass: 'is-overdue' };
  }

  if (diffDays === 0) {
    return { label: `Due today · ${formatted}`, statusClass: 'is-today' };
  }

  if (diffDays === 1) {
    return { label: `Tomorrow · ${formatted}`, statusClass: 'is-upcoming' };
  }

  if (diffDays <= 7) {
    return { label: `In ${diffDays} days · ${formatted}`, statusClass: 'is-upcoming' };
  }

  return { label: `Due ${formatted}`, statusClass: '' };
}

/**
 * Validates task input fields and returns trimmed data or an error message.
 * @param {string} rawTitle
 * @param {string} rawCategory
 * @param {string} rawDueDate
 * @returns {{ valid: boolean, error?: string, title?: string, category?: string, dueDate?: string }}
 */
function validateTaskInput(rawTitle, rawCategory, rawDueDate) {
  const title = rawTitle.trim();
  if (!title) {
    return { valid: false, error: 'Please enter a task title.' };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { valid: false, error: `Task title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  }

  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : 'Work';
  const dueDate = rawDueDate ? rawDueDate.trim() : '';

  if (dueDate && !parseLocalDate(dueDate)) {
    return { valid: false, error: 'Please select a valid due date.' };
  }

  return { valid: true, title, category, dueDate };
}

/* ==========================================================================
   Theme Management
   ========================================================================== */

/**
 * Applies and optionally persists the active color theme.
 * @param {'light'|'dark'} theme
 * @param {boolean} persist
 */
function applyTheme(theme, persist = false) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);

  const isDark = normalized === 'dark';
  dom.themeToggle.setAttribute('aria-pressed', String(isDark));
  dom.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');

  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, normalized);
    } catch (error) {
      console.warn('Unable to persist theme preference:', error);
    }
  }
}

function handleThemeToggle() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
}

/* ==========================================================================
   UI Feedback Helpers
   ========================================================================== */

/**
 * Displays a brief status toast message.
 * @param {string} message
 * @param {boolean} [isError=false]
 */
function showToast(message, isError = false) {
  if (toastTimerId) {
    clearTimeout(toastTimerId);
  }

  dom.toast.textContent = message;
  dom.toast.classList.toggle('is-error', isError);
  dom.toast.hidden = false;

  toastTimerId = window.setTimeout(() => {
    dom.toast.hidden = true;
  }, 2600);
}

/**
 * Shows or clears an inline validation message for a form.
 * @param {HTMLElement} errorEl
 * @param {HTMLElement} inputEl
 * @param {string} message
 */
function setFieldError(errorEl, inputEl, message) {
  if (message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    inputEl.classList.add('is-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
  } else {
    errorEl.textContent = '';
    errorEl.hidden = true;
    inputEl.classList.remove('is-invalid');
    inputEl.removeAttribute('aria-invalid');
  }
}

/* ==========================================================================
   SVG Icon Builders (Consistent Inline Icons)
   ========================================================================== */

function createSvgIcon(paths, width = 16, height = 16, extraClass = '') {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  if (extraClass) {
    svg.setAttribute('class', extraClass);
  }

  paths.forEach((def) => {
    const el = document.createElementNS(svgNS, def.tag);
    Object.entries(def.attrs).forEach(([key, val]) => {
      el.setAttribute(key, String(val));
    });
    svg.appendChild(el);
  });

  return svg;
}

function createDragHandleIcon() {
  return createSvgIcon([
    { tag: 'circle', attrs: { cx: 9, cy: 6, r: 1 } },
    { tag: 'circle', attrs: { cx: 9, cy: 12, r: 1 } },
    { tag: 'circle', attrs: { cx: 9, cy: 18, r: 1 } },
    { tag: 'circle', attrs: { cx: 15, cy: 6, r: 1 } },
    { tag: 'circle', attrs: { cx: 15, cy: 12, r: 1 } },
    { tag: 'circle', attrs: { cx: 15, cy: 18, r: 1 } }
  ], 15, 15);
}

function createCheckIcon() {
  return createSvgIcon([
    { tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }
  ], 12, 12, 'task-check-svg');
}

function createCalendarIcon() {
  return createSvgIcon([
    { tag: 'rect', attrs: { x: 3, y: 4, width: 18, height: 18, rx: 2, ry: 2 } },
    { tag: 'line', attrs: { x1: 16, y1: 2, x2: 16, y2: 6 } },
    { tag: 'line', attrs: { x1: 8, y1: 2, x2: 8, y2: 6 } },
    { tag: 'line', attrs: { x1: 3, y1: 10, x2: 21, y2: 10 } }
  ], 12, 12);
}

function createEditIcon() {
  return createSvgIcon([
    { tag: 'path', attrs: { d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' } },
    { tag: 'path', attrs: { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' } }
  ], 15, 15);
}

function createDeleteIcon() {
  return createSvgIcon([
    { tag: 'polyline', attrs: { points: '3 6 5 6 21 6' } },
    { tag: 'path', attrs: { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' } }
  ], 15, 15);
}

/* ==========================================================================
   Filtering & Rendering
   ========================================================================== */

/**
 * Returns tasks matching the active filter and search query.
 * @returns {Array<object>}
 */
function getVisibleTasks() {
  const query = state.searchQuery.trim().toLowerCase();

  return state.tasks.filter((task) => {
    if (state.filter === 'active' && task.completed) {
      return false;
    }
    if (state.filter === 'completed' && !task.completed) {
      return false;
    }
    if (query && !task.title.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });
}

/**
 * Updates header and filter tab task counts.
 */
function updateCounts() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.completed).length;
  const active = total - completed;

  dom.statTotal.textContent = String(total);
  dom.statActive.textContent = String(active);
  dom.statCompleted.textContent = String(completed);

  dom.filterCountAll.textContent = String(total);
  dom.filterCountActive.textContent = String(active);
  dom.filterCountCompleted.textContent = String(completed);
}

/**
 * Updates filter tab active states.
 */
function updateFilterButtons() {
  const buttons = dom.filterGroup.querySelectorAll('.filter-btn');
  buttons.forEach((btn) => {
    const isSelected = btn.dataset.filter === state.filter;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
  });
}

/**
 * Builds a single task list item element using safe DOM methods.
 * @param {object} task
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = 'task-card';
  li.dataset.id = task.id;
  li.setAttribute('draggable', 'true');

  if (task.completed) {
    li.classList.add('is-completed');
  }
  if (task.id === state.lastAddedId) {
    li.classList.add('is-entering');
  }
  if (task.id === state.lastCompletedId) {
    li.classList.add('is-just-completed');
  }

  // Drag handle (also supports Up/Down arrow keys for keyboard reordering)
  const dragHandle = document.createElement('button');
  dragHandle.type = 'button';
  dragHandle.className = 'drag-handle';
  dragHandle.setAttribute('aria-label', `Reorder task "${task.title}" (use Up or Down arrow keys or drag)`);
  dragHandle.title = 'Drag to reorder (or press Up/Down arrows)';
  dragHandle.appendChild(createDragHandleIcon());

  // Completion checkbox
  const checkWrap = document.createElement('div');
  checkWrap.className = 'task-check-wrap';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'active' : 'completed'}`);

  const checkVisual = document.createElement('span');
  checkVisual.className = 'task-check-visual';
  checkVisual.setAttribute('aria-hidden', 'true');
  checkVisual.appendChild(createCheckIcon());

  checkWrap.append(checkbox, checkVisual);

  // Task body (title + metadata)
  const body = document.createElement('div');
  body.className = 'task-body';

  const titleEl = document.createElement('p');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const categoryBadge = document.createElement('span');
  categoryBadge.className = `badge badge-category-${task.category.toLowerCase()}`;
  categoryBadge.textContent = task.category;
  meta.appendChild(categoryBadge);

  const dueInfo = getDueDateInfo(task.dueDate, task.completed);
  if (dueInfo) {
    const duePill = document.createElement('span');
    duePill.className = `due-pill ${dueInfo.statusClass}`.trim();
    duePill.appendChild(createCalendarIcon());
    const dueText = document.createElement('span');
    dueText.textContent = dueInfo.label;
    duePill.appendChild(dueText);
    meta.appendChild(duePill);
  }

  if (task.completed) {
    const statusTag = document.createElement('span');
    statusTag.className = 'status-tag';
    statusTag.textContent = 'Completed';
    meta.appendChild(statusTag);
  }

  body.append(titleEl, meta);

  // Action buttons (Edit & Delete)
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'action-btn edit-btn';
  editBtn.setAttribute('aria-label', `Edit "${task.title}"`);
  editBtn.title = 'Edit task';
  editBtn.appendChild(createEditIcon());

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'action-btn delete-btn';
  deleteBtn.setAttribute('aria-label', `Delete "${task.title}"`);
  deleteBtn.title = 'Delete task';
  deleteBtn.appendChild(createDeleteIcon());

  actions.append(editBtn, deleteBtn);

  li.append(dragHandle, checkWrap, body, actions);
  return li;
}

/**
 * Updates the empty state message and visibility.
 * @param {number} visibleCount
 */
function updateEmptyState(visibleCount) {
  if (visibleCount > 0) {
    dom.emptyState.hidden = true;
    return;
  }

  dom.emptyState.hidden = false;
  const hasTasks = state.tasks.length > 0;
  const hasSearch = state.searchQuery.trim().length > 0;

  if (!hasTasks) {
    dom.emptyTitle.textContent = 'No tasks yet';
    dom.emptyDescription.textContent = 'Add your first task above to start organizing your day.';
    dom.emptyResetBtn.hidden = true;
    return;
  }

  if (hasSearch) {
    dom.emptyTitle.textContent = 'No matching tasks';
    dom.emptyDescription.textContent = `No tasks match "${state.searchQuery.trim()}" in the current view.`;
    dom.emptyResetBtn.textContent = 'Clear filters';
    dom.emptyResetBtn.hidden = false;
    return;
  }

  if (state.filter === 'active') {
    dom.emptyTitle.textContent = 'All caught up';
    dom.emptyDescription.textContent = 'You have no active tasks remaining.';
  } else if (state.filter === 'completed') {
    dom.emptyTitle.textContent = 'No completed tasks';
    dom.emptyDescription.textContent = 'Complete a task to see it listed here.';
  }

  dom.emptyResetBtn.textContent = 'Show all tasks';
  dom.emptyResetBtn.hidden = false;
}

/**
 * Renders the task list, counts, filter buttons, and empty state.
 */
function render() {
  updateCounts();
  updateFilterButtons();

  const visibleTasks = getVisibleTasks();
  const fragment = document.createDocumentFragment();

  visibleTasks.forEach((task) => {
    fragment.appendChild(createTaskElement(task));
  });

  dom.taskList.replaceChildren(fragment);
  dom.reorderHint.hidden = visibleTasks.length < 2;
  updateEmptyState(visibleTasks.length);

  // Clear one-shot animation markers after DOM insertion
  state.lastAddedId = null;
  state.lastCompletedId = null;
}

/* ==========================================================================
   CRUD Handlers
   ========================================================================== */

/**
 * Creates a new task from the composer form.
 * @param {SubmitEvent} event
 */
function handleAddTask(event) {
  event.preventDefault();

  const result = validateTaskInput(
    dom.taskTitle.value,
    dom.taskCategory.value,
    dom.taskDueDate.value
  );

  if (!result.valid) {
    setFieldError(dom.formError, dom.taskTitle, result.error);
    dom.taskTitle.focus();
    return;
  }

  setFieldError(dom.formError, dom.taskTitle, '');

  const newTask = {
    id: generateId(),
    title: result.title,
    category: result.category,
    dueDate: result.dueDate,
    completed: false,
    createdAt: Date.now()
  };

  state.tasks.unshift(newTask);
  state.lastAddedId = newTask.id;

  // If user is on the Completed tab, switch to All so the new task is visible immediately
  if (state.filter === 'completed') {
    state.filter = 'all';
  }

  saveToLocalStorage();
  render();

  dom.taskTitle.value = '';
  dom.taskDueDate.value = '';
  dom.taskTitle.focus();
}

/**
 * Toggles completion status for a task by ID.
 * @param {string} taskId
 */
function toggleTaskComplete(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  task.completed = !task.completed;
  state.lastCompletedId = task.completed ? task.id : null;

  saveToLocalStorage();
  render();
}

/**
 * Opens the edit modal populated with the selected task's data.
 * @param {string} taskId
 * @param {HTMLElement} triggerEl
 */
function openEditModal(taskId, triggerEl) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  state.editingId = task.id;
  state.lastFocusedElement = triggerEl;

  dom.editTitle.value = task.title;
  dom.editCategory.value = task.category;
  dom.editDueDate.value = task.dueDate || '';
  setFieldError(dom.editError, dom.editTitle, '');

  dom.editModal.hidden = false;
  dom.editTitle.focus();
  dom.editTitle.select();
}

/**
 * Handles saving edited task fields.
 * @param {SubmitEvent} event
 */
function handleSaveEdit(event) {
  event.preventDefault();

  const task = state.tasks.find((item) => item.id === state.editingId);
  if (!task) {
    closeModals();
    return;
  }

  const result = validateTaskInput(
    dom.editTitle.value,
    dom.editCategory.value,
    dom.editDueDate.value
  );

  if (!result.valid) {
    setFieldError(dom.editError, dom.editTitle, result.error);
    dom.editTitle.focus();
    return;
  }

  setFieldError(dom.editError, dom.editTitle, '');
  task.title = result.title;
  task.category = result.category;
  task.dueDate = result.dueDate;

  saveToLocalStorage();
  closeModals();
  render();
  showToast('Task updated');
}

/**
 * Opens the delete confirmation modal for a task.
 * @param {string} taskId
 * @param {HTMLElement} triggerEl
 */
function openDeleteModal(taskId, triggerEl) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  state.deletingId = task.id;
  state.lastFocusedElement = triggerEl;
  dom.deleteTaskName.textContent = `"${task.title}"`;

  dom.deleteModal.hidden = false;
  dom.confirmDeleteBtn.focus();
}

/**
 * Confirms and executes task deletion.
 */
function handleConfirmDelete() {
  if (!state.deletingId) {
    closeModals();
    return;
  }

  state.tasks = state.tasks.filter((item) => item.id !== state.deletingId);
  saveToLocalStorage();
  closeModals();
  render();
  showToast('Task deleted');
}

/**
 * Closes any open modal and restores keyboard focus.
 */
function closeModals() {
  dom.editModal.hidden = true;
  dom.deleteModal.hidden = true;
  state.editingId = null;
  state.deletingId = null;
  setFieldError(dom.editError, dom.editTitle, '');

  if (state.lastFocusedElement && document.contains(state.lastFocusedElement)) {
    state.lastFocusedElement.focus();
  }
  state.lastFocusedElement = null;
}

/* ==========================================================================
   Drag-and-Drop & Keyboard Reordering
   ========================================================================== */

/**
 * Clears visual drop indicator classes from all task cards.
 */
function clearDragIndicators() {
  const cards = dom.taskList.querySelectorAll('.task-card');
  cards.forEach((card) => {
    card.classList.remove('drag-over-top', 'drag-over-bottom', 'is-dragging');
  });
}

/**
 * Reorders a dragged task relative to a target task in the master task list.
 * @param {string} draggedId
 * @param {string} targetId
 * @param {boolean} insertAfter
 */
function reorderTasks(draggedId, targetId, insertAfter) {
  if (!draggedId || !targetId || draggedId === targetId) {
    return;
  }

  const fromIndex = state.tasks.findIndex((item) => item.id === draggedId);
  if (fromIndex === -1) {
    return;
  }

  const [movedTask] = state.tasks.splice(fromIndex, 1);
  let targetIndex = state.tasks.findIndex((item) => item.id === targetId);
  if (targetIndex === -1) {
    state.tasks.splice(fromIndex, 0, movedTask);
    return;
  }

  if (insertAfter) {
    targetIndex += 1;
  }

  state.tasks.splice(targetIndex, 0, movedTask);
  saveToLocalStorage();
  render();
}

/**
 * Moves a task up or down among currently visible tasks via keyboard arrows.
 * @param {string} taskId
 * @param {-1|1} direction
 */
function moveTaskByKeyboard(taskId, direction) {
  const visible = getVisibleTasks();
  const visibleIndex = visible.findIndex((item) => item.id === taskId);
  const swapIndex = visibleIndex + direction;

  if (visibleIndex === -1 || swapIndex < 0 || swapIndex >= visible.length) {
    return;
  }

  const targetId = visible[swapIndex].id;
  reorderTasks(taskId, targetId, direction > 0);

  const movedCard = dom.taskList.querySelector(`.task-card[data-id="${CSS.escape(taskId)}"] .drag-handle`);
  if (movedCard) {
    movedCard.focus();
  }
}

/* ==========================================================================
   Event Wiring (Single Delegated Setup)
   ========================================================================== */

function bindEvents() {
  // Theme toggle
  dom.themeToggle.addEventListener('click', handleThemeToggle);

  // Create task
  dom.taskForm.addEventListener('submit', handleAddTask);
  dom.taskTitle.addEventListener('input', () => {
    if (!dom.formError.hidden) {
      setFieldError(dom.formError, dom.taskTitle, '');
    }
  });

  // Filter tabs (delegated)
  dom.filterGroup.addEventListener('click', (event) => {
    const btn = event.target.closest('.filter-btn');
    if (!btn) {
      return;
    }
    const nextFilter = btn.dataset.filter;
    if (nextFilter && nextFilter !== state.filter) {
      state.filter = nextFilter;
      render();
    }
  });

  // Search input & clear button
  dom.searchInput.addEventListener('input', () => {
    state.searchQuery = dom.searchInput.value;
    dom.searchClear.hidden = state.searchQuery.length === 0;
    render();
  });

  dom.searchClear.addEventListener('click', () => {
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    dom.searchInput.focus();
    render();
  });

  // Reset filters from empty state
  dom.emptyResetBtn.addEventListener('click', () => {
    state.filter = 'all';
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    render();
  });

  // Task list interactions (delegated: checkbox, edit, delete)
  dom.taskList.addEventListener('change', (event) => {
    const checkbox = event.target.closest('.task-checkbox');
    if (!checkbox) {
      return;
    }
    const card = checkbox.closest('.task-card');
    if (card && card.dataset.id) {
      toggleTaskComplete(card.dataset.id);
    }
  });

  dom.taskList.addEventListener('click', (event) => {
    const editBtn = event.target.closest('.edit-btn');
    if (editBtn) {
      const card = editBtn.closest('.task-card');
      if (card && card.dataset.id) {
        openEditModal(card.dataset.id, editBtn);
      }
      return;
    }

    const deleteBtn = event.target.closest('.delete-btn');
    if (deleteBtn) {
      const card = deleteBtn.closest('.task-card');
      if (card && card.dataset.id) {
        openDeleteModal(card.dataset.id, deleteBtn);
      }
    }
  });

  // Keyboard reordering via drag handle
  dom.taskList.addEventListener('keydown', (event) => {
    const handle = event.target.closest('.drag-handle');
    if (!handle) {
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    const card = handle.closest('.task-card');
    if (card && card.dataset.id) {
      moveTaskByKeyboard(card.dataset.id, event.key === 'ArrowUp' ? -1 : 1);
    }
  });

  // Native HTML5 Drag-and-Drop (delegated)
  dom.taskList.addEventListener('dragstart', (event) => {
    // Prevent dragging when clicking interactive controls other than card/handle
    if (event.target.closest('button:not(.drag-handle), input')) {
      event.preventDefault();
      return;
    }

    const card = event.target.closest('.task-card');
    if (!card || !card.dataset.id) {
      return;
    }

    state.draggedId = card.dataset.id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.dataset.id);
    }

    window.requestAnimationFrame(() => {
      card.classList.add('is-dragging');
    });
  });

  dom.taskList.addEventListener('dragover', (event) => {
    if (!state.draggedId) {
      return;
    }

    const targetCard = event.target.closest('.task-card');
    if (!targetCard || targetCard.dataset.id === state.draggedId) {
      return;
    }

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    const rect = targetCard.getBoundingClientRect();
    const insertAfter = event.clientY > rect.top + rect.height / 2;

    dom.taskList.querySelectorAll('.drag-over-top, .drag-over-bottom').forEach((el) => {
      if (el !== targetCard) {
        el.classList.remove('drag-over-top', 'drag-over-bottom');
      }
    });

    targetCard.classList.toggle('drag-over-top', !insertAfter);
    targetCard.classList.toggle('drag-over-bottom', insertAfter);
  });

  dom.taskList.addEventListener('dragleave', (event) => {
    const targetCard = event.target.closest('.task-card');
    if (!targetCard) {
      return;
    }
    if (!targetCard.contains(event.relatedTarget)) {
      targetCard.classList.remove('drag-over-top', 'drag-over-bottom');
    }
  });

  dom.taskList.addEventListener('drop', (event) => {
    if (!state.draggedId) {
      return;
    }

    event.preventDefault();
    const targetCard = event.target.closest('.task-card');
    const draggedId = state.draggedId;
    state.draggedId = null;

    if (!targetCard || !targetCard.dataset.id || targetCard.dataset.id === draggedId) {
      clearDragIndicators();
      return;
    }

    const rect = targetCard.getBoundingClientRect();
    const insertAfter = event.clientY > rect.top + rect.height / 2;
    clearDragIndicators();
    reorderTasks(draggedId, targetCard.dataset.id, insertAfter);
  });

  dom.taskList.addEventListener('dragend', () => {
    state.draggedId = null;
    clearDragIndicators();
  });

  // Edit modal events
  dom.editForm.addEventListener('submit', handleSaveEdit);
  dom.editTitle.addEventListener('input', () => {
    if (!dom.editError.hidden) {
      setFieldError(dom.editError, dom.editTitle, '');
    }
  });
  dom.editClearDate.addEventListener('click', () => {
    dom.editDueDate.value = '';
    dom.editDueDate.focus();
  });

  // Delete confirmation modal events
  dom.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);

  // Modal close controls & backdrop click
  document.addEventListener('click', (event) => {
    const closeTrigger = event.target.closest('[data-close-modal]');
    if (closeTrigger) {
      closeModals();
      return;
    }

    if (event.target === dom.editModal || event.target === dom.deleteModal) {
      closeModals();
    }
  });

  // Escape key closes active modal
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (!dom.editModal.hidden || !dom.deleteModal.hidden)) {
      event.preventDefault();
      closeModals();
    }
  });
}

/* ==========================================================================
   Initialization
   ========================================================================== */

function init() {
  const initialTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(initialTheme, false);

  state.tasks = loadFromLocalStorage();
  bindEvents();
  render();
}

init();
