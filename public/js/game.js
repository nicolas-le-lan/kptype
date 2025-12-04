let socket;
let wordsList = [];
let gameTime = 30;
let timeLeft = 0;
let timerInterval = null;
let isGameRunning = false;
let currentWordIndex = 0;
let startTime = 0;

// Stats
let wpmHistory = [];
let errorHistory = [];
let keystrokes = { correct: 0, incorrect: 0, extra: 0 };

// DOM Elements
const display = document.getElementById('word-display');
const inputField = document.querySelector('.input-field');
const timerTag = document.getElementById('timer');
const wpmTag = document.getElementById('wpm');
let caret;

function initGame() {
    createCaret();
    
    // 1. Initialisation Socket.io
    socket = io();

    socket.on('connect_error', () => console.error("Erreur connexion socket"));

    // Réception de la config du serveur (mise à jour)
    socket.on('gameConfig', (cfg) => {
        applyConfig(cfg);
    });

    socket.on('requestFinalStats', () => sendFinalStats());
    socket.on('serverUpdate', (data) => wpmTag.innerText = `${data.wpm}`);
    
    socket.on('gameOver', (fullData) => {
        // Sauvegarde locale pour la page de résultats
        localStorage.setItem('lastGameData', JSON.stringify({ ...fullData, history: wpmHistory, errorHistory: errorHistory }));
        window.location.href = "/result"; // Redirection gérée par les routes Express
    });

    // 2. Gestion Focus & Inputs
    document.addEventListener('click', () => {
        if(!inputField.disabled) inputField.focus();
    });
    
    document.addEventListener('keydown', (e) => {
        if(!inputField.disabled) inputField.focus();
        // Raccourcis
        if (e.key === 'Tab') { 
            e.preventDefault(); 
            resetUI(); 
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            window.location.href = '/scoreboard';
        }
    });

    // Bouton Rejouer (Click)
    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
        btnRestart.addEventListener('click', (e) => {
            e.preventDefault();
            resetUI();
            inputField.focus();
        });
    }

    // 3. Démarrage rapide avec config injectée (évite le délai socket)
    if (window.initialGameConfig) {
        applyConfig(window.initialGameConfig);
    }
}

function applyConfig(cfg) {
    if (!cfg || !cfg.words) return;
    wordsList = cfg.words;
    gameTime = cfg.time;
    resetUI();
}

function resetUI() {
    // Reset Variables
    clearInterval(timerInterval);
    timerInterval = null;
    isGameRunning = false;
    currentWordIndex = 0;
    timeLeft = gameTime;
    wpmHistory = [];
    errorHistory = [];
    keystrokes = { correct: 0, incorrect: 0, extra: 0 };
    startTime = 0;

    // Reset UI Elements
    inputField.value = "";
    inputField.disabled = false;
    inputField.focus();
    timerTag.innerText = `${gameTime}s`;
    wpmTag.innerText = "0";
    
    // Nettoyage Affichage
    display.innerHTML = "";
    display.appendChild(caret);
    display.classList.remove('typing'); 
    display.style.marginTop = '0px';

    // Génération des mots (DOM)
    wordsList.forEach((word, i) => {
        const div = document.createElement('div');
        div.className = 'word';
        div.id = `word-${i}`;
        
        word.split('').forEach(char => {
            const letter = document.createElement('span');
            letter.className = 'letter';
            letter.textContent = char;
            div.appendChild(letter);
        });
        display.appendChild(div);
    });

    const firstWord = document.getElementById('word-0');
    if (firstWord) firstWord.classList.add('active');
    
    setTimeout(updateCaretPosition, 10);
}

function autoScroll() {
    const activeWord = document.querySelector('.word.active');
    const display = document.getElementById('word-display');
    
    if (!activeWord || !display) return;

    // Position du mot actuel par rapport au haut du bloc de texte
    const wordTop = activeWord.offsetTop;

    // Si on dépasse la 2ème ligne (environ 50px), on remonte le texte
    if (wordTop > 50) {
        // On décale tout le bloc vers le haut (négatif)
        // On soustrait 45px pour garder la ligne active visible en 2ème position (contexte)
        const newMargin = -(wordTop - 45); 
        display.style.marginTop = `${newMargin}px`;
    } else {
        // Si on est tout en haut, on remet à zéro
        display.style.marginTop = '0px';
    }
}

