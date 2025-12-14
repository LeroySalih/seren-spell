let queue = [];
let currentWordObj = null;
let score = 0;
let isSpeaking = false;
let isFirstAttempt = true;

// DOM Elements
const speakBtn = document.getElementById('speak-btn');
const wordInput = document.getElementById('word-input');
const checkBtn = document.getElementById('check-btn');
const nextBtn = document.getElementById('next-btn');
const feedbackEl = document.getElementById('feedback-message');
const scoreEl = document.getElementById('score');
const appContainer = document.querySelector('.app-container');
const calendarBtn = document.getElementById('calendar-btn');
const calendarModal = document.getElementById('calendar-modal');
const closeModal = document.getElementById('close-modal');
const calendarGrid = document.getElementById('calendar-grid');

// New DOM Elements
const landingPage = document.getElementById('landing-page');
const startBtn = document.getElementById('start-btn');
const winModal = document.getElementById('win-modal');
const playAgainBtn = document.getElementById('play-again-btn');

// Init
async function initGame() {
    // Display Version
    if (typeof appVersion !== 'undefined') {
        const footer = document.getElementById('version-footer');
        if (footer) footer.textContent = `v${appVersion}`;
    }

    await loadQueue();
    // Don't start game yet, wait for user to click Start
}

function startGame() {
    landingPage.classList.add('hidden');
    appContainer.classList.remove('hidden');
    updateScore(0);
    loadNewWord();
}

async function loadQueue() {
    const storedQueue = localStorage.getItem('spellingStarQueue');

    if (storedQueue) {
        queue = JSON.parse(storedQueue);
        // Safety check: If queue is too small (e.g. from testing), reload words
        if (queue.length < 5) {
            localStorage.removeItem('spellingStarQueue');
            queue = []; // Force reload
        }
    }

    if (queue.length === 0) {
        // Use global wordsList
        try {
            if (typeof wordsList !== 'undefined') {
                queue = shuffleArray([...wordsList]); // Copy array
                saveQueue();
            } else {
                console.error("wordsList not found");
                feedbackEl.textContent = "Error loading words.";
            }
        } catch (error) {
            console.error("Failed to load words:", error);
            feedbackEl.textContent = "Error loading words.";
        }
    }
}

function saveQueue() {
    localStorage.setItem('spellingStarQueue', JSON.stringify(queue));
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function loadNewWord() {
    if (queue.length === 0) return;

    currentWordObj = queue[0];
    isFirstAttempt = true;

    // Reset UI
    wordInput.value = "";
    wordInput.disabled = false;
    wordInput.focus();
    feedbackEl.textContent = "";
    feedbackEl.className = "feedback";
    nextBtn.classList.add('hidden');
    checkBtn.classList.remove('hidden');

    // Speak the word after a short delay
    setTimeout(() => speakWord(currentWordObj.word), 500);
}

function speakWord(word) {
    if (isSpeaking) return;

    // Use generated audio file
    const audio = new Audio(`audio/${word}.m4a`);

    isSpeaking = true;
    speakBtn.classList.add('active');

    audio.onended = () => {
        isSpeaking = false;
        speakBtn.classList.remove('active');
    };

    audio.onerror = () => {
        console.error(`Audio file not found for: ${word}`);
        isSpeaking = false;
        speakBtn.classList.remove('active');
        // Fallback to TTS if file missing? Or just log error?
        // Let's fallback for robustness
        const utterance = new SpeechSynthesisUtterance(word);
        window.speechSynthesis.speak(utterance);
    };

    audio.play().catch(e => {
        console.error("Audio play error:", e);
        isSpeaking = false;
        speakBtn.classList.remove('active');
    });
}

function checkSpelling() {
    const userSpelling = wordInput.value.trim().toLowerCase();

    if (!userSpelling) return;

    if (userSpelling === currentWordObj.word.toLowerCase()) {
        handleSuccess();
    } else {
        handleError();
    }
}

function handleSuccess() {
    feedbackEl.textContent = "Correct! You're a Star! 🌟";
    feedbackEl.className = "feedback success";

    triggerConfetti();
    speakWord("Great job!");

    // Scoring
    let points = 0;
    if (isFirstAttempt) {
        points = currentWordObj.category === "Year 5/6" ? 10 : 5;
    }
    // If not first attempt, points remains 0

    const newScore = Math.max(0, score + points); // Ensure score doesn't go negative (though adding 0 or positive won't)
    updateScore(newScore);

    // Queue Logic
    const word = queue.shift(); // Remove current word

    if (isFirstAttempt) {
        // Correct first time -> End of queue
        queue.push(word);
        updateDailyProgress();
    } else {
        // Not first time -> Back 3 places
        // "Back 3 places" means insert at index 3 (0, 1, 2, [HERE], 3...)
        // If queue is small, just put at end.
        const newIndex = Math.min(queue.length, 3);
        queue.splice(newIndex, 0, word);
    }
    saveQueue();

    wordInput.disabled = true;
    checkBtn.classList.add('hidden');

    // Check Win Condition
    if (newScore >= 100) {
        setTimeout(endGame, 1500); // Delay to let them see the success message
    } else {
        nextBtn.classList.remove('hidden');
        nextBtn.focus();
    }
}

function handleError() {
    feedbackEl.textContent = `Oops! It's spelled "${currentWordObj.word}". Try again!`;
    feedbackEl.className = "feedback error";
    isFirstAttempt = false;

    // Deduct 5 points
    const newScore = Math.max(0, score - 5);
    updateScore(newScore);

    // Shake animation
    appContainer.classList.add('shake');
    setTimeout(() => appContainer.classList.remove('shake'), 400);

    wordInput.value = ""; // Clear input for re-entry
    wordInput.focus();
}

function updateScore(newScore) {
    score = newScore;
    scoreEl.textContent = score;
}

function endGame() {
    winModal.classList.remove('hidden');
    triggerConfetti();
    // Maybe play a special win sound? "Great job!" works for now.
}

function resetGame() {
    winModal.classList.add('hidden');
    landingPage.classList.remove('hidden');
    appContainer.classList.add('hidden');
    // Score is reset in startGame
}

function triggerConfetti() {
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FF6B6B', '#4ECDC4', '#FFE66D']
    });
}

