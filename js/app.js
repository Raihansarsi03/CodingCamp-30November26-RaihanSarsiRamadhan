/* =============================================
   Life Dashboard — app.js
   Fitur:
   - Real-time Clock & Greeting
   - Focus Timer 25 menit + Progress Bar
   - To-Do List (Local Storage, Duplicate Check, Filter)
   - Quick Links (Local Storage + Favicon)
   - Dark Mode (Local Storage)
   - Custom Name (Local Storage)
   - Toast Notification
   ============================================= */

// ── Konstanta & State ─────────────────────────────────────────────────────────
const TIMER_DURATION = 25 * 60; // 25 menit dalam detik

const state = {
  timerSeconds: TIMER_DURATION,
  timerRunning: false,
  timerInterval: null,
  todos: [],
  links: [],
  currentFilter: 'all',
};

// ── Seleksi Elemen ────────────────────────────────────────────────────────────
const greetingEl      = document.getElementById('greeting');
const clockEl         = document.getElementById('clock');
const dateEl          = document.getElementById('date-display');
const themeToggleBtn  = document.getElementById('theme-toggle');
const changeNameBtn   = document.getElementById('change-name-btn');

const nameModal       = document.getElementById('name-modal');
const nameInput       = document.getElementById('name-input');
const nameSaveBtn     = document.getElementById('name-save-btn');

const timerDisplay    = document.getElementById('timer-display');
const timerStatus     = document.getElementById('timer-status');
const timerProgress   = document.getElementById('timer-progress');
const startBtn        = document.getElementById('start-btn');
const stopBtn         = document.getElementById('stop-btn');
const resetBtn        = document.getElementById('reset-btn');

const todoForm        = document.getElementById('todo-form');
const todoInput       = document.getElementById('todo-input');
const todoList        = document.getElementById('todo-list');
const todoEmpty       = document.getElementById('todo-empty');
const todoCount       = document.getElementById('todo-count');
const clearDoneBtn    = document.getElementById('clear-done-btn');
const filterBtns      = document.querySelectorAll('.filter-btn');

const linkForm        = document.getElementById('link-form');
const linkNameInput   = document.getElementById('link-name');
const linkUrlInput    = document.getElementById('link-url');
const linksContainer  = document.getElementById('links-container');
const linksEmpty      = document.getElementById('links-empty');

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastEl = document.getElementById('toast');
if (!toastEl) {
  toastEl = document.createElement('div');
  toastEl.id = 'toast';
  document.body.appendChild(toastEl);
}

function showToast(message, type = 'info') {
  toastEl.textContent = message;
  toastEl.className = type === 'error' ? 'show error' : 'show';
  clearTimeout(toastEl._timeout);
  toastEl._timeout = setTimeout(() => {
    toastEl.classList.remove('show', 'error');
  }, 2800);
}

// ── Jam & Sapaan Real-Time ────────────────────────────────────────────────────
const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const BULAN = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember'
];

function pad(n) { return String(n).padStart(2, '0'); }

