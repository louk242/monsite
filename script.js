const player = document.getElementById('player');
const energyFill = document.querySelector('.energy-fill');
const argentDisplay = document.getElementById('argent');
const energyText = document.getElementById('energie-text');

let argent = 0;
let displayedArgent = argent; // for smooth UI updates without committing until confirmed
let energie = 100;
const objectif = 500;

// Mise à jour dashboard
function updateDashboard() {
    argentDisplay.textContent = `Argent: ${Math.round(displayedArgent)} M`;
    energyText.textContent = `${Math.round(energie)}%`;
    energyFill.textContent = `${Math.round(energie)}%`;

    // Clamp values for safety
    if (energie > 100) energie = 100;
    if (energie < 0) energie = 0;

    if (energie > 60) energyFill.dataset.energy = 'high';
    else if (energie > 10) energyFill.dataset.energy = 'medium';
    else energyFill.dataset.energy = 'low';

    energyFill.style.width = `${energie}%`;

    if (energyFill.dataset.energy === 'high') energyFill.style.background = 'linear-gradient(to right, #2ecc71, #27ae60)';
    else if (energyFill.dataset.energy === 'medium') energyFill.style.background = 'linear-gradient(to right, #f1c40f, #f39c12)';
    else energyFill.style.background = 'linear-gradient(to right, #e74c3c, #c0392b)';

    // disable shop buttons appropriately
    refreshShopButtons();
}

// Vérification victoire/défaite
function showResultModal(title, msg) {
    const modal = document.getElementById('result-modal');
    document.getElementById('result-title').textContent = title;
    document.getElementById('result-msg').textContent = msg;
    modal.classList.remove('hidden');
    disableLocations();
    isBusy = true;
}
function hideResultModal() {
    const modal = document.getElementById('result-modal');
    modal.classList.add('hidden');
    enableLocations();
    isBusy = false;
}

function checkGameStatus() {
    if (energie <= 0) {
        cancelCurrentWork();
        showResultModal('Défaite', '💀 Énergie épuisée ! Vous avez perdu !');
    } else if (argent >= objectif) {
        cancelCurrentWork();
        showResultModal('Victoire', `🎉 Félicitations ! Vous avez atteint ${Math.round(argent)} M ! 🎉`);
    }
}

// Save / Load
function saveGame() {
    const state = { argent, energie, playerTop: player.style.top, playerLeft: player.style.left };
    localStorage.setItem('money-break-me-save', JSON.stringify(state));
    showToast('Partie sauvegardée.');
}
function loadGame() {
    const raw = localStorage.getItem('money-break-me-save');
    if (!raw) { showToast('Aucune sauvegarde trouvée.'); return; }
    const state = JSON.parse(raw);
    argent = Number(state.argent) || 0;
    displayedArgent = argent;
    energie = Number(state.energie) || 100;
    player.style.top = state.playerTop || player.style.top;
    player.style.left = state.playerLeft || player.style.left;
    updateDashboard();
    showToast('Partie chargée.');
}
function resetGame() {
    // Ensure any ongoing work is cancelled and interactions restored
    cancelCurrentWork();
    argent = 0;
    displayedArgent = argent;
    energie = 100;
    updateDashboard();
    player.style.top = '40px';
    player.style.left = '40px';
    enableLocations();
    isBusy = false;
    hideResultModal();
}

// Hook result restart button
const resultRestart = document.getElementById('result-restart');
resultRestart.addEventListener('click', () => {
    hideResultModal();
    resetGame();
});

// Hook save/load/reset buttons
const saveBtn = document.getElementById('save-btn');
const loadBtn = document.getElementById('load-btn');
const resetBtn = document.getElementById('reset-btn');
saveBtn.addEventListener('click', saveGame);
loadBtn.addEventListener('click', loadGame);
resetBtn.addEventListener('click', () => { if (confirm('Recommencer la partie ?')) resetGame(); });



// Cancel current work interval if running
let _currentWorkInterval = null;
function cancelCurrentWork() {
    if (_currentWorkInterval) {
        clearInterval(_currentWorkInterval);
        _currentWorkInterval = null;
    }
    // revert any temporary displayed argent back to committed argent
    displayedArgent = argent;
    updateDashboard();
    // hide progress
    document.getElementById('work-progress').classList.add('hidden');
}

// Lieux avec gains/énergie
const lieux = {
    bar: { gain: 130, energie: -40 },
    entreprise: { gain: 100, energie: -30 },
    ferme: { gain: 110, energie: -80 },
    tattoo: { gain: 90, energie: -40 },
    peche: { gain: 60, energie: -20 },
    shop: { gain: -10, energie: +50 },
    hospital: { gain: -8, energie: +90 }
};

