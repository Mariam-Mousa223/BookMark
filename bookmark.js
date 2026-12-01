const STORAGE_KEY = 'bookmarks';

// تحميل البيانات بشكل آمن (ويدّي كل بوكمارك قديم id لو مفيهوش)
function loadBookmarks() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!Array.isArray(raw)) return [];
        return raw
            .filter(b => b && typeof b.title === 'string' && typeof b.url === 'string')
            .map((b, i) => ({
                id: b.id ?? Date.now() + i,
                title: b.title,
                url: b.url,
                tag: typeof b.tag === 'string' ? b.tag : ''
            }));
    } catch (e) {
        return [];
    }
}

function persist() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    } catch (e) {
        // لو التخزين مش متاح التطبيق يفضل شغال بدون حفظ
    }
}

let bookmarks = loadBookmarks();
let editId = null;

const bookmarkForm = document.getElementById('bookmarkForm');
const titleInput = document.getElementById('titleInput');
const urlInput = document.getElementById('urlInput');
const tagInput = document.getElementById('tagInput');
const saveBtnText = document.getElementById('saveBtnText');
const cancelBtn = document.getElementById('cancelBtn');
const searchInput = document.getElementById('searchInput');
const bookmarkList = document.getElementById('bookmarkList');
const countBadge = document.getElementById('countBadge');
const formTitle = document.getElementById('formTitle');

// منع إدخال HTML غير آمن
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// يرجّع اللينك لو http/https بس، غير كده null
function safeUrl(value) {
    try {
        const u = new URL(value);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
    } catch (e) {
        return null;
    }
}

function hostnameOf(value) {
    try {
        return new URL(value).hostname.replace(/^www\./, '');
    } catch (e) {
        return value;
    }
}

function renderBookmarks() {
    const filterText = searchInput.value.trim().toLowerCase();
    bookmarkList.innerHTML = '';

    const filtered = bookmarks.filter(b =>
        b.title.toLowerCase().includes(filterText) ||
        b.tag.toLowerCase().includes(filterText)
    );

    countBadge.textContent = filtered.length;

    if (filtered.length === 0) {
        bookmarkList.innerHTML = '<div class="empty-state">No bookmarks found.</div>';
        return;
    }

    filtered.forEach(b => {
        const href = safeUrl(b.url) || '#';
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-header">
                <h4>${escapeHtml(b.title)}</h4>
                <span class="tag">#${escapeHtml(b.tag || 'general')}</span>
                <p class="card-url">${escapeHtml(hostnameOf(b.url))}</p>
            </div>
            <div class="card-actions">
                <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="btn-visit">Visit 🔗</a>
                <button type="button" class="btn-edit" data-action="edit" data-id="${b.id}">Edit ✏</button>
                <button type="button" class="btn-delete" data-action="delete" data-id="${b.id}">Delete 🗑</button>
            </div>
        `;
        bookmarkList.appendChild(card);
    });
}

function saveBookmark() {
    const title = titleInput.value.trim();
    let url = urlInput.value.trim();
    const tag = tagInput.value.trim();

    if (!title || !url) {
        alert('Please fill in Title and URL!');
        return;
    }

    if (!/^https?:\/\//i.test(url)) {
        url = 'https://' + url;
    }

    const cleanUrl = safeUrl(url);
    if (!cleanUrl) {
        alert('Please enter a valid URL.');
        return;
    }

    if (editId !== null) {
        bookmarks = bookmarks.map(b =>
            b.id === editId ? { ...b, title, url: cleanUrl, tag } : b
        );
    } else {
        bookmarks.push({ id: Date.now(), title, url: cleanUrl, tag });
    }

    persist();
    resetInputs();
    renderBookmarks();
}

function startEdit(id) {
    const b = bookmarks.find(item => item.id === id);
    if (!b) return;

    editId = id;
    titleInput.value = b.title;
    urlInput.value = b.url;
    tagInput.value = b.tag;

    formTitle.textContent = 'Edit Bookmark';
    saveBtnText.textContent = 'Update';
    cancelBtn.classList.remove('hidden');
    titleInput.focus();
    bookmarkForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function deleteBookmark(id) {
    if (!confirm('Delete this bookmark?')) return;
    bookmarks = bookmarks.filter(b => b.id !== id);
    if (editId === id) resetInputs();
    persist();
    renderBookmarks();
}

function resetInputs() {
    titleInput.value = '';
    urlInput.value = '';
    tagInput.value = '';
    editId = null;
    formTitle.textContent = 'Add New Bookmark';
    saveBtnText.textContent = 'Save Bookmark';
    cancelBtn.classList.add('hidden');
}

// ===== Events =====
bookmarkForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveBookmark();
});

cancelBtn.addEventListener('click', resetInputs);
searchInput.addEventListener('input', renderBookmarks);

// أزرار Edit / Delete (بتشتغل حتى لو في بحث شغال)
bookmarkList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') startEdit(id);
    if (btn.dataset.action === 'delete') deleteBookmark(id);
});

document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        saveBookmark();
    } else if (e.key === 'Escape') {
        resetInputs();
    } else if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
    }
});

persist();
renderBookmarks();