// --- Logique de Frappe (Typing Logic) ---
inputField.addEventListener('input', (e) => {
    if (!socket || inputField.disabled) return;
    
    // Démarrage auto au premier caractère
    if (!isGameRunning) {
        isGameRunning = true;
        startTime = Date.now();
        socket.emit('startGame');
        startLocalTimer();
        display.classList.add('typing');
    }

    const val = inputField.value;
    const currentWordEl = document.getElementById(`word-${currentWordIndex}`);
    if (!currentWordEl) return;

    const targetWord = wordsList[currentWordIndex];

    // Validation ESPACE (Fin de mot)
    if (e.data === ' ' || val.endsWith(' ')) {
        const typedWord = val.trim();
        
        // Validation visuelle locale
        if (typedWord === targetWord) {
            currentWordEl.className = 'word correct-word';
        } else {
            currentWordEl.className = 'word incorrect-word';
        }
        
        // Envoi validation au serveur
        socket.emit('validateWord', { typedWord });
        advanceWord();
        return;
    }
    
    // Statistiques Frappe (Keystrokes)
    if (e.inputType !== "deleteContentBackward") {
        const charIndex = val.length - 1;
        if (targetWord && charIndex < targetWord.length) {
            if (val[charIndex] === targetWord[charIndex]) keystrokes.correct++;
            else keystrokes.incorrect++;
        } else {
            keystrokes.extra++; 
            keystrokes.incorrect++;
        }
    }

    // Feedback Visuel (Lettres)
    const originalLetters = currentWordEl.querySelectorAll('.letter:not(.extra)');
    originalLetters.forEach((l, i) => {
        const char = val[i];
        if (char == null) {
            l.className = 'letter';
        } else if (char === targetWord[i]) {
            l.className = 'letter correct';
        } else {
            l.className = 'letter incorrect';
        }
    });

    // Gestion Lettres en trop (Extra)
    const oldExtras = currentWordEl.querySelectorAll('.letter.extra');
    oldExtras.forEach(el => el.remove());

    if (val.length > targetWord.length) {
        const extraChars = val.substring(targetWord.length).split('');
        extraChars.forEach(char => {
            const span = document.createElement('span');
            span.className = 'letter extra';
            span.textContent = char;
            currentWordEl.appendChild(span);
        });
    }

    updateCaretPosition();
});

function advanceWord() {
    const oldWord = document.getElementById(`word-${currentWordIndex}`);
    if(oldWord) oldWord.classList.remove('active');

    currentWordIndex++;
    const nextWord = document.getElementById(`word-${currentWordIndex}`);
    
    inputField.value = ""; // Reset input

    if (nextWord) {
        nextWord.classList.add('active');
        autoScroll();
    } else {
        sendFinalStats(); // Fin de la liste de mots
    }
    
    updateCaretPosition();
}

function updateCaretPosition() {
    const activeWord = document.querySelector('.word.active');
    const container = document.getElementById('word-display'); // Le parent relatif
    
    if (!activeWord || !container) return;

    const val = inputField.value;
    const letters = activeWord.querySelectorAll('.letter');
    
    // On récupère les coordonnées du conteneur parent pour calculer le relatif
    const containerRect = container.getBoundingClientRect();
    
    let targetRect;
    let isAfterLetter = false;

    if (val.length > 0) {
        // Cas 1 : On a commencé à taper
        // On limite l'index pour ne pas planter si on tape trop loin
        const charIndex = Math.min(val.length, letters.length) - 1;
        
        if (letters[charIndex]) {
            // On vise la lettre qu'on vient de taper
            targetRect = letters[charIndex].getBoundingClientRect();
            isAfterLetter = true; // On veut se placer APRÈS cette lettre
        }
    } 
    
    if (!targetRect) {
        // Cas 2 : Début du mot (ou fallback)
        targetRect = activeWord.getBoundingClientRect();
        isAfterLetter = false; // On veut se placer AU DÉBUT du mot
    }

    // --- CALCUL FINAL ---
    // Si on est après une lettre : Left = bord Droit de la lettre
    // Si on est au début du mot : Left = bord Gauche du mot
    const left = (isAfterLetter ? targetRect.right : targetRect.left) - containerRect.left;
    
    // Top = bord Haut de l'élément - bord Haut du conteneur
    const top = targetRect.top - containerRect.top;

    // Application
    caret.style.transform = `translate(${left}px, ${top}px)`;
}

