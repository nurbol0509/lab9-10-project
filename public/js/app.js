const API = ''; // same origin

// ========== State ==========
let token = localStorage.getItem('token') || null;
let user = JSON.parse(localStorage.getItem('user') || 'null');

// ========== DOM ==========
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const pages = {
  home: $('#page-home'),
  resources: $('#page-resources'),
  profile: $('#page-profile'),
  admin: $('#page-admin')
};

// ========== Utils ==========
function showToast(msg, type = 'success') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || 'Ошибка запроса');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function setAuth(newToken, newUser) {
  token = newToken;
  user = newUser;
  if (token) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  updateUI();
}

function updateUI() {
  const isAuth = !!token && !!user;
  const isAdmin = isAuth && user.role === 'admin';

  // Header
  $('#auth-actions').classList.toggle('hidden', isAuth);
  $('#user-info').classList.toggle('hidden', !isAuth);
  $('#nav-profile').classList.toggle('hidden', !isAuth);
  $('#nav-admin').classList.toggle('hidden', !isAdmin);

  if (isAuth) {
    $('#user-badge').innerHTML = `${user.name} <span class="role">(${user.role})</span>`;
  }

  // If on admin page but not admin — go home
  if (!isAdmin && pages.admin.classList.contains('active')) {
    navigate('home');
  }
  if (!isAuth && pages.profile.classList.contains('active')) {
    navigate('home');
  }
}

// ========== Navigation ==========
function navigate(page) {
  Object.values(pages).forEach(p => p.classList.remove('active'));
  pages[page]?.classList.add('active');

  $$('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  if (page === 'resources') loadResources();
  if (page === 'profile') loadProfile();
  if (page === 'admin') loadAdminResources();
}

$$('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => navigate(btn.dataset.page));
});

// ========== Modal ==========
function openModal(tab = 'login') {
  $('#modal-auth').classList.remove('hidden');
  switchTab(tab);
}

function closeModal() {
  $('#modal-auth').classList.add('hidden');
}

function switchTab(tab) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $('#form-login').classList.toggle('hidden', tab !== 'login');
  $('#form-register').classList.toggle('hidden', tab !== 'register');
}

$('#btn-login').addEventListener('click', () => openModal('login'));
$('#btn-register').addEventListener('click', () => openModal('register'));
$('#hero-login').addEventListener('click', () => openModal('login'));
$('#hero-register').addEventListener('click', () => openModal('register'));
$('#modal-close').addEventListener('click', closeModal);
$('#modal-auth').addEventListener('click', (e) => {
  if (e.target === $('#modal-auth')) closeModal();
});

$$('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

// ========== Auth forms ==========
$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        email: fd.get('email'),
        password: fd.get('password')
      })
    });
    setAuth(data.token, data.user);
    closeModal();
    showToast(`Добро пожаловать, ${data.user.name}!`);
    e.target.reset();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

$('#form-register').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const data = await api('/api/register', {
      method: 'POST',
      body: JSON.stringify({
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password')
      })
    });
    showToast('Регистрация успешна! Теперь войдите.');
    switchTab('login');
    e.target.reset();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

$('#btn-logout').addEventListener('click', () => {
  setAuth(null, null);
  navigate('home');
  showToast('Вы вышли из аккаунта');
});

// ========== Resources ==========
async function loadResources() {
  const container = $('#resources-list');
  container.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const data = await api('/api/resources');
    if (!data.data || data.data.length === 0) {
      container.innerHTML = '<div class="empty-state">Пока нет ресурсов.<br>Admin может добавить их в админ-панели.</div>';
      return;
    }
    container.innerHTML = data.data.map(r => `
      <div class="resource-card">
        <h3>${escapeHtml(r.title)}</h3>
        <div class="price">${r.price ? r.price.toLocaleString('ru-RU') + ' ₸' : '—'}</div>
        <p class="desc">${escapeHtml(r.description || '')}</p>
        <div class="meta">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state">Ошибка: ${err.message}</div>`;
  }
}

// ========== Profile ==========
async function loadProfile() {
  const card = $('#profile-card');
  try {
    const data = await api('/api/profile');
    const u = data.user;
    card.innerHTML = `
      <div class="profile-row">
        <span class="profile-label">Имя</span>
        <span class="profile-value">${escapeHtml(u.name)}</span>
      </div>
      <div class="profile-row">
        <span class="profile-label">Email</span>
        <span class="profile-value">${escapeHtml(u.email)}</span>
      </div>
      <div class="profile-row">
        <span class="profile-label">Роль</span>
        <span class="profile-value"><span class="role-badge ${u.role}">${u.role}</span></span>
      </div>
      <div class="profile-row">
        <span class="profile-label">ID</span>
        <span class="profile-value" style="font-size:0.8rem;opacity:0.7">${u.id}</span>
      </div>
    `;
  } catch (err) {
    if (err.status === 401) {
      setAuth(null, null);
      navigate('home');
      showToast('Сессия истекла, войдите снова', 'error');
    } else {
      card.innerHTML = `<div class="empty-state">${err.message}</div>`;
    }
  }
}

// ========== Admin ==========
async function loadAdminResources() {
  const container = $('#admin-resources-list');
  container.innerHTML = '<div class="empty-state">Загрузка...</div>';
  try {
    const data = await api('/api/resources');
    if (!data.data || data.data.length === 0) {
      container.innerHTML = '<div class="empty-state">Ресурсов пока нет</div>';
      return;
    }
    container.innerHTML = data.data.map(r => `
      <div class="admin-item" data-id="${r.id}">
        <div class="admin-item-info">
          <h4>${escapeHtml(r.title)}</h4>
          <span>${r.price ? r.price.toLocaleString('ru-RU') + ' ₸' : 'без цены'} · ${escapeHtml(r.description || '—')}</span>
        </div>
        <div class="admin-item-actions">
          <button class="btn btn-danger btn-sm" onclick="deleteResource('${r.id}')">Удалить</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

$('#form-create-resource').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    await api('/api/resources', {
      method: 'POST',
      body: JSON.stringify({
        title: fd.get('title'),
        description: fd.get('description'),
        price: Number(fd.get('price')) || 0
      })
    });
    showToast('Ресурс создан');
    e.target.reset();
    loadAdminResources();
    // обновим и публичный список на всякий
  } catch (err) {
    showToast(err.message, 'error');
  }
});

async function deleteResource(id) {
  if (!confirm('Удалить этот ресурс?')) return;
  try {
    await api(`/api/resources/${id}`, { method: 'DELETE' });
    showToast('Ресурс удалён');
    loadAdminResources();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// make deleteResource global for onclick
window.deleteResource = deleteResource;

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ========== Init ==========
updateUI();
navigate('home');
