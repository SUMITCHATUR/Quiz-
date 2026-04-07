// ========== STATE ==========
let questions = [];
let currentQuestion = 0;
let answers = [];
let timerInterval = null;
let timeLeft = 18 * 60; // 18 minutes
let startTime = null;
let quizStarted = false;
let submitted = false;

const userData = { name: '', email: '', contact: '' };

// ========== DOM ELEMENTS ==========
const regScreen = document.getElementById('registration-screen');
const quizScreen = document.getElementById('quiz-screen');
const successScreen = document.getElementById('success-screen');
const regForm = document.getElementById('registration-form');
const regError = document.getElementById('reg-error');
const questionContainer = document.getElementById('question-container');
const navDots = document.getElementById('nav-dots');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const submitBtn = document.getElementById('submit-btn');
const progressText = document.getElementById('progress-text');
const progressBar = document.getElementById('progress-bar');
const timerDisplay = document.getElementById('timer-display');
const timerEl = document.getElementById('timer');
const confirmModal = document.getElementById('confirm-modal');
const modalStats = document.getElementById('modal-stats');
const modalCancel = document.getElementById('modal-cancel');
const modalConfirm = document.getElementById('modal-confirm');

// ========== ANTI-CHEAT ==========
// Check if already submitted via localStorage
function checkAlreadySubmitted() {
    const submittedEmail = localStorage.getItem('quiz_submitted_email');
    if (submittedEmail) {
        showScreen(successScreen);
        return true;
    }
    return false;
}

// Prevent refresh during quiz
function enableRefreshGuard() {
    window.addEventListener('beforeunload', beforeUnloadHandler);
}

function disableRefreshGuard() {
    window.removeEventListener('beforeunload', beforeUnloadHandler);
}

function beforeUnloadHandler(e) {
    if (quizStarted && !submitted) {
        e.preventDefault();
        e.returnValue = 'Your quiz is in progress. Leaving will submit your answers.';
        return e.returnValue;
    }
}

// Save state to sessionStorage for tab persistence
function saveState() {
    if (!quizStarted || submitted) return;
    const state = {
        answers,
        currentQuestion,
        timeLeft,
        userData,
        quizStarted: true,
        startTime
    };
    sessionStorage.setItem('quiz_state', JSON.stringify(state));
}

function loadState() {
    const raw = sessionStorage.getItem('quiz_state');
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function clearState() {
    sessionStorage.removeItem('quiz_state');
}

// ========== SCREEN MANAGEMENT ==========
function showScreen(screen) {
    [regScreen, quizScreen, successScreen].forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
}

// ========== REGISTRATION ==========
regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    regError.textContent = '';

    userData.name = document.getElementById('user-name').value.trim();
    userData.email = document.getElementById('user-email').value.trim();
    userData.contact = document.getElementById('user-contact').value.trim();

    if (!userData.name || !userData.email || !userData.contact) {
        regError.textContent = 'Please fill in all fields.';
        return;
    }

    // Check if already submitted
    const startBtn = document.getElementById('start-quiz-btn');
    startBtn.textContent = 'Checking...';
    startBtn.disabled = true;

    try {
        const res = await fetch('/api/check-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: userData.email })
        });
        const data = await res.json();

        if (data.exists) {
            localStorage.setItem('quiz_submitted_email', userData.email);
            showScreen(successScreen);
            return;
        }

        // Load questions and start quiz
        await loadQuestions();
        startQuiz();
    } catch (err) {
        regError.textContent = 'Network error. Please try again.';
        startBtn.textContent = 'Start Quiz';
        startBtn.disabled = false;
    }
});

// ========== LOAD QUESTIONS ==========
async function loadQuestions() {
    const res = await fetch('/api/questions');
    questions = await res.json();
    answers = new Array(questions.length).fill(-1);
}

// ========== START QUIZ ==========
function startQuiz() {
    quizStarted = true;
    startTime = Date.now();
    currentQuestion = 0;

    showScreen(quizScreen);
    renderNavDots();
    renderQuestion();
    startTimer();
    enableRefreshGuard();
    saveState();
}

// ========== RESUME QUIZ ==========
async function resumeQuiz(state) {
    await loadQuestions();

    answers = state.answers;
    currentQuestion = state.currentQuestion;
    timeLeft = state.timeLeft;
    userData.name = state.userData.name;
    userData.email = state.userData.email;
    userData.contact = state.userData.contact;
    startTime = state.startTime;
    quizStarted = true;

    showScreen(quizScreen);
    renderNavDots();
    renderQuestion();
    startTimer();
    enableRefreshGuard();
}

