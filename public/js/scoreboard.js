document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('modal');
    const closeBtn = document.querySelector('.close-btn');
    const rows = document.querySelectorAll('.score-row');

    function openModal(row) {
        // 1. Récupération des données JSON injectées dans le HTML
        const data = JSON.parse(row.getAttribute('data-stats'));
        
        // 2. Remplissage des infos Joueur
        document.getElementById('m-avatar').src = data.avatar;
        document.getElementById('m-name').innerText = data.username;
        
        // Formatage de la date (ex: 04/12/2025 10:30)
        const d = new Date(data.date);
        document.getElementById('m-date').innerText = d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});

        // 3. Remplissage des Stats principales
        document.getElementById('m-wpm').innerText = data.wpm;
        document.getElementById('m-raw').innerText = data.raw || '-';
        document.getElementById('m-acc').innerText = (data.acc || 0) + '%';
        document.getElementById('m-cons').innerText = (data.consistency || 0) + '%';

        // 4. Découpage des Caractères (ex: "114/4/0/6")
        // Format attendu : Correct/Incorrect/Extra/Missed
        const charsArr = (data.chars || "0/0/0/0").split('/');
        
        document.getElementById('m-char-cor').innerText = charsArr[0] || 0;
        document.getElementById('m-char-inc').innerText = charsArr[1] || 0;
        document.getElementById('m-char-ext').innerText = charsArr[2] || 0;
        document.getElementById('m-char-mis').innerText = charsArr[3] || 0;

        // 5. Affichage avec classe CSS pour l'animation
        modal.classList.add('open');
    }

    function closeModal() {
        modal.classList.remove('open');
    }

    // --- Gestion des événements ---
    
    // Clic sur une ligne du tableau
    rows.forEach(row => {
        row.addEventListener('click', () => openModal(row));
    });

    // Clic sur la croix
    if(closeBtn) closeBtn.addEventListener('click', closeModal);
    
    // Clic en dehors de la carte (sur le fond flou)
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Touche Echap (Escape)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
        if (e.key === 'Tab') {
            e.preventDefault();
            window.location.href = '/'; // Raccourci retour au jeu
        }
    });
});