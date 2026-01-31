const STORAGE_KEY = 'promptLibrary';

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

function truncateContent(content, wordCount = 8) {
    const words = content.split(/\s+/);
    if (words.length <= wordCount) {
        return content;
    }
    return words.slice(0, wordCount).join(' ') + '...';
}

function createPromptCard(prompt) {
    const card = document.createElement('div');
    card.className = 'prompt-card';
    card.innerHTML = `
        <h3>${escapeHtml(prompt.title)}</h3>
        <p class="preview">${escapeHtml(truncateContent(prompt.content))}</p>
        <button class="btn-delete" data-id="${prompt.id}">Delete</button>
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
        content: content
    };
    prompts.push(newPrompt);
    savePrompts(prompts);
    renderPrompts();
}

function deletePrompt(id) {
    const prompts = getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    savePrompts(filtered);
    renderPrompts();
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
});

renderPrompts();
