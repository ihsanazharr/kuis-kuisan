import { initializeApp } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue, get } from "https://www.gstatic.com/firebasejs/12.8.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyA07qHlQLUoCMVx6Mnfo6sXXT4R_DkV7Yk",
    authDomain: "ocean-quiz-game.firebaseapp.com",
    databaseURL: "https://ocean-quiz-game-default-rtdb.firebaseio.com",
    projectId: "ocean-quiz-game",
    storageBucket: "ocean-quiz-game.firebasestorage.app",
    messagingSenderId: "583107573549",
    appId: "1:583107573549:web:b6a531d1b7303672e345a4",
    measurementId: "G-NEWN7QQYKF"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let myId = localStorage.getItem("ocean_player_id") || "p_" + Date.now();
localStorage.setItem("ocean_player_id", myId);

let playerData = { name: "", score: 0 };
let currentQuestions = [];
let timerInterval;
let timeLeft;
const MAX_TIME = 15;

const els = {
    start: document.getElementById('start-screen'),
    quiz: document.getElementById('quiz-screen'),
    end: document.getElementById('end-screen'),
    userIn: document.getElementById('username'),
    btnJoin: document.getElementById('btn-join'),
    waitMsg: document.getElementById('waiting-msg'),
    qText: document.getElementById('question-text'),
    opts: document.getElementById('options-container'),
    timer: document.getElementById('timer-bar'),
    score: document.getElementById('current-score'),
    qNum: document.getElementById('q-number'),
    list: document.getElementById('leaderboard-list')
};

document.getElementById('btn-join').addEventListener('click', () => {
    const name = els.userIn.value.trim();
    if (!name) return;

    playerData.name = name;
    set(ref(db, `players/${myId}`), { name, score: 0 });

    els.userIn.style.display = 'none';
    els.btnJoin.style.display = 'none';
    els.waitMsg.style.display = 'block';
});

onValue(ref(db, 'questions'), (snap) => {
    if (snap.exists()) currentQuestions = snap.val();
});

onValue(ref(db, 'gameState'), (snap) => {
    const state = snap.val();
    if (!state) return;

    if (state.step === 'waiting') {
        switchPanel(els.start);
    } else if (state.step === 'question') {
        switchPanel(els.quiz);
        renderQuestion(state.qIndex);
    } else if (state.step === 'leaderboard' || state.step === 'finished') {
        switchPanel(els.end);
        loadLeaderboard();
        document.querySelector('#end-screen h2').textContent = state.step === 'finished' ? "🏁 Game Selesai" : "🏆 Klasemen Sementara";
    }
});

function switchPanel(panel) {
    [els.start, els.quiz, els.end].forEach(el => {
        el.classList.remove('show');
        el.classList.add('hidden');
    });
    panel.classList.remove('hidden');
    panel.classList.add('show');
}

function renderQuestion(idx) {
    clearInterval(timerInterval);
    const q = currentQuestions[idx];
    if (!q) return;

    els.qNum.textContent = idx + 1;
    els.qText.textContent = q.text;
    els.opts.innerHTML = '';
    
    q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = `<span>${String.fromCharCode(65+i)}</span> ${opt}`;
        btn.onclick = () => submitAnswer(i, q.correct);
        els.opts.appendChild(btn);
    });

    startTimer();
}

function startTimer() {
    timeLeft = MAX_TIME;
    updateTimerVisual();
    
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerVisual();
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            disableOptions();
        }
    }, 1000);
}

function updateTimerVisual() {
    const pct = (timeLeft / MAX_TIME) * 100;
    els.timer.style.width = `${pct}%`;
    if (timeLeft <= 5) els.timer.style.background = '#ff4b1f';
    else els.timer.style.background = 'linear-gradient(90deg, #00f2fe, #4facfe)';
}

function submitAnswer(choice, correct) {
    clearInterval(timerInterval);
    disableOptions();

    if (choice === correct) {
        const speedBonus = (15 - timeLeft) <= 5 ? 50 : 0;
        playerData.score += (100 + speedBonus);
        set(ref(db, `players/${myId}/score`), playerData.score);
        els.score.textContent = playerData.score;
        
        const btn = els.opts.children[choice];
        btn.style.background = '#00b09b'; 
        btn.style.borderColor = '#00b09b';
    } else {
        els.opts.children[choice].style.background = '#ff416c';
        els.opts.children[choice].style.borderColor = '#ff416c';
    }
}

function disableOptions() {
    Array.from(els.opts.children).forEach(b => {
        b.disabled = true;
        b.style.opacity = '0.7';
    });
}

function loadLeaderboard() {
    onValue(ref(db, 'players'), (snap) => {
        const data = snap.val();
        els.list.innerHTML = '';
        if (!data) return;

        const sorted = Object.values(data).sort((a, b) => b.score - a.score);
        sorted.forEach((p, i) => {
            const div = document.createElement('div');
            div.className = 'leaderboard-item';
            div.style.animationDelay = `${i * 0.1}s`;
            div.innerHTML = `
                <div style="display:flex; align-items:center;">
                    <span style="font-weight:bold; margin-right:10px; color:var(--accent)">#${i+1}</span>
                    <span>${p.name}</span>
                </div>
                <span style="font-weight:bold;">${p.score}</span>
            `;
            els.list.appendChild(div);
        });
    }, { onlyOnce: true });
}