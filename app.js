const STORAGE_KEY = "my_notes_v1";

function loadNotes() {
  const raw = localStorage.getItem(STORAGE_KEY);
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveNotes(notes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function normalizeTags(text) {
  return text
    .split(",")
    .map(t => t.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function renderNotes(filterText = "") {
  const list = document.getElementById("notesList");
  list.innerHTML = "";

  const notes = loadNotes();

  const q = filterText.trim().toLowerCase();
  const filtered = q
    ? notes.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tags.join(", ").toLowerCase().includes(q)
      )
    : notes;

  if (filtered.length === 0) {
    const li = document.createElement("li");
    li.innerHTML = `<strong>No notes found.</strong><div class="noteMeta">Create one above 👆</div>`;
    list.appendChild(li);
    return;
  }

  filtered
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .forEach(note => {
      const li = document.createElement("li");

      const tagsHtml = note.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join(" ");

      li.innerHTML = `
        <strong>${escapeHtml(note.title || "Untitled")}</strong>
        <div class="noteMeta">
          <span>Updated: ${new Date(note.updatedAt).toLocaleString()}</span>
          <span>${tagsHtml}</span>
        </div>
        <div style="margin-top:10px; white-space:pre-wrap;">${escapeHtml(note.body)}</div>

        <div class="noteActions">
          <button data-action="edit" data-id="${note.id}">Edit</button>
          <button data-action="delete" data-id="${note.id}">Delete</button>
        </div>
      `;

      list.appendChild(li);
    });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function resetForm() {
  document.getElementById("titleInput").value = "";
  document.getElementById("tagsInput").value = "";
  document.getElementById("bodyInput").value = "";
  document.getElementById("saveBtn").dataset.editingId = "";
}

function upsertNote() {
  const title = document.getElementById("titleInput").value.trim();
  const body = document.getElementById("bodyInput").value.trim();
  const tags = normalizeTags(document.getElementById("tagsInput").value);

  if (!title && !body) return;

  const notes = loadNotes();
  const now = Date.now();

  const editingId = document.getElementById("saveBtn").dataset.editingId;

  if (editingId) {
    const idx = notes.findIndex(n => n.id === editingId);
    if (idx !== -1) {
      notes[idx] = { ...notes[idx], title, body, tags, updatedAt: now };
    }
  } else {
    notes.push({
      id: uid(),
      title,
      body,
      tags,
      createdAt: now,
      updatedAt: now
    });
  }

  saveNotes(notes);
  resetForm();
  renderNotes(document.getElementById("searchInput").value);
}

function startEdit(id) {
  const notes = loadNotes();
  const note = notes.find(n => n.id === id);
  if (!note) return;

  document.getElementById("titleInput").value = note.title;
  document.getElementById("tagsInput").value = note.tags.join(", ");
  document.getElementById("bodyInput").value = note.body;

  document.getElementById("saveBtn").dataset.editingId = note.id;
  document.getElementById("bodyInput").focus();
}

function deleteNote(id) {
  const notes = loadNotes().filter(n => n.id !== id);
  saveNotes(notes);
  renderNotes(document.getElementById("searchInput").value);
}

document.addEventListener("DOMContentLoaded", () => {
  renderNotes();

  document.getElementById("saveBtn").addEventListener("click", upsertNote);
  document.getElementById("resetBtn").addEventListener("click", resetForm);

  document.getElementById("searchInput").addEventListener("input", (e) => {
    renderNotes(e.target.value);
  });

  document.getElementById("notesList").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === "edit") startEdit(id);
    if (action === "delete") deleteNote(id);
  });
});