// Interaction / déplacement / shop modal / travail animé
let isBusy = false;
const shopModal = document.getElementById('shop-modal');
const toastElem = document.getElementById('toast');
const shopClose = document.getElementById('shop-close');

function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

function centerPlayerOnElement(locElem) {
    const rect = locElem.getBoundingClientRect();
    const mapRect = document.getElementById('game-map').getBoundingClientRect();
    const offsetTop = rect.top - mapRect.top + (locElem.offsetHeight - player.offsetHeight) / 2;
    const offsetLeft = rect.left - mapRect.left + (locElem.offsetWidth - player.offsetWidth) / 2;
    player.classList.add('walk');
    player.style.top = `${Math.round(offsetTop)}px`;
    player.style.left = `${Math.round(offsetLeft)}px`;
    setTimeout(() => player.classList.remove('walk'), 700);
}

function showToast(msg, duration = 2200) {
    toastElem.textContent = msg;
    toastElem.classList.remove('hidden');
    setTimeout(() => toastElem.classList.add('hidden'), duration);
}

// Tooltip logic for locations
const tooltip = document.getElementById('loc-tooltip');
function showLocationTooltip(e, el) {
    const name = el.dataset.name || 'Lieu';
    const gain = el.dataset.gain || '';
    const energieStat = el.dataset.energie || '';
    tooltip.innerHTML = `<span class="name">${name}</span><span class="stat">Gain: ${gain ? (gain>0? '+'+gain+' M' : gain+' M') : '—'}</span><br><span class="stat">Énergie: ${energieStat ? (energieStat+'%') : '—'}</span>`;
    tooltip.classList.remove('hidden');
    positionTooltip(e);
}
function positionTooltip(e) {
    const mapRect = document.getElementById('game-map').getBoundingClientRect();
    tooltip.style.left = (e.clientX - mapRect.left) + 'px';
    tooltip.style.top = (e.clientY - mapRect.top) + 'px';
}
function hideLocationTooltip() { tooltip.classList.add('hidden'); }

// Attach tooltip listeners
document.querySelectorAll('.location').forEach(loc => {
    loc.addEventListener('mouseenter', (e) => showLocationTooltip(e, loc));
    loc.addEventListener('mousemove', (e) => positionTooltip(e));
    loc.addEventListener('mouseleave', hideLocationTooltip);
});

function showShopModal() { shopModal.classList.remove('hidden'); isBusy = true; disableLocations(); refreshShopButtons(); }
function hideShopModal() { shopModal.classList.add('hidden'); enableLocations(); isBusy = false; }

function refreshShopButtons() {
    shopModal.querySelectorAll('.shop-items button').forEach(btn => {
        const cost = Number(btn.dataset.cost);
        const currentMoney = Math.round(displayedArgent || argent);
        if (currentMoney < cost) {
            btn.disabled = true;
            btn.style.opacity = 0.6;
            btn.style.cursor = 'not-allowed';
        } else {
            btn.disabled = false;
            btn.style.opacity = 1;
            btn.style.cursor = 'pointer';
        }
    });
}

shopModal.querySelectorAll('.shop-items button').forEach(btn => {
    btn.addEventListener('click', () => {
        const cost = Number(btn.dataset.cost);
        const energyGain = Number(btn.dataset.energy);
        if (argent < cost) { showToast('Vous n\'avez pas assez d\'argent.'); return; }
        argent -= cost;
        displayedArgent = argent; // immediate update
        energie += energyGain;
        if (energie > 100) energie = 100;
        updateDashboard();
        showToast(`${btn.textContent} acheté ! +${energyGain}% énergie.`);
        hideShopModal();
        checkGameStatus();
    });
});
shopClose.addEventListener('click', hideShopModal);

// Utility to disable/enable interactions while busy
function disableLocations() { document.querySelectorAll('.location').forEach(el => el.classList.add('disabled')); }
function enableLocations() { document.querySelectorAll('.location').forEach(el => el.classList.remove('disabled')); }

