const express = require('express');
const fs = require('fs');
const path = require('path');

console.log("Starting server.js initialization..."); // Debug line to confirm Node starts

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'submissions.json');

// We will use an in-memory array as a fallback if disk is completely read-only on Render
let fallbackSubmissions = [];
let useFallbackParams = false;

try {
    // Ensure data directory exists
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify([]));
    }
} catch (err) {
    console.error("Filesystem is likely read-only or permission denied. Enabling in-memory fallback.", err.message);
    useFallbackParams = true;
}

// Internal helper to get parsed submissions to handle potential FS issues gracefully
function getSubmissions() {
    if (useFallbackParams) return fallbackSubmissions;
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch {
        return fallbackSubmissions;
    }
}

// Internal helper to save
function saveSubmissions(subs) {
    if (useFallbackParams) {
        fallbackSubmissions = subs;
        return;
    }
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(subs, null, 2));
    } catch (e) {
        console.error("Failed to write to file natively. Switch to fallback.", e.message);
        useFallbackParams = true;
        fallbackSubmissions = subs;
    }
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Quiz questions with correct answers (answers stored server-side only)
const QUESTIONS = [
    {
        id: 1, category: "Basic Arithmetic", color: "green",
        question: "What is 20% of 50?",
        options: ["5", "10", "15", "20"],
        correct: 1 // index B
    },
    {
        id: 2, category: "Basic Arithmetic", color: "green",
        question: "Cost Price = 100, Selling Price = 120 → Profit %?",
        options: ["10%", "15%", "20%", "25%"],
        correct: 2
    },
    {
        id: 3, category: "Basic Arithmetic", color: "green",
        question: "10% of 200 + 20% of 300 = ?",
        options: ["70", "80", "90", "100"],
        correct: 1
    },
    {
        id: 4, category: "Basic Arithmetic", color: "green",
        question: "What is the average of 3, 6, 9, 12?",
        options: ["6", "7.5", "8", "9"],
        correct: 1
    },
    {
        id: 5, category: "Basic Arithmetic", color: "green",
        question: "Ratio is 2:3 and total is 50. Find the numbers.",
        options: ["20, 30", "15, 35", "25, 25", "10, 40"],
        correct: 0
    },
    {
        id: 6, category: "Time & Work / Speed", color: "yellow",
        question: "A completes a work in 10 days. Work done in 1 day?",
        options: ["1/5", "1/10", "1/20", "10"],
        correct: 1
    },
    {
        id: 7, category: "Time & Work / Speed", color: "yellow",
        question: "A and B together complete work in 5 days. Work done in 1 day?",
        options: ["1/5", "1/10", "5", "10"],
        correct: 0
    },
    {
        id: 8, category: "Time & Work / Speed", color: "yellow",
        question: "Speed = 60 km/h, Time = 2 hours. Distance = ?",
        options: ["100 km", "110 km", "120 km", "130 km"],
        correct: 2
    },
    {
        id: 9, category: "Time & Work / Speed", color: "yellow",
        question: "A train of length 100 m crosses a pole in 10 seconds. Speed = ?",
        options: ["10 m/s", "20 m/s", "30 m/s", "40 m/s"],
        correct: 0
    },
    {
        id: 10, category: "Number System", color: "blue",
        question: "HCF of 36 and 48 is:",
        options: ["6", "12", "18", "24"],
        correct: 1
    },
    {
        id: 11, category: "Number System", color: "blue",
        question: "LCM of 4, 6, 8 is:",
        options: ["12", "16", "24", "48"],
        correct: 2
    },
    {
        id: 12, category: "Number System", color: "blue",
        question: "123 is:",
        options: ["Even", "Odd", "Prime", "Composite"],
        correct: 1
    },
    {
        id: 13, category: "Logical Reasoning", color: "purple",
        question: "If CAT = DBU, then DOG = ?",
        options: ["EPH", "DPH", "EOG", "FQI"],
        correct: 0
    },
    {
        id: 14, category: "Logical Reasoning", color: "purple",
        question: "A is the brother of B, and B is the sister of C. What is A to C?",
        options: ["Brother", "Sister", "Father", "Uncle"],
        correct: 0
    },
    {
        id: 15, category: "Logical Reasoning", color: "purple",
        question: "Find the next number: 2, 4, 8, 16, ?",
        options: ["18", "24", "32", "64"],
        correct: 2
    },
    {
        id: 16, category: "Coding MCQs", color: "green",
        question: "What is the output?\nnum = 7\nif num % 2 == 0:\n    print(\"Even\")\nelse:\n    print(\"Odd\")",
        options: ["Even", "Odd", "Error", "None"],
        correct: 1
    },
    {
        id: 17, category: "Coding MCQs", color: "yellow",
        question: "What is the output?\nn = 5\nprint(n*(n+1)//2)",
        options: ["10", "15", "20", "25"],
        correct: 1
    },
    {
        id: 18, category: "Coding MCQs", color: "red",
        question: "What is the output?\ns = \"abc\"\nprint(s[::-1])",
        options: ["abc", "cba", "bac", "Error"],
        correct: 1
    }
];