// ========== TIMER ==========
function startTimer() {
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        saveState();

        if (timeLeft <= 60) {
            timerEl.classList.add('warning');
        }

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            autoSubmit();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ========== RENDER QUESTION ==========
function renderQuestion() {
    const q = questions[currentQuestion];
    const letters = ['A', 'B', 'C', 'D'];

    const isCode = q.question.includes('print(') || q.question.includes('print("');
    const questionLines = q.question.split('\n');
    let questionHtml = '';

    if (isCode && questionLines.length > 1) {
        questionHtml = `<span>${questionLines[0]}</span><pre class="code-block">${questionLines.slice(1).join('\n')}</pre>`;
    } else {
        questionHtml = q.question;
    }

    questionContainer.innerHTML = `
        <div class="question-card">
            <div class="question-category-bar ${q.color}"></div>
            <div class="question-inner">
                <div class="question-number-badge ${q.color}">
                    Q${q.id} • ${q.category}
                </div>
                <div class="question-text">${questionHtml}</div>
                <div class="options-list">
                    ${q.options.map((opt, i) => `
                        <div class="option-item ${answers[currentQuestion] === i ? 'selected' : ''}" data-index="${i}" onclick="selectOption(${i})">
                            <div class="option-radio"></div>
                            <span class="option-label-letter">${letters[i]})</span>
                            <span class="option-label-text">${opt}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;

    // Update progress
    progressText.textContent = `Question ${currentQuestion + 1} of ${questions.length}`;
    progressBar.style.width = `${((currentQuestion + 1) / questions.length) * 100}%`;

    // Update nav buttons
    prevBtn.disabled = currentQuestion === 0;
    if (currentQuestion === questions.length - 1) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'inline-flex';
    } else {
        nextBtn.style.display = 'inline-flex';
        submitBtn.style.display = 'none';
    }

    // Update dots
    updateNavDots();
}

// ========== SELECT OPTION ==========
function selectOption(index) {
    answers[currentQuestion] = index;
    renderQuestion();
    saveState();
}

// ========== NAVIGATION ==========
function renderNavDots() {
    navDots.innerHTML = questions.map((_, i) =>
        `<div class="nav-dot" data-index="${i}" onclick="goToQuestion(${i})">${i + 1}</div>`
    ).join('');
}

function updateNavDots() {
    const dots = navDots.querySelectorAll('.nav-dot');
    dots.forEach((dot, i) => {
        dot.classList.remove('active', 'answered');
        if (i === currentQuestion) dot.classList.add('active');
        if (answers[i] !== -1) dot.classList.add('answered');
    });
}

function goToQuestion(index) {
    currentQuestion = index;
    renderQuestion();
}

prevBtn.addEventListener('click', () => {
    if (currentQuestion > 0) {
        currentQuestion--;
        renderQuestion();
    }
});

nextBtn.addEventListener('click', () => {
    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        renderQuestion();
    }
});

// ========== SUBMIT ==========
submitBtn.addEventListener('click', () => {
    showConfirmModal();
});

function showConfirmModal() {
    const answered = answers.filter(a => a !== -1).length;
    const unanswered = answers.length - answered;

    modalStats.innerHTML = `
        <div class="modal-stat">
            <span class="stat-num" style="color:var(--green)">${answered}</span>
            <span class="stat-label">Answered</span>
        </div>
        <div class="modal-stat">
            <span class="stat-num" style="color:var(--red)">${unanswered}</span>
            <span class="stat-label">Unanswered</span>
        </div>
    `;

    confirmModal.classList.add('visible');
}

modalCancel.addEventListener('click', () => {
    confirmModal.classList.remove('visible');
});

modalConfirm.addEventListener('click', () => {
    confirmModal.classList.remove('visible');
    submitQuiz();
});

async function autoSubmit() {
    await submitQuiz();
}

async function submitQuiz() {
    if (submitted) return;
    submitted = true;
    clearInterval(timerInterval);
    disableRefreshGuard();

    const timeSpent = Math.round((Date.now() - startTime) / 1000);

    try {
        const res = await fetch('/api/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: userData.name,
                email: userData.email,
                contact: userData.contact,
                answers,
                timeSpent
            })
        });

        const data = await res.json();

        if (data.success || res.status === 409) {
            localStorage.setItem('quiz_submitted_email', userData.email);
            clearState();
            showScreen(successScreen);
        }
    } catch (err) {
        // Even on error, show success & save locally
        localStorage.setItem('quiz_submitted_email', userData.email);
        clearState();
        showScreen(successScreen);
    }
}

// ========== CODE BLOCK STYLING ==========
const codeStyle = document.createElement('style');
codeStyle.textContent = `
    .code-block {
        background: #1e1e2e;
        color: #cdd6f4;
        padding: 16px 18px;
        border-radius: 8px;
        font-family: 'Consolas', 'Monaco', monospace;
        font-size: 0.88rem;
        line-height: 1.7;
        margin: 10px 0 4px;
        overflow-x: auto;
        white-space: pre;
    }
`;
document.head.appendChild(codeStyle);

// ========== INIT ==========
(async function init() {
    if (checkAlreadySubmitted()) return;

    // Try to resume existing session
    const savedState = loadState();
    if (savedState && savedState.quizStarted) {
        // Verify the saved state still has time left
        if (savedState.timeLeft > 0) {
            await resumeQuiz(savedState);
        } else {
            clearState();
        }
    }
})();
