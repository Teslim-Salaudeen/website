const groups = [...document.querySelectorAll(".ringGroup")];

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayContent = document.getElementById("overlayContent");
const closeBtn = document.getElementById("closeBtn");
const completionMsg = document.getElementById("completionMsg");

/**
 * Order: inner -> outer
 */
const RINGS = [1, 2, 3, 4];

// Healing-centered content
const CONTENT = {
  1: {
    title: "The Children",
    html: `
      <p>Children remind us that healing is not only personal — it is generational.</p>

      <p>In many Indigenous teachings, children are sacred. They represent possibility, renewal, and the responsibility of those who came before them.</p>

      <p>When cycles of harm continue unaddressed, children feel the weight of what they did not create. Healing begins when we choose to interrupt that cycle.</p>

      <p><strong>Reflection:</strong></p>
      <ul>
        <li>What patterns in your life were inherited rather than chosen?</li>
        <li>What would it mean to model healing for the next generation?</li>
        <li>What kind of world are you helping create?</li>
      </ul>
      <a href="https://indigenouspeoplesatlasofcanada.ca/article/history-of-residential-schools/" target="_blank">Residential School</a>
    `
  },

  2: {
    title: "The Elders",
    html: `
      <p>Elders hold stories, teachings, and memory.</p>

      <p>In Indigenous healing traditions, guidance comes from those who have lived, learned, and reflected. Elders are not there to condemn — they are there to remind us of balance and responsibility.</p>

      <p>Healing deepens when we listen. When we allow wisdom to shape our choices, accountability becomes growth rather than shame.</p>

      <p><strong>Reflection:</strong></p>
      <ul>
        <li>Who offers you wisdom instead of judgment?</li>
        <li>What teachings ground you when you feel lost?</li>
        <li>How does responsibility become a path forward rather than a burden?</li>
      </ul>
      <a href="https://www.thecanadianencyclopedia.ca/en/article/indigenous-elders-in-canada" target="_blank">The role of Elders</a>
    `
  },

  3: {
    title: "The Women",
    html: `
      <p>Healing is sustained through care.</p>

      <p>In many Indigenous cultures, women are seen as life-givers and knowledge-keepers. They carry strength through nurturing, protection, and continuity.</p>

      <p>Balance is not weakness — it is harmony. Emotional awareness, compassion, and community connection are forms of strength.</p>

      <p>Healing expands when relationships are restored.</p>

      <p><strong>Reflection:</strong></p>
      <ul>
        <li>Where do you see resilience in your life?</li>
        <li>How does care create strength?</li>
        <li>What does balance feel like in your body and spirit?</li>
      </ul>
    `
  },

  4: {
    title: "The Warriors",
    html: `
      <p>A warrior protects the people — not the ego.</p>

      <p>In Indigenous teachings, strength is guided by responsibility. True courage is not domination, but protection and service.</p>

      <p>Healing transforms power. It redirects anger into purpose, and harm into accountability.</p>

      <p>This stage is not the end of the circle — it is the beginning of carrying healing outward.</p>

      <p><strong>Reflection:</strong></p>
      <ul>
        <li>What are you protecting?</li>
        <li>What does strength look like when rooted in wisdom?</li>
        <li>How will you use your growth to support others?</li>
      </ul>
    `
  }
};

// --- Animation + progression state ---
let isOpen = false;
let openedRing = null;

const completed = new Set();
let targetIndex = 0;

let baseDuration = 14.0;
const minDuration = 2.6;
const accelPerSecond = 0.25;

const mult = { 1: 0.95, 2: 1.10, 3: 1.30, 4: 1.55 };
const dir  = { 1:  1,   2: -1,   3:  1,   4: -1   };

const angles = { 1: 0, 2: 0, 3: 0, 4: 0 };

let slowKick = 0;
let isCompletedJourney = false;

function getGroup(n){
  return groups.find(g => Number(g.dataset.ring) === n);
}

function setTargetGlow() {
  groups.forEach(g => g.classList.remove("target"));
  const targetRing = RINGS[targetIndex];
  if (!targetRing) return;
  const g = getGroup(targetRing);
  if (g) g.classList.add("target");
}

function markDone(n) {
  const g = getGroup(n);
  if (g) g.classList.add("done");
}

function render() {
  for (const n of RINGS) {
    const g = getGroup(n);
    if (!g) continue;
    g.style.transform = `rotate(${angles[n]}deg)`;
  }
}

let lastTs = performance.now();
function tick(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;

  if (!isOpen && !isCompletedJourney) {
    const brake = Math.min(1, slowKick);
    const effectiveAccel = accelPerSecond * (1 - 0.85 * brake);
    baseDuration = Math.max(minDuration, baseDuration - effectiveAccel * dt);
    slowKick = Math.max(0, slowKick - 0.9 * dt);

    for (const n of RINGS) {
      const dur = baseDuration * (mult[n] ?? 1);
      const degPerSec = 360 / dur;
      angles[n] = (angles[n] + dir[n] * degPerSec * dt) % 360;
    }
    render();
  }

  if (isCompletedJourney) {
    let allClose = true;
    for (const n of RINGS) {
      let a = angles[n] % 360;
      if (a < 0) a += 360;
      const diff = (a > 180) ? (a - 360) : a;
      const step = diff * Math.min(1, dt * 4.5);
      angles[n] = angles[n] - step;
      if (Math.abs(diff) > 0.4) allClose = false;
    }
    render();
    if (allClose) {
      for (const n of RINGS) angles[n] = 0;
      render();
    }
  }

  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

function openRing(n) {
  const targetRing = RINGS[targetIndex];
  if (n !== targetRing) return;

  isOpen = true;
  openedRing = n;

  const data = CONTENT[n] ?? { title: `Ring ${n}`, html: "<p>No content yet.</p>" };
  overlayTitle.textContent = data.title;
  overlayContent.innerHTML = data.html;
  overlay.setAttribute("aria-hidden", "false");

  closeBtn.focus();
}

function advanceProgressIfNeeded() {
  if (openedRing == null) return;

  if (!completed.has(openedRing)) {
    completed.add(openedRing);
    markDone(openedRing);

    targetIndex += 1;
    setTargetGlow();

    if (completed.size === RINGS.length) {
      finishJourney();
    }
  }
}

function closeRing() {
  overlay.setAttribute("aria-hidden", "true");
  isOpen = false;

  baseDuration = Math.max(baseDuration, 18.0);
  slowKick = 1.0;

  advanceProgressIfNeeded();
  openedRing = null;
}

function finishJourney() {
  isCompletedJourney = true;
  groups.forEach(g => g.classList.remove("target"));
  completionMsg.textContent = "youve completed your journey";
  completionMsg.classList.add("show");
}

groups.forEach(g => {
  const n = Number(g.dataset.ring);
  g.addEventListener("click", () => openRing(n));
  g.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openRing(n);
    }
  });
});

closeBtn.addEventListener("click", closeRing);

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeRing();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && overlay.getAttribute("aria-hidden") === "false") {
    closeRing();
  }
});

setTargetGlow();