function getGreetingWord(hour) {
  if (hour >= 5  && hour < 12) return 'Selamat Pagi';
  if (hour >= 12 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

function updateClock() {
  const now    = new Date();
  const hour   = now.getHours();
  const name   = localStorage.getItem('userName') || '';

  clockEl.textContent   = `${pad(hour)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  greetingEl.textContent = name
    ? `${getGreetingWord(hour)}, ${name}! 👋`
    : `${getGreetingWord(hour)}! 👋`;

  dateEl.textContent = `${HARI[now.getDay()]}, ${now.getDate()} ${BULAN[now.getMonth()]} ${now.getFullYear()}`;
}

setInterval(updateClock, 1000);
updateClock();

// ── Dark Mode ─────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggleBtn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
  localStorage.setItem('theme', theme);
}

function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  applyTheme(saved);
}

themeToggleBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

initTheme();

// ── Custom Name ───────────────────────────────────────────────────────────────
function openNameModal() {
  const existing = localStorage.getItem('userName') || '';
  nameInput.value = existing;
  nameModal.classList.remove('hidden');
  nameInput.focus();
}

function closeNameModal() {
  nameModal.classList.add('hidden');
}

function saveName() {
  const name = nameInput.value.trim();
  if (!name) {
    showToast('Nama tidak boleh kosong!', 'error');
    return;
  }
  localStorage.setItem('userName', name);
  closeNameModal();
  updateClock();
  showToast(`Halo, ${name}! 🎉`);
}

changeNameBtn.addEventListener('click', openNameModal);
nameSaveBtn.addEventListener('click', saveName);
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveName(); });
nameModal.addEventListener('click', (e) => { if (e.target === nameModal) closeNameModal(); });

// Tampilkan modal pada kunjungan pertama
if (!localStorage.getItem('userName')) {
  setTimeout(openNameModal, 400);
}

// ── Focus Timer ───────────────────────────────────────────────────────────────
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${pad(m)}:${pad(s)}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(state.timerSeconds);
  const pct = (state.timerSeconds / TIMER_DURATION) * 100;
  timerProgress.style.width = `${pct}%`;

  // Warna progress berubah saat hampir habis
  if (pct <= 20) {
    timerProgress.style.background = '#ef4444';
  } else if (pct <= 50) {
    timerProgress.style.background = '#f59e0b';
  } else {
    timerProgress.style.background = '';
  }
}

function tickTimer() {
  if (state.timerSeconds <= 0) {
    clearInterval(state.timerInterval);
    state.timerRunning = false;
    timerStatus.textContent = '🎉 Sesi selesai! Istirahat sejenak.';
    showToast('⏰ Pomodoro selesai! Saatnya istirahat.');
    updateTimerUI();
    return;
  }
  state.timerSeconds--;
  updateTimerUI();
  timerStatus.textContent = '🔥 Fokus sedang berjalan…';
}

startBtn.addEventListener('click', () => {
  if (state.timerRunning) return;
  if (state.timerSeconds <= 0) return;
  state.timerRunning = true;
  state.timerInterval = setInterval(tickTimer, 1000);
  timerStatus.textContent = '🔥 Fokus sedang berjalan…';
  showToast('Timer dimulai. Fokus!');
});

stopBtn.addEventListener('click', () => {
  if (!state.timerRunning) return;
  clearInterval(state.timerInterval);
  state.timerRunning = false;
  timerStatus.textContent = '⏸ Dijeda. Tekan Start untuk lanjut.';
});

resetBtn.addEventListener('click', () => {
  clearInterval(state.timerInterval);
  state.timerRunning = false;
  state.timerSeconds = TIMER_DURATION;
  timerStatus.textContent = 'Siap fokus?';
  updateTimerUI();
});

updateTimerUI();

// ── To-Do List ────────────────────────────────────────────────────────────────
function loadTodos() {
  try {
    state.todos = JSON.parse(localStorage.getItem('todos')) || [];
  } catch {
    state.todos = [];
  }
}

function saveTodos() {
  localStorage.setItem('todos', JSON.stringify(state.todos));
}

function isDuplicateTask(text) {
  const normalized = text.toLowerCase().trim();
  return state.todos.some(t => t.text.toLowerCase().trim() === normalized);
}

function renderTodos() {
  todoList.innerHTML = '';

  const filtered = state.todos.filter(todo => {
    if (state.currentFilter === 'active') return !todo.done;
    if (state.currentFilter === 'done')   return todo.done;
    return true;
  });

  if (filtered.length === 0) {
    todoEmpty.classList.remove('hidden');
  } else {
    todoEmpty.classList.add('hidden');
  }

  filtered.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type    = 'checkbox';
    checkbox.className = 'todo-check';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;

    const delBtn = document.createElement('button');
    delBtn.className = 'todo-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Hapus';
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(delBtn);
    todoList.appendChild(li);
  });

  // Update counter (selalu hitung dari semua todos, bukan filtered)
  const remaining = state.todos.filter(t => !t.done).length;
  todoCount.textContent = `${remaining} tugas tersisa`;
}

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  if (isDuplicateTask(trimmed)) {
    showToast('⚠️ Tugas sudah ada dalam daftar!', 'error');
    return;
  }

  state.todos.unshift({ id: Date.now(), text: trimmed, done: false });
  saveTodos();
  renderTodos();
  showToast('✅ Tugas ditambahkan!');
}

function toggleTodo(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.done = !todo.done;
    saveTodos();
    renderTodos();
  }
}

function deleteTodo(id) {
  state.todos = state.todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addTodo(todoInput.value);
  todoInput.value = '';
  todoInput.focus();
});

clearDoneBtn.addEventListener('click', () => {
  const count = state.todos.filter(t => t.done).length;
  if (count === 0) { showToast('Tidak ada tugas selesai.', 'error'); return; }
  state.todos = state.todos.filter(t => !t.done);
  saveTodos();
  renderTodos();
  showToast(`${count} tugas selesai dihapus.`);
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentFilter = btn.dataset.filter;
    renderTodos();
  });
});

loadTodos();
renderTodos();

// ── Quick Links ───────────────────────────────────────────────────────────────
function loadLinks() {
  try {
    state.links = JSON.parse(localStorage.getItem('quickLinks')) || [];
  } catch {
    state.links = [];
  }
}

function saveLinks() {
  localStorage.setItem('quickLinks', JSON.stringify(state.links));
}

function getFaviconUrl(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${origin}&sz=32`;
  } catch {
    return null;
  }
}

function renderLinks() {
  linksContainer.innerHTML = '';

  if (state.links.length === 0) {
    linksEmpty.classList.remove('hidden');
    return;
  }

  linksEmpty.classList.add('hidden');

  state.links.forEach(link => {
    const a = document.createElement('a');
    a.className = 'link-item';
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const faviconUrl = getFaviconUrl(link.url);

    const img = document.createElement('img');
    img.className = 'link-favicon';
    img.src = faviconUrl || '';
    img.alt = '';
    img.onerror = () => { img.style.display = 'none'; };

    const nameSpan = document.createElement('span');
    nameSpan.className = 'link-name';
    nameSpan.textContent = link.name;

    const delBtn = document.createElement('button');
    delBtn.className = 'link-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Hapus';
    delBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteLink(link.id);
    });

    a.appendChild(img);
    a.appendChild(nameSpan);
    a.appendChild(delBtn);
    linksContainer.appendChild(a);
  });
}

function addLink(name, url) {
  // Tambahkan https:// jika tidak ada protokol
  let fullUrl = url.trim();
  if (!/^https?:\/\//i.test(fullUrl)) {
    fullUrl = 'https://' + fullUrl;
  }

  state.links.push({ id: Date.now(), name: name.trim(), url: fullUrl });
  saveLinks();
  renderLinks();
  showToast(`🔗 Link "${name}" ditambahkan!`);
}

function deleteLink(id) {
  state.links = state.links.filter(l => l.id !== id);
  saveLinks();
  renderLinks();
}

linkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addLink(linkNameInput.value, linkUrlInput.value);
  linkForm.reset();
  linkNameInput.focus();
});

loadLinks();
renderLinks();
