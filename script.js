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

function createStarRating(promptId, currentRating) {
    let html = '<div class="star-rating" data-id="' + promptId + '">';
    for (let i = 1; i <= 5; i++) {
        const filled = i <= currentRating ? 'filled' : 'empty';
        html += '<span class="star ' + filled + '" data-value="' + i + '">&#9733;</span>';
    }
    html += '</div>';
    return html;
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
