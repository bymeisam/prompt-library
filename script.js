const STORAGE_KEY = 'promptLibrary';
const MAX_NOTES_PER_PROMPT = 10;

let lastDeletedNote = null;
let undoTimeout = null;

function getPrompts() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function savePrompts(prompts) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateNoteId() {
    return 'note-' + Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function truncateContent(content, wordCount = 8) {
    const words = content.split(/\s+/);
    if (words.length <= wordCount) {
        return content;
    }
    return words.slice(0, wordCount).join(' ') + '...';
}

function createStarRating(promptId, currentRating) {
    let html = '<div class="star-rating" data-id="' + promptId + '">';
    for (let i = 1; i <= 5; i++) {
        const filled = i <= currentRating ? 'filled' : 'empty';
        html += '<span class="star ' + filled + '" data-value="' + i + '">&#9733;</span>';
    }
    html += '</div>';
    return html;
}

function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function createNotesSection(prompt) {
    const notes = prompt.notes || [];
    const notesCount = notes.length;
    const canAddMore = notesCount < MAX_NOTES_PER_PROMPT;

    let notesListHtml = '';
    notes.forEach(note => {
        notesListHtml += `
            <li class="note-item" data-note-id="${note.noteId}">
                <p class="note-content">${escapeHtml(note.content)}</p>
                <div class="note-meta">
                    <span class="note-date">${formatDate(note.createdAt)}</span>
                    <div class="note-actions">
                        <button class="btn-note-action btn-edit-note" data-prompt-id="${prompt.id}" data-note-id="${note.noteId}" title="Edit">&#9998;</button>
                        <button class="btn-note-action btn-delete-note" data-prompt-id="${prompt.id}" data-note-id="${note.noteId}" title="Delete">&#10005;</button>
                    </div>
                </div>
            </li>
        `;
    });

    const limitMessage = !canAddMore ? '<p class="notes-limit">Maximum 10 notes reached</p>' : '';

    return `
        <div class="notes-section" data-prompt-id="${prompt.id}">
            <div class="notes-header">
                <h4>Notes (${notesCount}/${MAX_NOTES_PER_PROMPT})</h4>
                <button class="btn-add-note" data-prompt-id="${prompt.id}" ${!canAddMore ? 'disabled' : ''}>+ Add</button>
            </div>
            <ul class="notes-list">${notesListHtml}</ul>
            ${limitMessage}
            <div class="note-form" data-prompt-id="${prompt.id}">
                <textarea class="note-textarea" placeholder="Write your note..." data-prompt-id="${prompt.id}"></textarea>
                <div class="note-form-actions">
                    <button class="btn-save-note" data-prompt-id="${prompt.id}">Save</button>
                    <button class="btn-cancel-note" data-prompt-id="${prompt.id}">Cancel</button>
                </div>
            </div>
        </div>
    `;
}

function createPromptCard(prompt) {
    const card = document.createElement('div');
    card.className = 'prompt-card';
    const rating = prompt.rating || 0;
    card.innerHTML = `
        <h3>${escapeHtml(prompt.title)}</h3>
        <p class="preview">${escapeHtml(truncateContent(prompt.content))}</p>
        ${createStarRating(prompt.id, rating)}
        <button class="btn-delete" data-id="${prompt.id}">Delete</button>
        ${createNotesSection(prompt)}
    `;
    return card;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function renderPrompts() {
    const container = document.getElementById('prompts-container');
    const prompts = getPrompts();

    container.innerHTML = '';

    if (prompts.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No prompts saved yet. Create your first one above.</p></div>';
        return;
    }

    prompts.forEach(prompt => {
        container.appendChild(createPromptCard(prompt));
    });
}

function addPrompt(title, content) {
    const prompts = getPrompts();
    const newPrompt = {
        id: generateId(),
        title: title,
        content: content,
        rating: 0
    };
    prompts.push(newPrompt);
    savePrompts(prompts);
    renderPrompts();
}

function setRating(promptId, rating) {
    const prompts = getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt) {
        prompt.rating = prompt.rating === rating ? 0 : rating;
        savePrompts(prompts);
        renderPrompts();
    }
}

function deletePrompt(id) {
    const prompts = getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    savePrompts(filtered);
    renderPrompts();
}

// Note CRUD operations
function addNote(promptId, content) {
    const prompts = getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt) {
        if (!prompt.notes) {
            prompt.notes = [];
        }
        if (prompt.notes.length >= MAX_NOTES_PER_PROMPT) {
            return false;
        }
        const newNote = {
            noteId: generateNoteId(),
            content: content,
            createdAt: Date.now()
        };
        prompt.notes.push(newNote);
        savePrompts(prompts);
        renderPrompts();
        showSuccessMessage('Note saved!');
        return true;
    }
    return false;
}

