let adminPassword = '';
let allSubmissions = [];
let allQuestions = [];

// DOM
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const passwordInput = document.getElementById('admin-password');

const totalUsersEl = document.getElementById('total-users');
const avgScoreEl = document.getElementById('avg-score');
const highestScoreEl = document.getElementById('highest-score');
const avgTimeEl = document.getElementById('avg-time');

const submissionsBody = document.getElementById('submissions-body');
const noDataEl = document.getElementById('no-data');
const searchInput = document.getElementById('search-input');

const detailModal = document.getElementById('detail-modal');
const detailTitle = document.getElementById('detail-title');
const detailBody = document.getElementById('detail-body');
const closeDetailBtn = document.getElementById('close-detail');

const refreshBtn = document.getElementById('refresh-btn');
const exportBtn = document.getElementById('export-btn');
const clearBtn = document.getElementById('clear-btn');
const logoutBtn = document.getElementById('logout-btn');

// Screens
function showScreen(screen) {
    [loginScreen, dashboardScreen].forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
}

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    adminPassword = passwordInput.value;

    try {
        const success = await fetchSubmissions();
        if (success) {
            showScreen(dashboardScreen);
        }
    } catch (err) {
        loginError.textContent = 'Connection error.';
    }
});

// Fetch
async function fetchSubmissions() {
    const res = await fetch('/api/admin/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword })
    });

    if (res.status === 401) {
        loginError.textContent = 'Invalid password.';
        return false;
    }

    const data = await res.json();
    allSubmissions = data.submissions;
    allQuestions = data.questions;
    renderDashboard();
    return true;
}

// Render Dashboard
function renderDashboard() {
    // Stats
    const total = allSubmissions.length;
    totalUsersEl.textContent = total;

    if (total > 0) {
        const avgS = (allSubmissions.reduce((a, s) => a + s.score, 0) / total).toFixed(1);
        avgScoreEl.textContent = `${avgS}/18`;

        const highest = Math.max(...allSubmissions.map(s => s.score));
        highestScoreEl.textContent = `${highest}/18`;

        const avgT = Math.round(allSubmissions.reduce((a, s) => a + (s.timeSpent || 0), 0) / total);
        const avgMin = Math.floor(avgT / 60);
        const avgSec = avgT % 60;
        avgTimeEl.textContent = `${avgMin}m ${avgSec}s`;
    } else {
        avgScoreEl.textContent = '-';
        highestScoreEl.textContent = '-';
        avgTimeEl.textContent = '-';
    }

    renderTable(allSubmissions);
}

// Render Table
function renderTable(data) {
    if (data.length === 0) {
        noDataEl.style.display = 'block';
        submissionsBody.innerHTML = '';
        document.querySelector('.table-wrapper').style.display = 'none';
        return;
    }

    noDataEl.style.display = 'none';
    document.querySelector('.table-wrapper').style.display = 'block';

    submissionsBody.innerHTML = data.map((s, i) => {
        const scorePercent = (s.score / s.total) * 100;
        let scoreClass = 'score-low';
        if (scorePercent >= 70) scoreClass = 'score-high';
        else if (scorePercent >= 40) scoreClass = 'score-mid';

        const timeMins = Math.floor((s.timeSpent || 0) / 60);
        const timeSecs = (s.timeSpent || 0) % 60;

        const date = new Date(s.submittedAt);
        const dateStr = date.toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
        const timeStr = date.toLocaleTimeString('en-IN', {
            hour: '2-digit', minute: '2-digit'
        });

        return `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td>${escapeHtml(s.email)}</td>
                <td>${escapeHtml(s.contact)}</td>
                <td><span class="score-badge ${scoreClass}">${s.score}/${s.total}</span></td>
                <td><span class="correct-text">${s.correct}</span></td>
                <td><span class="wrong-text">${s.wrong}</span></td>
                <td>${s.unanswered}</td>
                <td>${timeMins}m ${timeSecs}s</td>
                <td>${dateStr} ${timeStr}</td>
                <td><button class="btn-view" onclick="showDetail(${s.id})">View</button></td>
            </tr>
        `;
    }).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Search
searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) {
        renderTable(allSubmissions);
        return;
    }
    const filtered = allSubmissions.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.email.toLowerCase().includes(query)
    );
    renderTable(filtered);
});

// Detail Modal
function showDetail(submissionId) {
    const sub = allSubmissions.find(s => s.id === submissionId);
    if (!sub) return;

    detailTitle.textContent = `${sub.name}'s Responses`;

    detailBody.innerHTML = sub.details.map((d, i) => {
        const q = allQuestions[i];
        let rowClass = 'unanswered-row';
        if (d.userAnswer !== 'Not Answered') {
            rowClass = d.isCorrect ? 'correct-row' : 'wrong-row';
        }

        return `
            <div class="detail-item ${rowClass}">
                <span class="detail-q-num">Q${d.qId}</span>
                <div class="detail-q-info">
                    <div class="detail-q-question">${escapeHtml(q ? q.question.split('\n')[0] : `Question ${d.qId}`)}</div>
                    <div class="detail-q-answer">
                        User: <strong>${escapeHtml(d.userAnswer)}</strong> &nbsp;|&nbsp;
                        Correct: <strong style="color:var(--green)">${escapeHtml(d.correctAnswer)}</strong>
                        ${d.isCorrect ? ' ✅' : d.userAnswer === 'Not Answered' ? ' ⬜' : ' ❌'}
                    </div>
                </div>
            </div>
        `;
    }).join('');

    detailModal.classList.add('visible');
}

closeDetailBtn.addEventListener('click', () => {
    detailModal.classList.remove('visible');
});

detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) detailModal.classList.remove('visible');
});

// Refresh
refreshBtn.addEventListener('click', () => {
    fetchSubmissions();
});

// Export CSV
exportBtn.addEventListener('click', () => {
    if (allSubmissions.length === 0) return;

    const headers = ['#', 'Name', 'Email', 'Contact', 'Score', 'Total', 'Correct', 'Wrong', 'Unanswered', 'Time (seconds)', 'Submitted At'];
    const rows = allSubmissions.map((s, i) => [
        i + 1,
        `"${s.name}"`,
        `"${s.email}"`,
        `"${s.contact}"`,
        s.score,
        s.total,
        s.correct,
        s.wrong,
        s.unanswered,
        s.timeSpent || 0,
        `"${s.submittedAt}"`
    ].join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz_results_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
});

// Clear All Data
clearBtn.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to delete ALL submissions? This cannot be undone.')) return;

    const res = await fetch('/api/admin/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword })
    });

    if (res.ok) {
        allSubmissions = [];
        renderDashboard();
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    adminPassword = '';
    allSubmissions = [];
    allQuestions = [];
    passwordInput.value = '';
    showScreen(loginScreen);
});