async function workAtLocation(id, gain, energyChange) {
    // animate the work progress, update displayedArgent for UI; commit to argent at the end
    const steps = 20;
    let step = 0;
    const gainStep = gain / steps;
    const energyStep = energyChange / steps;
    const startArgent = argent;
    const targetArgent = argent + gain;

    // show progress bar
    const progress = document.getElementById('work-progress');
    const workFill = progress.querySelector('.work-fill');
    const workText = progress.querySelector('.work-text');
    progress.classList.remove('hidden');

    return new Promise(res => {
        const iv = setInterval(() => {
            step++;

            // energy is live because it can trigger stops/hospital
            energie += energyStep;
            if (energie > 100) energie = 100;
            if (energie < 0) energie = 0;

            // update displayed argent smoothly, but don't commit yet
            displayedArgent = startArgent + gainStep * step;

            // update progress UI
            const pct = Math.min(100, Math.round((step / steps) * 100));
            workFill.style.width = pct + '%';
            workText.textContent = `${pct}% - Travail en cours...`;

            updateDashboard();

            // If energy reached 0 during the work, stop immediately and resolve
            if (energie <= 0) {
                clearInterval(iv);
                _currentWorkInterval = null;
                displayedArgent = startArgent; // revert
                argent = startArgent;
                energie = 0;
                progress.classList.add('hidden');
                updateDashboard();
                // Trigger game over handling
                checkGameStatus();
                res();
                return;
            }

            if (step >= steps) {
                clearInterval(iv);
                _currentWorkInterval = null;
                // commit final totals (clamp argent >= 0)
                argent = Math.max(0, Math.round(targetArgent));
                displayedArgent = argent;
                energie = Math.round(energie);
                progress.classList.add('hidden');
                updateDashboard();
                res();
            }
        }, 90);
        // Store interval so it can be cancelled from elsewhere (reset, etc.)
        _currentWorkInterval = iv;
    });
}

async function handleLocationClick(loc) {
    if (isBusy) { showToast('Action en cours...'); return; }
    // Lock immediately to prevent click stacking
    isBusy = true;
    disableLocations();

    const id = loc.id.replace('loc-', '');

    centerPlayerOnElement(loc);
    // ensure UI updates immediately so energy bar responds right away
    updateDashboard();
    await sleep(300);

    if (id === 'shop') { showShopModal(); return; }

    try {
        // support both 'lieux' keys and HTML data attributes for gain/energie
        const entry = lieux[id];
        const dataGain = loc.dataset.gain !== undefined && loc.dataset.gain !== '' ? Number(loc.dataset.gain) : NaN;
        const dataEnergie = loc.dataset.energie !== undefined && loc.dataset.energie !== '' ? Number(loc.dataset.energie) : NaN;
        const hasEntry = entry !== undefined;
        const hasData = !isNaN(dataGain) || !isNaN(dataEnergie);

        if (hasEntry || hasData) {
            // handle direct hospital visit (immediate cost then energy recovery)
            if (id === 'hospital') {
                const hospitalCost = hasEntry ? entry.gain : (isNaN(dataGain) ? 0 : dataGain);
                const hospitalEnergy = hasEntry ? entry.energie : (isNaN(dataEnergie) ? 0 : dataEnergie);
                argent += hospitalCost; // immediate small cost (negative)
                displayedArgent = argent;
                updateDashboard();
                await workAtLocation('hospital', 0, hospitalEnergy);
                checkGameStatus();
                return;
            }

            // ferme warning (use id matching for ferme)
            if (id === 'ferme' || (loc.dataset.name && loc.dataset.name.toLowerCase().includes('ferme'))) {
                showToast('⚠️ Ferme très risquée : épuise beaucoup d\'énergie !');
            }

            // Determine gain/energy to apply for this location (prefer 'lieux' entry)
            const gain = hasEntry ? entry.gain : (isNaN(dataGain) ? 0 : dataGain);
            const energyChange = hasEntry ? entry.energie : (isNaN(dataEnergie) ? 0 : dataEnergie);

            await workAtLocation(id, gain, energyChange);

            if (energie <= 0) { checkGameStatus(); enableLocations(); isBusy = false; return; }

            // automatic hospital transfer if energy very low
            if (energie <= 10 && id !== 'hospital') {
                showToast("⚠️ Énergie très basse ! Transfert à l'Hôpital...");
                // Apply hospital monetary cost immediately
                argent += lieux.hospital.gain;
                displayedArgent = argent;
                updateDashboard();

                const hospitalElem = document.getElementById('loc-hospital');
                centerPlayerOnElement(hospitalElem);
                await sleep(500);
                await workAtLocation('hospital', 0, lieux.hospital.energie);
            }

            checkGameStatus();
        }
    } finally {
        // Re-enable unless the shop modal is open (shop case returned earlier)
        if (!document.getElementById('shop-modal').classList.contains('hidden')) {
            // keep locked until modal closed
        } else {
            enableLocations();
            isBusy = false;
        }
    }
}

document.querySelectorAll('.location').forEach(loc => loc.addEventListener('click', () => handleLocationClick(loc)));

// Initialisation
updateDashboard();
