/* ═══════════════════════════════════════════════════════════════
   effects.js  —  Digital Card Arena VFX (Progressive Edition)
   Intensity scales based on: card count, turn streak, chop events.
   All functions respect prefers-reduced-motion.
═══════════════════════════════════════════════════════════════ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ─── Intensity Tracker ───────────────────────────────────────────────────────
// effectLevel: 0–10, increases per play, resets on new trick
let effectLevel = 0;
let trickPlayCount = 0;

function incrementEffect(cardCount) {
    trickPlayCount++;
    effectLevel = Math.min(10, effectLevel + 1 + Math.max(0, cardCount - 1));
}

function resetEffectLevel() {
    effectLevel = 0;
    trickPlayCount = 0;
}

// ─── Screen Shake ────────────────────────────────────────────────────────────
function screenShake(intensity = 'medium') {
    if (reduceMotion) return;
    const cls = `shake-${intensity}`;
    document.body.classList.remove('shake-light', 'shake-medium', 'shake-heavy', 'shake-ultra');
    void document.body.offsetWidth;
    document.body.classList.add(cls);
    const dur = intensity === 'ultra' ? 700 : intensity === 'heavy' ? 500 : intensity === 'medium' ? 450 : 400;
    setTimeout(() => document.body.classList.remove(cls), dur);
}

// ─── Progressive Play Effect ─────────────────────────────────────────────────
function playEffect(cardCount, isChop = false, isChopStack = false) {
    if (reduceMotion) return;

    if (isChopStack) {
        screenShake('ultra');
        flashChop('gold');
        confettiBurst(80, true);
        spawnParticleBurst(120, ['#f5c842', '#f97316', '#dc2626', '#7c3aed']);
        showBigPlayText('🔥 CHẶT CHỒNG!! 🔥', 'ultra');
        return;
    }
    if (isChop) {
        screenShake('heavy');
        flashChop('red');
        confettiBurst(50, false);
        spawnParticleBurst(60, ['#ef4444', '#f97316', '#fbbf24']);
        showBigPlayText('💀 CHẶT HEO! 💀', 'heavy');
        return;
    }

    incrementEffect(cardCount);
    const lvl = effectLevel;

    if (lvl >= 8) {
        screenShake('heavy');
        flashChop('orange');
        confettiBurst(40, false);
        spawnParticleBurst(50, ['#4ade80', '#7c6af7', '#fbbf24']);
        if (cardCount >= 6) showBigPlayText('💣 DOUBLE SEQ!', 'heavy');
        else if (cardCount >= 4) showBigPlayText('💣 QUAD!', 'heavy');
    } else if (lvl >= 5) {
        screenShake('medium');
        if (cardCount >= 3) spawnParticleBurst(25, ['#4ade80', '#7c6af7']);
    } else if (lvl >= 3) {
        screenShake('light');
        if (cardCount >= 2) spawnParticleBurst(12, ['#4ade80']);
    } else if (cardCount >= 4) {
        screenShake('medium');
        spawnParticleBurst(20, ['#7c6af7', '#4ade80']);
    } else if (cardCount >= 2) {
        spawnParticleBurst(6, ['rgba(74,222,128,0.8)']);
    }
}

// ─── Chop Flash ──────────────────────────────────────────────────────────────
function flashChop(color = 'red') {
    if (reduceMotion) return;
    const el = document.getElementById('vfx-chop');
    if (!el) return;
    el.classList.remove('visible', 'chop-red', 'chop-orange', 'chop-gold');
    void el.offsetWidth;
    el.classList.add('visible', `chop-${color}`);
    setTimeout(() => el.classList.remove('visible', `chop-${color}`), 700);
}

// ─── Particle Burst ──────────────────────────────────────────────────────────
function spawnParticleBurst(count = 20, colors = ['#4ade80']) {
    if (reduceMotion) return;
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'vfx-particle';
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = 80 + Math.random() * 180;
        const size = 4 + Math.random() * 8;
        const color = colors[Math.floor(Math.random() * colors.length)];
        p.style.cssText = `
            left:${cx}px;top:${cy}px;
            width:${size}px;height:${size}px;
            background:${color};
            border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
            --dx:${Math.cos(angle) * dist}px;
            --dy:${Math.sin(angle) * dist}px;
            animation-duration:${0.5 + Math.random() * 0.6}s;
            animation-delay:${Math.random() * 0.1}s;
        `;
        layer.appendChild(p);
        p.addEventListener('animationend', () => p.remove(), { once: true });
    }
}

// ─── Big Play Text Popup ─────────────────────────────────────────────────────
function showBigPlayText(text, intensity = 'medium') {
    if (reduceMotion) return;
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `big-play-text big-play-${intensity}`;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1200);
}

// ─── Confetti Burst ──────────────────────────────────────────────────────────
const CONFETTI_COLORS = ['#4ade80', '#facc15', '#f87171', '#60a5fa', '#c084fc', '#fb923c'];

function confettiBurst(count = 60, rainbow = false) {
    if (reduceMotion) return;
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;
    for (let i = 0; i < count; i++) {
        const dot = document.createElement('div');
        dot.className = 'confetti-dot';
        const colors = rainbow
            ? ['#f5c842', '#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#4ade80', '#06b6d4']
            : CONFETTI_COLORS;
        dot.style.cssText = `
            left:${Math.random() * 100}vw;
            background:${colors[Math.floor(Math.random() * colors.length)]};
            width:${4 + Math.random() * 8}px;
            height:${4 + Math.random() * 8}px;
            animation-duration:${0.8 + Math.random() * 1.4}s;
            animation-delay:${Math.random() * 0.5}s;
            border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
        `;
        layer.appendChild(dot);
        dot.addEventListener('animationend', () => dot.remove());
    }
}

// ─── Card Fly-In ──────────────────────────────────────────────────────────────
function cardFlyIn(cardEls) {
    if (reduceMotion) return;
    cardEls.forEach((el, i) => {
        el.style.animationDelay = `${i * 40}ms`;
        el.classList.add('card-fly-in');
        el.addEventListener('animationend', () => el.classList.remove('card-fly-in'), { once: true });
    });
}

// ─── On-Fire Streak Badge ─────────────────────────────────────────────────────
let _fireActive = false;
function triggerOnFire(active) {
    const badge = document.getElementById('on-fire-badge');
    if (!badge) return;
    if (active && !_fireActive) {
        _fireActive = true;
        badge.classList.remove('hidden');
        badge.classList.add('fire-enter');
        setTimeout(() => badge.classList.remove('fire-enter'), 600);
    } else if (!active) {
        _fireActive = false;
        badge.classList.add('hidden');
    }
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToastFX(msg, type = 'info') {
    const toasts = document.getElementById('toasts');
    if (!toasts) return;
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    toasts.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3000);
}

// ─── Throwable Items ─────────────────────────────────────────────────────────
const THROWABLES = {
    tomato:    { emoji: '🍅', label: 'Ném cà chua',   impact: 'splat',   color: '#ef4444' },
    brick:     { emoji: '🧱', label: 'Ném gạch',      impact: 'crack',   color: '#92400e' },
    water:     { emoji: '🪣', label: 'Đổ nước',       impact: 'splash',  color: '#38bdf8' },
    kiss:      { emoji: '💋', label: 'Thả hôn',       impact: 'hearts',  color: '#f472b6' },
    rose:      { emoji: '🌹', label: 'Tặng hoa',      impact: 'petals',  color: '#f43f5e' },
    money:     { emoji: '💸', label: 'Phun tiền',     impact: 'scatter', color: '#4ade80' },
    lightning: { emoji: '⚡', label: 'Sét đánh',      impact: 'flash',   color: '#facc15' },
    poop:      { emoji: '💩', label: 'Ném bom',       impact: 'splat',   color: '#78350f' },
};

function throwItem(item, fromPos, toPos) {
    if (reduceMotion) return;
    const def = THROWABLES[item];
    if (!def) return;
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;

    const el = document.createElement('div');
    el.className = 'throw-item';
    el.textContent = def.emoji;
    el.style.cssText = `left:${fromPos.x}px;top:${fromPos.y}px;--tx:${toPos.x - fromPos.x}px;--ty:${toPos.y - fromPos.y}px;`;
    layer.appendChild(el);

    el.addEventListener('animationend', () => {
        el.remove();
        spawnImpact(def.impact, toPos, def.color, def.emoji);
    }, { once: true });
}

function spawnImpact(type, pos, color, emoji) {
    if (reduceMotion) return;
    const layer = document.getElementById('vfx-layer');
    if (!layer) return;

    const makeImpactEmoji = () => {
        const el = document.createElement('div');
        el.className = 'impact-emoji';
        el.textContent = emoji;
        el.style.cssText = `left:${pos.x}px;top:${pos.y}px;`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), 900);
    };

    if (type === 'splat') {
        for (let i = 0; i < 12; i++) {
            const p = document.createElement('div');
            p.className = 'vfx-particle splat-particle';
            const angle = (i / 12) * Math.PI * 2;
            const dist = 30 + Math.random() * 60;
            p.style.cssText = `left:${pos.x}px;top:${pos.y}px;background:${color};width:12px;height:6px;border-radius:50%;--dx:${Math.cos(angle)*dist}px;--dy:${Math.sin(angle)*dist*0.4}px;animation-duration:0.6s;`;
            layer.appendChild(p);
            p.addEventListener('animationend', () => p.remove(), { once: true });
        }
        makeImpactEmoji();
    } else if (type === 'splash') {
        spawnParticleBurst(20, ['#38bdf8', '#7dd3fc', '#bae6fd']);
        const ripple = document.createElement('div');
        ripple.className = 'splash-ripple';
        ripple.style.cssText = `left:${pos.x}px;top:${pos.y}px;`;
        layer.appendChild(ripple);
        setTimeout(() => ripple.remove(), 800);
    } else if (type === 'hearts') {
        for (let i = 0; i < 8; i++) {
            const h = document.createElement('div');
            h.className = 'heart-float';
            h.textContent = '❤️';
            h.style.cssText = `left:${pos.x+(Math.random()-0.5)*60}px;top:${pos.y}px;animation-delay:${i*0.08}s;`;
            layer.appendChild(h);
            h.addEventListener('animationend', () => h.remove(), { once: true });
        }
    } else if (type === 'petals') {
        for (let i = 0; i < 12; i++) {
            const p = document.createElement('div');
            p.className = 'petal-float';
            p.textContent = ['🌸','🌺','🌷'][i%3];
            p.style.cssText = `left:${pos.x+(Math.random()-0.5)*80}px;top:${pos.y}px;animation-delay:${i*0.06}s;`;
            layer.appendChild(p);
            p.addEventListener('animationend', () => p.remove(), { once: true });
        }
    } else if (type === 'scatter') {
        for (let i = 0; i < 15; i++) {
            const p = document.createElement('div');
            p.className = 'money-float';
            p.textContent = '💵';
            const angle = (i / 15) * Math.PI * 2;
            p.style.cssText = `left:${pos.x}px;top:${pos.y}px;--dx:${Math.cos(angle)*80}px;--dy:${Math.sin(angle)*80-60}px;animation-delay:${i*0.04}s;`;
            layer.appendChild(p);
            p.addEventListener('animationend', () => p.remove(), { once: true });
        }
    } else if (type === 'flash') {
        flashChop('gold');
        screenShake('light');
        const f = document.createElement('div');
        f.className = 'impact-emoji'; f.textContent = emoji;
        f.style.cssText = `left:${pos.x}px;top:${pos.y}px;font-size:3rem;`;
        layer.appendChild(f);
        setTimeout(() => f.remove(), 700);
    } else if (type === 'crack') {
        screenShake('medium');
        spawnParticleBurst(15, [color, '#a16207']);
        makeImpactEmoji();
    } else {
        spawnParticleBurst(10, [color]);
    }
}

// ─── Exports ──────────────────────────────────────────────────────────────────
window.FX = {
    screenShake, flashChop, confettiBurst, cardFlyIn,
    triggerOnFire, showToastFX,
    playEffect, resetEffectLevel,
    spawnParticleBurst, showBigPlayText,
    throwItem, spawnImpact, THROWABLES,
};