function updateNote(promptId, noteId, content) {
    const prompts = getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt && prompt.notes) {
        const note = prompt.notes.find(n => n.noteId === noteId);
        if (note) {
            note.content = content;
            note.createdAt = Date.now();
            savePrompts(prompts);
            renderPrompts();
            showSuccessMessage('Note updated!');
            return true;
        }
    }
    return false;
}

function deleteNote(promptId, noteId) {
    const prompts = getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt && prompt.notes) {
        const noteIndex = prompt.notes.findIndex(n => n.noteId === noteId);
        if (noteIndex !== -1) {
            const deletedNote = prompt.notes.splice(noteIndex, 1)[0];
            lastDeletedNote = {
                promptId: promptId,
                note: deletedNote,
                index: noteIndex
            };
            savePrompts(prompts);
            renderPrompts();
            showUndoToast();
            return true;
        }
    }
    return false;
}

function undoDeleteNote() {
    if (!lastDeletedNote) return;

    const prompts = getPrompts();
    const prompt = prompts.find(p => p.id === lastDeletedNote.promptId);
    if (prompt) {
        if (!prompt.notes) {
            prompt.notes = [];
        }
        if (prompt.notes.length < MAX_NOTES_PER_PROMPT) {
            prompt.notes.splice(lastDeletedNote.index, 0, lastDeletedNote.note);
            savePrompts(prompts);
            renderPrompts();
            showSuccessMessage('Note restored!');
        }
    }
    lastDeletedNote = null;
    hideUndoToast();
}

// UI feedback functions
function showSuccessMessage(message) {
    let toast = document.querySelector('.success-message');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'success-message';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    setTimeout(() => {
        toast.classList.remove('visible');
    }, 2000);
}

function showUndoToast() {
    let toast = document.querySelector('.undo-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'undo-toast';
        toast.innerHTML = '<span>Note deleted</span><button class="btn-undo">Undo</button>';
        document.body.appendChild(toast);

        toast.querySelector('.btn-undo').addEventListener('click', function() {
            undoDeleteNote();
        });
    }
    toast.classList.add('visible');

    if (undoTimeout) {
        clearTimeout(undoTimeout);
    }
    undoTimeout = setTimeout(() => {
        hideUndoToast();
        lastDeletedNote = null;
    }, 5000);
}

function hideUndoToast() {
    const toast = document.querySelector('.undo-toast');
    if (toast) {
        toast.classList.remove('visible');
    }
    if (undoTimeout) {
        clearTimeout(undoTimeout);
        undoTimeout = null;
    }
}

