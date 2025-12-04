document.addEventListener('DOMContentLoaded', () => {
    // --- Sélecteurs DOM ---
    const wordsInput = document.getElementById('words');
    const wordCountBadge = document.getElementById('word-count-badge');
    
    // Boutons
    const btnSave = document.getElementById('btn-save');
    const btnReset = document.getElementById('btn-reset');

    // --- 1. Logique Compteur de Mots ---
    function updateWordCount() {
        if (!wordsInput) return;
        const text = wordsInput.value.trim();
        // On découpe par espaces (et retours à la ligne) pour compter
        const count = text ? text.split(/\s+/).length : 0;
        
        if (wordCountBadge) {
            wordCountBadge.innerText = count + (count > 1 ? " mots" : " mot");
        }
    }
    
    if (wordsInput) {
        wordsInput.addEventListener('input', updateWordCount);
        updateWordCount(); // Init au chargement
    }

    // --- 2. Action : Sauvegarder la Configuration ---
    if (btnSave) {
        btnSave.addEventListener('click', async () => {
            setLoading(btnSave, true, "Sauvegarde...");

            // Récupération des valeurs
            const time = document.getElementById('time').value;
            const words = wordsInput.value;
            
            // Nouveaux champs pour le classement
            const leaderboardLimit = document.getElementById('leaderboardLimit').value;
            const leaderboardType = document.getElementById('leaderboardType').value;

            try {
                const res = await fetch('/admin/api/config', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json', charset: 'utf-8'},
                    // On envoie tout l'objet de config
                    body: JSON.stringify({ 
                        time, 
                        words, 
                        leaderboardLimit, 
                        leaderboardType 
                    })
                });

                const data = await res.json();

                if (res.ok && data.success) {
                    showToast("Configuration sauvegardée avec succès !", "success");
                } else {
                    showToast("Erreur : " + (data.error || "Inconnue"), "error");
                }
            } catch (e) {
                console.error(e);
                showToast("Erreur réseau : Impossible de joindre le serveur", "error");
            } finally {
                setLoading(btnSave, false, '<i class="fas fa-save"></i> Sauvegarder la Config');
            }
        });
    }

    // --- 3. Action : Réinitialiser le Classement ---
    if (btnReset) {
        btnReset.addEventListener('click', async () => {
            const confirmed = confirm("⚠️ ATTENTION : Êtes-vous sûr de vouloir effacer TOUT le classement ?\n\nCette action est irréversible.");
            if (!confirmed) return;

            setLoading(btnReset, true, "Suppression...");

            try {
                const res = await fetch('/admin/api/reset-leaderboard', { method: 'POST' });
                const data = await res.json();

                if (res.ok && data.success) {
                    showToast("Classement effacé ! Rechargement...", "success");
                    // On recharge la page après 1.5s pour voir l'effet (optionnel)
                    setTimeout(() => window.location.reload(), 1500);
                } else {
                    showToast("Erreur : " + (data.error || "Refusé par le serveur"), "error");
                    setLoading(btnReset, false, '<i class="fas fa-trash"></i> Supprimer le classement');
                }
            } catch (e) {
                showToast("Erreur réseau", "error");
                setLoading(btnReset, false, '<i class="fas fa-trash"></i> Supprimer le classement');
            }
        });
    }

    // --- Utilitaires ---

    // Change l'état du bouton (loading spinner)
    function setLoading(btn, isLoading, content) {
        btn.disabled = isLoading;
        btn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> ' + content : content;
        btn.style.opacity = isLoading ? "0.7" : "1";
        btn.style.cursor = isLoading ? "not-allowed" : "pointer";
    }

    // Affiche une notification toast
    function showToast(message, type = "success") {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' 
            ? '<i class="fas fa-check-circle" style="color:#28a745"></i>' 
            : '<i class="fas fa-times-circle" style="color:#ca4754"></i>';
        
        toast.innerHTML = `${icon} <span>${message}</span>`;
        container.appendChild(toast);

        // Animation d'entrée
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        });

        // Auto remove
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
});