// GET questions (without correct answers - for user)
app.get('/api/questions', (req, res) => {
    const safeQuestions = QUESTIONS.map(q => ({
        id: q.id,
        category: q.category,
        color: q.color,
        question: q.question,
        options: q.options
    }));
    res.json(safeQuestions);
});

// Check if user already submitted
app.post('/api/check-user', (req, res) => {
    const { email } = req.body;
    const submissions = getSubmissions();
    const exists = submissions.find(s => s.email === email);
    res.json({ exists: !!exists });
});

// Submit quiz
app.post('/api/submit', (req, res) => {
    const { name, email, contact, answers, timeSpent } = req.body;

    // Validate
    if (!name || !email || !contact || !answers) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    // Check duplicate
    const submissions = getSubmissions();
    if (submissions.find(s => s.email === email)) {
        return res.status(409).json({ error: 'You have already submitted this quiz.' });
    }

    // Calculate score
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const details = [];

    QUESTIONS.forEach((q, index) => {
        const userAnswer = answers[index];
        if (userAnswer === undefined || userAnswer === null || userAnswer === -1) {
            unanswered++;
            details.push({ qId: q.id, userAnswer: 'Not Answered', correctAnswer: q.options[q.correct], isCorrect: false });
        } else if (userAnswer === q.correct) {
            correct++;
            details.push({ qId: q.id, userAnswer: q.options[userAnswer], correctAnswer: q.options[q.correct], isCorrect: true });
        } else {
            wrong++;
            details.push({ qId: q.id, userAnswer: q.options[userAnswer], correctAnswer: q.options[q.correct], isCorrect: false });
        }
    });

    const submission = {
        id: Date.now(),
        name,
        email,
        contact,
        score: correct,
        total: QUESTIONS.length,
        correct,
        wrong,
        unanswered,
        timeSpent, // in seconds
        submittedAt: new Date().toISOString(),
        details
    };

    submissions.push(submission);
    saveSubmissions(submissions);

    res.json({ success: true, message: 'Response Recorded' });
});

// Admin: Get all submissions (password protected)
app.post('/api/admin/submissions', (req, res) => {
    const { password } = req.body;
    if (password !== 'admin@quiz2026') {
        return res.status(401).json({ error: 'Invalid password' });
    }
    const submissions = getSubmissions();
    res.json({ submissions, questions: QUESTIONS });
});

// Admin: Clear all data
app.post('/api/admin/clear', (req, res) => {
    const { password } = req.body;
    if (password !== 'admin@quiz2026') {
        return res.status(401).json({ error: 'Invalid password' });
    }
    saveSubmissions([]);
    res.json({ success: true });
});

// Serve admin page
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Quiz app running successfully on port ${PORT}`);
});