// --- Streak & Calendar Logic ---

function getTodayDateString() {
    const date = new Date();
    return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

function getProgress() {
    const stored = localStorage.getItem('spellingStarProgress');
    return stored ? JSON.parse(stored) : {};
}

function updateDailyProgress() {
    const today = getTodayDateString();
    const progress = getProgress();

    if (!progress[today]) {
        progress[today] = 0;
    }

    progress[today]++;
    localStorage.setItem('spellingStarProgress', JSON.stringify(progress));
}

function renderCalendar() {
    calendarGrid.innerHTML = '';
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay(); // 0 = Sunday

    const progress = getProgress();

    // Day Headers
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    days.forEach(d => {
        const el = document.createElement('div');
        el.className = 'calendar-day day-header';
        el.textContent = d;
        calendarGrid.appendChild(el);
    });

    // Empty slots for days before start of month
    for (let i = 0; i < startingDay; i++) {
        const el = document.createElement('div');
        el.className = 'calendar-day';
        calendarGrid.appendChild(el);
    }

    // Days
    for (let i = 1; i <= daysInMonth; i++) {
        const el = document.createElement('div');
        el.className = 'calendar-day';
        el.textContent = i;

        const dayStr = i.toString().padStart(2, '0');
        const monthStr = (month + 1).toString().padStart(2, '0');
        const dateKey = `${year}-${monthStr}-${dayStr}`;

        const count = progress[dateKey] || 0;

        if (count >= 10) {
            el.classList.add('day-green');
        } else if (count >= 8) {
            el.classList.add('day-amber');
        } else if (count > 0 && count < 8) {
            el.classList.add('day-red');
        }

        calendarGrid.appendChild(el);
    }
}

// Event Listeners
speakBtn.addEventListener('click', () => {
    if (currentWordObj) speakWord(currentWordObj.word);
});
checkBtn.addEventListener('click', checkSpelling);
nextBtn.addEventListener('click', loadNewWord);
wordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        checkSpelling();
    }
});

calendarBtn.addEventListener('click', () => {
    renderCalendar();
    calendarModal.classList.remove('hidden');
});

closeModal.addEventListener('click', () => {
    calendarModal.classList.add('hidden');
});

window.addEventListener('click', (e) => {
    if (e.target === calendarModal) {
        calendarModal.classList.add('hidden');
    }
});

startBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', resetGame);

// Start the game
initGame();