function showConfirmDialog(message, onConfirm) {
    let overlay = document.querySelector('.dialog-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'dialog-overlay';
        overlay.innerHTML = `
            <div class="dialog-box">
                <h3>Confirm Delete</h3>
                <p class="dialog-message"></p>
                <div class="dialog-actions">
                    <button class="btn-dialog btn-dialog-cancel">Cancel</button>
                    <button class="btn-dialog btn-dialog-confirm">Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.querySelector('.btn-dialog-cancel').addEventListener('click', function() {
            hideConfirmDialog();
        });

        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                hideConfirmDialog();
            }
        });
    }

    overlay.querySelector('.dialog-message').textContent = message;

    const confirmBtn = overlay.querySelector('.btn-dialog-confirm');
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    newConfirmBtn.addEventListener('click', function() {
        onConfirm();
        hideConfirmDialog();
    });

    overlay.classList.add('visible');
}

function hideConfirmDialog() {
    const overlay = document.querySelector('.dialog-overlay');
    if (overlay) {
        overlay.classList.remove('visible');
    }
}

// Note form state management
let currentEditingNote = null;

function openNoteForm(promptId, noteId = null, existingContent = '') {
    const form = document.querySelector(`.note-form[data-prompt-id="${promptId}"]`);
    const textarea = form.querySelector('.note-textarea');

    form.classList.add('active');
    textarea.value = existingContent;
    textarea.focus();

    currentEditingNote = noteId ? { promptId, noteId } : null;
}

function closeNoteForm(promptId) {
    const form = document.querySelector(`.note-form[data-prompt-id="${promptId}"]`);
    if (form) {
        form.classList.remove('active');
        form.querySelector('.note-textarea').value = '';
    }
    currentEditingNote = null;
}

function saveNoteFromForm(promptId) {
    const form = document.querySelector(`.note-form[data-prompt-id="${promptId}"]`);
    const textarea = form.querySelector('.note-textarea');
    const content = textarea.value.trim();

    if (!content) {
        textarea.style.borderColor = '#ff6b6b';
        setTimeout(() => {
            textarea.style.borderColor = '';
        }, 2000);
        return;
    }

    if (currentEditingNote && currentEditingNote.noteId) {
        updateNote(promptId, currentEditingNote.noteId, content);
    } else {
        addNote(promptId, content);
    }

    closeNoteForm(promptId);
}

document.getElementById('prompt-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const titleInput = document.getElementById('prompt-title');
    const contentInput = document.getElementById('prompt-content');

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();

    if (title && content) {
        addPrompt(title, content);
        titleInput.value = '';
        contentInput.value = '';
    }
});

document.getElementById('prompts-container').addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-delete')) {
        const id = e.target.dataset.id;
        deletePrompt(id);
    }

    if (e.target.classList.contains('star')) {
        const starRating = e.target.closest('.star-rating');
        const promptId = starRating.dataset.id;
        const rating = parseInt(e.target.dataset.value);
        setRating(promptId, rating);
    }

    // Note: Add note button
    if (e.target.classList.contains('btn-add-note')) {
        const promptId = e.target.dataset.promptId;
        openNoteForm(promptId);
    }

    // Note: Edit note button
    if (e.target.classList.contains('btn-edit-note')) {
        const promptId = e.target.dataset.promptId;
        const noteId = e.target.dataset.noteId;
        const prompts = getPrompts();
        const prompt = prompts.find(p => p.id === promptId);
        if (prompt && prompt.notes) {
            const note = prompt.notes.find(n => n.noteId === noteId);
            if (note) {
                openNoteForm(promptId, noteId, note.content);
            }
        }
    }

    // Note: Delete note button
    if (e.target.classList.contains('btn-delete-note')) {
        const promptId = e.target.dataset.promptId;
        const noteId = e.target.dataset.noteId;
        showConfirmDialog('Are you sure you want to delete this note?', function() {
            deleteNote(promptId, noteId);
        });
    }

    // Note: Save button
    if (e.target.classList.contains('btn-save-note')) {
        const promptId = e.target.dataset.promptId;
        saveNoteFromForm(promptId);
    }

    // Note: Cancel button
    if (e.target.classList.contains('btn-cancel-note')) {
        const promptId = e.target.dataset.promptId;
        closeNoteForm(promptId);
    }
});

document.getElementById('prompts-container').addEventListener('mouseover', function(e) {
    if (e.target.classList.contains('star')) {
        const starRating = e.target.closest('.star-rating');
        const hoverValue = parseInt(e.target.dataset.value);
        const stars = starRating.querySelectorAll('.star');
        stars.forEach((star, index) => {
            if (index < hoverValue) {
                star.classList.add('filled');
                star.classList.remove('empty');
            } else {
                star.classList.add('empty');
                star.classList.remove('filled');
            }
        });
    }
});

document.getElementById('prompts-container').addEventListener('mouseout', function(e) {
    if (e.target.classList.contains('star')) {
        const starRating = e.target.closest('.star-rating');
        const promptId = starRating.dataset.id;
        const prompts = getPrompts();
        const prompt = prompts.find(p => p.id === promptId);
        const currentRating = prompt ? prompt.rating || 0 : 0;
        const stars = starRating.querySelectorAll('.star');
        stars.forEach((star, index) => {
            if (index < currentRating) {
                star.classList.add('filled');
                star.classList.remove('empty');
            } else {
                star.classList.add('empty');
                star.classList.remove('filled');
            }
        });
    }
});

renderPrompts();
