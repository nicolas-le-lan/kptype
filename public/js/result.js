document.addEventListener('DOMContentLoaded', () => {
    const rawData = localStorage.getItem('lastGameData');
    if (!rawData) {
        window.location.href = "/";
        return;
    }

    const data = JSON.parse(rawData);

    // Remplissage DOM
    document.getElementById('res-wpm').innerText = data.wpm;
    document.getElementById('res-acc').innerText = data.acc + '%';
    document.getElementById('res-raw').innerText = data.raw;
    document.getElementById('res-cons').innerText = data.consistency + '%';

    const modeParts = (data.mode || "time 30").split(' ');
    const labelEl = document.getElementById('res-mode-label');
    if(labelEl) labelEl.innerText = modeParts[0];
    const valEl = document.getElementById('res-mode-val');
    if(valEl) valEl.innerText = modeParts[1];

    const charsArr = (data.chars || "0/0/0/0").split('/');
    ['cor', 'inc', 'ext', 'mis'].forEach((k, i) => {
        document.getElementById(`char-${k}`).innerText = charsArr[i] || 0;
    });

    // Chart
    const ctx = document.getElementById('wpmChart').getContext('2d');
    
    const gradientWpm = ctx.createLinearGradient(0, 0, 0, 300);
    gradientWpm.addColorStop(0, 'rgba(226, 183, 20, 0.5)');
    gradientWpm.addColorStop(1, 'rgba(226, 183, 20, 0)');

    const gradientErr = ctx.createLinearGradient(0, 0, 0, 300);
    gradientErr.addColorStop(0, 'rgba(202, 71, 84, 0.5)');
    gradientErr.addColorStop(1, 'rgba(202, 71, 84, 0)');

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.history ? data.history.map((_, i) => i + 1) : [],
            datasets: [
                {
                    label: 'WPM',
                    data: data.history || [],
                    borderColor: '#e2b714',
                    backgroundColor: gradientWpm,
                    borderWidth: 2,
                    pointRadius: 2,
                    fill: true,
                    tension: 0.3,
                    order: 1 // WPM au premier plan
                },
                {
                    label: 'Erreurs',
                    data: data.errorHistory || [],
                    borderColor: '#ca4754',
                    backgroundColor: gradientErr,
                    borderWidth: 2,
                    pointRadius: 2,
                    borderDash: [5, 5],
                    fill: false,
                    tension: 0.3,
                    order: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: { 
                legend: { 
                    display: true,
                    labels: { color: '#646669' } 
                },
                tooltip: {
                    backgroundColor: '#222',
                    titleColor: '#646669',
                    bodyColor: '#e2b714',
                    borderColor: '#444',
                    borderWidth: 1
                }
            },
            scales: {
                x: { 
                    display: true, 
                    grid: { display: false },
                    ticks: { color: '#646669', maxTicksLimit: 10 }
                }, 
                y: { 
                    beginAtZero: true, 
                    grid: { color: '#323437' },
                    ticks: { color: '#646669' }
                } 
            }
        }
    });

    // Raccourcis
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') { e.preventDefault(); window.location.href = '/'; }
        if (e.key === 'Escape') { e.preventDefault(); window.location.href = '/scoreboard'; }
    });
});