function startLocalTimer() {
    if(timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        timeLeft--;
        timerTag.innerText = `${timeLeft}s`;

        // --- LOGIQUE GRAPHIQUE ---
        const timeElapsed = (gameTime - timeLeft) / 60;

        if(timeElapsed > 0) {
            const wpmNow = Math.round((keystrokes.correct / 5) / timeElapsed);
            wpmHistory.push(wpmNow);

            errorHistory.push(keystrokes.incorrect); 
        }
        // -------------------------

        if (timeLeft <= 0) sendFinalStats();
    }, 1000);
}

function sendFinalStats() {
    // 1. Arrêt du jeu
    clearInterval(timerInterval);
    inputField.disabled = true;
    isGameRunning = false;
    display.classList.remove('typing');

    // 2. SCAN DU DOM (Calcul précis du score final)
    let finalCorrect = 0;
    let finalIncorrect = 0;
    let finalExtra = 0;
    let finalMissed = 0;

    // On parcourt tous les mots affichés pour compter les classes CSS réelles
    for (let i = 0; i <= currentWordIndex; i++) {
        const wordEl = document.getElementById(`word-${i}`);
        if (!wordEl) continue;

        finalCorrect += wordEl.querySelectorAll('.letter.correct').length;
        finalIncorrect += wordEl.querySelectorAll('.letter.incorrect').length;
        finalExtra += wordEl.querySelectorAll('.letter.extra').length;
        
        // Missed = lettres sans statut dans les mots passés ou actuels
        finalMissed += wordEl.querySelectorAll('.letter:not(.correct):not(.incorrect):not(.extra)').length;
    }

    // 3. Calculs Statistiques Finaux
    const timeElapsed = (Date.now() - startTime) / 1000;
    const minutes = timeElapsed / 60;

    // WPM Net officiel (basé sur le DOM final)
    const wpm = minutes > 0 ? Math.round((finalCorrect / 5) / minutes) : 0;
    
    // Raw WPM (Tout ce qui est à l'écran)
    const totalTyped = finalCorrect + finalIncorrect + finalExtra;
    const raw = minutes > 0 ? Math.round((totalTyped / 5) / minutes) : 0;
    
    // Précision
    const acc = totalTyped > 0 ? Math.round((finalCorrect / totalTyped) * 100) : 0;

    // Consistance (basée sur l'historique du graph)
    let consistency = 0;
    if (wpmHistory.length > 1) {
        const mean = wpmHistory.reduce((a, b) => a + b, 0) / wpmHistory.length;
        const variance = wpmHistory.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / wpmHistory.length;
        const cv = Math.sqrt(variance) / mean; 
        consistency = Math.round(100 - (cv * 100));
        if (isNaN(consistency) || consistency < 0) consistency = 0;
    }

    // 4. Envoi au serveur
    // On envoie le score calculé via le DOM + l'historique calculé via le Timer
    socket.emit('gameFinished', {
        wpm, 
        raw, 
        acc, 
        consistency,
        chars: `${finalCorrect}/${finalIncorrect}/${finalExtra}/${finalMissed}`,
        history: wpmHistory,
        errorHistory: errorHistory
    });
}

function createCaret() {
    if (!document.getElementById('caret')) {
        caret = document.createElement('div');
        caret.id = 'caret';
        display.appendChild(caret);
    } else {
        caret = document.getElementById('caret');
    }
}

// Lancement au chargement
if(document.readyState === "complete") initGame();
else window.addEventListener("load", initGame);