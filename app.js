(function () {
  'use strict';

  const DATA = window.ENGJOY_DATA;
  const STORAGE_KEY = 'engjoy_state_v1';

  const LEVEL_LABELS = {
    beginner: 'Cơ bản',
    intermediate: 'Trung cấp',
    advanced: 'Nâng cao'
  };

  const PRAISE_LINES = [
    'Chuẩn không cần chỉnh! ✨',
    'Quá đỉnh luôn bạn ơi! 🚀',
    'Phản xạ siêu mượt! ⚡',
    'Trí nhớ tuyệt vời! 🧠',
    'Tuyệt cú mèo! 🦉'
  ];

  let audioCtx = null;
  let activeGame = null;
  let matchTimerInterval = null;
  let flashcardState = {
    deck: [],
    index: 0,
    flipped: false
  };
  let currentTopicFilter = 'all';
  let currentShopCategory = 'all';
  let selectedGameTopic = 'all';
  let selectedGameMode = 'mixed';
  let modalTopicId = null;
  let speakState = {
    scenarioId: 'cafe',
    turnIndex: 0,
    messages: [],
    hints: [],
    isRecording: false,
    mode: 'auto',
    recognition: null,
    mediaRecorder: null,
    mediaStream: null,
    audioChunks: [],
    volumeRaf: null,
    volumeCtx: null,
    finalTranscript: '',
    latestTranscript: '',
    isBusy: false
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getLocalDateStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDefaultState() {
    const today = getLocalDateStr();
    return {
      firstDayIso: today,
      user: {
        name: 'Bạn mới',
        level: 'beginner',
        personalGoal: 'Giao tiếp tự tin khi đi du lịch nước ngoài',
        dailyXpTarget: 100,
        onboarded: false
      },
      stats: {
        xp: 0,
        todayXp: 0,
        todayDate: today,
        coins: 50,
        streak: 1,
        lastActiveDate: today,
        totalQuizzes: 0,
        maxComboEver: 0,
        reviewCount: 0,
        speakTurns: 0,
        totalCorrect: 0,
        totalAnswered: 0,
        soundEnabled: true
      },
      aiChat: {
        geminiApiKey: '',
        autoVoice: true
      },
      reminder: {
        enabled: true,
        time: '20:00',
        note: 'Chỉ 5 phút mỗi ngày, tiếng Anh sẽ tốt lên từng chút!',
        lastNotifiedDate: '',
        dismissedBannerDate: ''
      },
      inventory: {
        ownedIds: ['av_cat', 'ti_starter', 'th_sunshine'],
        equippedAvatar: 'av_cat',
        equippedTitle: 'ti_starter',
        equippedTheme: 'th_sunshine',
        shields: 1,
        hints: 2
      },
      badges: [],
      vocabProgress: {}
    };
  }

  function loadState() {
    const defaults = getDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        user: { ...defaults.user, ...(parsed.user || {}) },
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        aiChat: { ...defaults.aiChat, ...(parsed.aiChat || {}) },
        reminder: { ...defaults.reminder, ...(parsed.reminder || {}) },
        inventory: {
          ...defaults.inventory,
          ...(parsed.inventory || {}),
          ownedIds: Array.isArray(parsed.inventory?.ownedIds)
            ? Array.from(new Set([...defaults.inventory.ownedIds, ...parsed.inventory.ownedIds]))
            : defaults.inventory.ownedIds
        },
        badges: Array.isArray(parsed.badges) ? parsed.badges : [],
        vocabProgress: parsed.vocabProgress || {}
      };
    } catch (e) {
      return defaults;
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota issues gracefully
    }
  }

  function reconcileDailyRollover() {
    const today = getLocalDateStr();
    if (state.stats.todayDate !== today) {
      state.stats.todayXp = 0;
      state.stats.todayDate = today;
    }

    if (state.stats.lastActiveDate && state.stats.lastActiveDate !== today) {
      const last = new Date(state.stats.lastActiveDate + 'T00:00:00');
      const cur = new Date(today + 'T00:00:00');
      const diffDays = Math.round((cur - last) / 86400000);
      if (diffDays === 2 && state.inventory.shields > 0) {
        state.inventory.shields -= 1;
        state.stats.lastActiveDate = getLocalDateStr(new Date(cur.getTime() - 86400000));
        showToast('🛡️ Khiên bảo vệ đã giúp bạn giữ vững chuỗi Streak hôm qua!', 'reward');
      } else if (diffDays > 1) {
        state.stats.streak = 0;
      }
    }
    saveState();
  }

  /* ===========================
     Audio, Speech & Confetti
     =========================== */
  function playSfx(type) {
    if (!state.stats.soundEnabled) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;

      const playTone = (freq, start, dur, wave, vol) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(vol || 0.09, now + start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur);
      };

      if (type === 'correct') {
        playTone(523.25, 0, 0.11, 'triangle', 0.11);
        playTone(659.25, 0.08, 0.15, 'triangle', 0.11);
      } else if (type === 'wrong') {
        playTone(240, 0, 0.14, 'sawtooth', 0.06);
        playTone(185, 0.11, 0.2, 'sawtooth', 0.06);
      } else if (type === 'coin') {
        playTone(987.77, 0, 0.08, 'sine', 0.09);
        playTone(1318.51, 0.07, 0.16, 'sine', 0.09);
      } else if (type === 'win') {
        playTone(523.25, 0, 0.12, 'triangle', 0.11);
        playTone(659.25, 0.1, 0.12, 'triangle', 0.11);
        playTone(783.99, 0.2, 0.14, 'triangle', 0.11);
        playTone(1046.5, 0.32, 0.3, 'triangle', 0.12);
      } else {
        playTone(440, 0, 0.05, 'sine', 0.04);
      }
    } catch (e) {
      // Ignore audio failures cleanly
    }
  }

  function speakWord(text, rate) {
    if (!('speechSynthesis' in window)) {
      showToast('Trình duyệt hiện tại không hỗ trợ phát âm tự động.', 'info');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate || 0.94;
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find((v) => v.lang && v.lang.startsWith('en-US')) ||
                      voices.find((v) => v.lang && v.lang.startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      // Ignore speech errors
    }
  }

  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];
    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.4,
      w: 7 + Math.random() * 6,
      h: 5 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame += 1;
      if (frame < 120) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  function showToast(message, variant) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${variant || ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  /* ===========================
     Progress, XP & Badges Logic
     =========================== */
  function getShopItem(id) {
    return DATA.SHOP_ITEMS.find((item) => item.id === id);
  }

  function getLeagueInfo(xp) {
    if (xp >= 1000) return { name: 'Huyền Thoại', pill: '👑 Huyền Thoại' };
    if (xp >= 650) return { name: 'Giải Kim Cương', pill: '💎 Giải Kim Cương' };
    if (xp >= 380) return { name: 'Giải Vàng', pill: '🥇 Giải Vàng' };
    if (xp >= 180) return { name: 'Giải Bạc', pill: '🥈 Giải Bạc' };
    return { name: 'Giải Đồng', pill: '🥉 Giải Đồng' };
  }

  function getWordProgress(vocabId) {
    return state.vocabProgress[vocabId] || null;
  }

  function classifyWordStatus(vocabId) {
    const p = getWordProgress(vocabId);
    if (!p || !p.seenCount) return 'new';
    const now = Date.now();
    if (p.status === 'due' || p.wrongCount > p.correctCount || (p.nextReviewAt && now >= p.nextReviewAt)) {
      return 'due';
    }
    if (p.streak >= 3) return 'mastered';
    return 'learning';
  }

  function getVocabCounts() {
    let due = 0;
    let learning = 0;
    let mastered = 0;
    let learned = 0;

    DATA.VOCABULARY.forEach((v) => {
      const st = classifyWordStatus(v.id);
      if (st !== 'new') learned += 1;
      if (st === 'due') due += 1;
      else if (st === 'learning') learning += 1;
      else if (st === 'mastered') mastered += 1;
    });

    return { due, learning, mastered, learned, total: DATA.VOCABULARY.length };
  }

  function recordWordResult(vocabId, isCorrect) {
    const now = Date.now();
    const cur = state.vocabProgress[vocabId] || {
      seenCount: 0,
      correctCount: 0,
      wrongCount: 0,
      streak: 0,
      status: 'learning',
      lastReviewedAt: 0,
      nextReviewAt: 0
    };

    cur.seenCount += 1;
    cur.lastReviewedAt = now;

    if (isCorrect) {
      cur.correctCount += 1;
      cur.streak += 1;
      if (cur.streak >= 3) {
        cur.status = 'mastered';
        cur.nextReviewAt = now + 3 * 24 * 60 * 60 * 1000;
      } else {
        cur.status = 'learning';
        cur.nextReviewAt = now + 12 * 60 * 60 * 1000;
      }
    } else {
      cur.wrongCount += 1;
      cur.streak = 0;
      cur.status = 'due';
      cur.nextReviewAt = now + 5 * 60 * 1000;
    }

    state.vocabProgress[vocabId] = cur;
  }

  function awardXpAndCoins(xpEarned, coinsEarned) {
    const today = getLocalDateStr();
    if (state.stats.todayDate !== today) {
      state.stats.todayXp = 0;
      state.stats.todayDate = today;
    }

    const prevTodayXp = state.stats.todayXp;
    const prevLastActive = state.stats.lastActiveDate;

    if (prevLastActive !== today) {
      const yesterday = getLocalDateStr(new Date(Date.now() - 86400000));
      if (prevLastActive === yesterday || state.stats.streak === 0) {
        state.stats.streak = (state.stats.streak || 0) + 1;
      }
      state.stats.lastActiveDate = today;
    } else if (state.stats.streak === 0) {
      state.stats.streak = 1;
    }

    state.stats.xp += xpEarned;
    state.stats.todayXp += xpEarned;
    state.stats.coins += coinsEarned;

    if (prevTodayXp < state.user.dailyXpTarget && state.stats.todayXp >= state.user.dailyXpTarget) {
      state.stats.coins += 20;
      showToast('🎯 Chúc mừng! Bạn đã đạt 100% mục tiêu hôm nay (+20 🪙 thưởng)!', 'reward');
      launchConfetti();
    }

    const unlocked = checkAndUnlockBadges();
    saveState();
    renderAllHeaderAndHome();
    return unlocked;
  }

  function checkAndUnlockBadges() {
    const newlyUnlocked = [];
    const seenTopics = new Set();
    DATA.VOCABULARY.forEach((v) => {
      if (state.vocabProgress[v.id]?.seenCount > 0) seenTopics.add(v.topicId);
    });

    const rules = {
      first_step: state.stats.totalQuizzes >= 1,
      combo_master: state.stats.maxComboEver >= 5,
      perfect_round: Boolean(activeGame && activeGame.finished && activeGame.wrongCount === 0 && activeGame.correctCount > 0),
      goal_crusher: state.stats.todayXp >= state.user.dailyXpTarget,
      streak_3: state.stats.streak >= 3,
      reviewer: state.stats.reviewCount >= 10,
      polyglot_explorer: seenTopics.size >= 3,
      xp_500: state.stats.xp >= 500,
      confident_speaker: (state.stats.speakTurns || 0) >= 5
    };

    DATA.BADGES.forEach((b) => {
      if (!state.badges.includes(b.id) && rules[b.id]) {
        state.badges.push(b.id);
        newlyUnlocked.push(b);
        state.stats.coins += 15;
        showToast(`🎖️ Mở khóa huy hiệu "${b.name}" (+15 🪙)!`, 'reward');
      }
    });

    return newlyUnlocked;
  }

  /* ===========================
     Theme & Navigation
     =========================== */
  function applyTheme() {
    const item = getShopItem(state.inventory.equippedTheme);
    const themeKey = item?.themeKey || 'sunshine';
    document.documentElement.setAttribute('data-theme', themeKey);
  }

  function switchTab(tabId) {
    document.querySelectorAll('.tab-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `tab-${tabId}`);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });

    if (tabId === 'home') renderHome();
    else if (tabId === 'play') renderGameSetup();
    else if (tabId === 'speak') renderSpeakTab();
    else if (tabId === 'review') renderReviewTab();
    else if (tabId === 'rewards') renderRewardsTab();
    else if (tabId === 'settings') renderSettingsTab();
  }

  /* ===========================
     Render Header & Home
     =========================== */
  function renderAllHeaderAndHome() {
    applyTheme();
    const avatarItem = getShopItem(state.inventory.equippedAvatar);
    const titleItem = getShopItem(state.inventory.equippedTitle);
    const avatarIcon = avatarItem?.icon || '🐱';
    const titleName = titleItem?.name || 'Tân binh chăm chỉ';

    document.getElementById('header-avatar').textContent = avatarIcon;
    document.getElementById('header-title-badge').textContent = titleName;
    document.getElementById('stat-streak').textContent = state.stats.streak;
    document.getElementById('stat-xp').textContent = state.stats.xp;
    document.getElementById('stat-coins').textContent = state.stats.coins;

    const soundBtn = document.getElementById('sound-toggle-btn');
    soundBtn.textContent = state.stats.soundEnabled ? '🔊' : '🔇';

    const counts = getVocabCounts();
    const badgeEl = document.getElementById('nav-review-badge');
    if (counts.due > 0) {
      badgeEl.textContent = counts.due;
      badgeEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
    }

    renderHome();
  }

  function renderHome() {
    const hour = new Date().getHours();
    let greeting = 'Chào buổi tối vui vẻ!';
    if (hour < 12) greeting = 'Chào buổi sáng tràn đầy năng lượng!';
    else if (hour < 18) greeting = 'Chào buổi chiều chăm chỉ!';

    const avatarItem = getShopItem(state.inventory.equippedAvatar);
    const counts = getVocabCounts();
    const league = getLeagueInfo(state.stats.xp);

    document.getElementById('home-greeting-time').textContent = greeting;
    document.getElementById('home-avatar').textContent = avatarItem?.icon || '🐱';
    document.getElementById('home-level-chip').textContent = LEVEL_LABELS[state.user.level] || 'Cơ bản';
    document.getElementById('home-user-name').textContent = state.user.name || 'Bạn mới';
    document.getElementById('home-personal-goal').textContent = state.user.personalGoal;

    const target = Math.max(20, state.user.dailyXpTarget || 100);
    const todayXp = state.stats.todayXp || 0;
    const pct = Math.min(100, Math.round((todayXp / target) * 100));

    document.getElementById('home-today-xp').textContent = todayXp;
    document.getElementById('home-daily-target').textContent = target;
    document.getElementById('home-goal-progress').style.width = `${pct}%`;

    const hintEl = document.getElementById('home-goal-hint');
    if (todayXp >= target) {
      hintEl.textContent = '🎉 Tuyệt vời! Bạn đã hoàn thành mục tiêu hôm nay rồi!';
    } else {
      hintEl.textContent = `Còn ${target - todayXp} XP nữa để chạm mục tiêu hôm nay!`;
    }

    document.getElementById('home-due-count').textContent = counts.due;
    document.getElementById('home-league-name').textContent = league.name;
    document.getElementById('home-learned-count').textContent = counts.learned;
    document.getElementById('home-total-vocab').textContent = counts.total;
    document.getElementById('home-shields-count').textContent = state.inventory.shields;
    document.getElementById('home-hints-count').textContent = state.inventory.hints;

    const remSummary = document.getElementById('home-reminder-summary');
    remSummary.textContent = state.reminder.enabled
      ? `Đang bật lúc ${state.reminder.time} mỗi ngày`
      : 'Đang tạm tắt nhắc nhở';

    renderTopicsGrid();
  }

  function renderTopicsGrid() {
    const grid = document.getElementById('topics-grid');
    if (!grid) return;

    const filteredTopics = DATA.TOPICS.filter((t) => {
      if (currentTopicFilter === 'all') return true;
      return t.recommendedLevel === currentTopicFilter;
    });

    grid.innerHTML = filteredTopics
      .map((topic) => {
        const words = DATA.VOCABULARY.filter((v) => v.topicId === topic.id);
        const learned = words.filter((v) => classifyWordStatus(v.id) !== 'new').length;
        const pct = Math.round((learned / words.length) * 100);
        return `
          <article class="topic-card">
            <div class="topic-top">
              <div class="topic-icon-box" style="background:${topic.bgLight}">${topic.icon}</div>
              <div>
                <h3 class="topic-title">${topic.title}</h3>
                <p class="topic-sub">${topic.subtitle}</p>
              </div>
              <span class="topic-level-tag">${LEVEL_LABELS[topic.recommendedLevel]}</span>
            </div>
            <div class="topic-progress-row">
              <div class="topic-progress-labels">
                <span>Tiến độ từ vựng</span>
                <span>${learned} / ${words.length} từ (${pct}%)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%; background:${topic.color}"></div>
              </div>
            </div>
            <div class="topic-card-actions">
              <button type="button" class="btn btn-outline btn-sm" data-preview-topic="${topic.id}">📖 Xem từ</button>
              <button type="button" class="btn btn-primary btn-sm" data-play-topic="${topic.id}">🎮 Chơi ngay</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ===========================
     Topic Modal
     =========================== */
  function openTopicModal(topicId) {
    const topic = DATA.TOPICS.find((t) => t.id === topicId);
    if (!topic) return;
    modalTopicId = topicId;

    document.getElementById('topic-modal-icon').textContent = topic.icon;
    document.getElementById('topic-modal-title').textContent = topic.title;
    document.getElementById('topic-modal-sub').textContent = topic.subtitle;

    const words = DATA.VOCABULARY.filter((v) => v.topicId === topicId);
    document.getElementById('topic-modal-words').innerHTML = words
      .map((w) => {
        const st = classifyWordStatus(w.id);
        const stLabel =
          st === 'mastered' ? 'Thành thạo' : st === 'due' ? 'Cần ôn' : st === 'learning' ? 'Đã xem' : 'Từ mới';
        return `
          <div class="modal-word-item">
            <div>
              <div><strong>${w.en}</strong> <span style="color:var(--text-muted);font-size:0.85rem">${w.ipa}</span> · <span class="vocab-status-dot status-${st}">${stLabel}</span></div>
              <div style="font-size:0.92rem;font-weight:700;color:var(--primary)">${w.vi}</div>
              <div style="font-size:0.82rem;color:var(--text-muted)">“${w.example}”</div>
            </div>
            <button type="button" class="icon-btn" data-speak-text="${w.en.replace(/"/g, '&quot;')}" title="Nghe phát âm">🔊</button>
          </div>
        `;
      })
      .join('');

    document.getElementById('topic-modal').classList.remove('hidden');
  }

  function closeTopicModal() {
    document.getElementById('topic-modal').classList.add('hidden');
  }

  /* ===========================
     Mini-Game Engine
     =========================== */
  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderGameSetup() {
    document.getElementById('game-setup-view').classList.remove('hidden');
    document.getElementById('game-arena-view').classList.add('hidden');
    document.getElementById('game-summary-view').classList.add('hidden');

    const counts = getVocabCounts();
    const selector = document.getElementById('game-topic-selector');
    const options = [
      { id: 'all', icon: '🌈', label: 'Tất cả chủ đề' },
      { id: 'review_due', icon: '🧠', label: `Từ cần ôn (${counts.due})` },
      ...DATA.TOPICS.map((t) => ({ id: t.id, icon: t.icon, label: t.title }))
    ];

    selector.innerHTML = options
      .map(
        (opt) => `
          <button type="button" class="topic-select-pill ${selectedGameTopic === opt.id ? 'selected' : ''}" data-game-topic="${opt.id}">
            <span>${opt.icon}</span>
            <span>${opt.label}</span>
          </button>
        `
      )
      .join('');

    document.querySelectorAll('#game-mode-selector .mode-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.mode === selectedGameMode);
      const radio = card.querySelector('input');
      if (radio) radio.checked = card.dataset.mode === selectedGameMode;
    });
  }

  function getPoolForTopic(topicId) {
    if (topicId === 'all') return DATA.VOCABULARY.slice();
    if (topicId === 'review_due') {
      const due = DATA.VOCABULARY.filter((v) => classifyWordStatus(v.id) === 'due');
      const seen = DATA.VOCABULARY.filter((v) => classifyWordStatus(v.id) === 'learning');
      const combined = [...due, ...seen];
      if (combined.length >= 6) return combined.slice(0, 12);
      const rest = DATA.VOCABULARY.filter((v) => !combined.some((c) => c.id === v.id));
      return [...combined, ...shuffleArray(rest).slice(0, 6 - combined.length)];
    }
    return DATA.VOCABULARY.filter((v) => v.topicId === topicId);
  }

  function buildQuestions(pool, mode) {
    const selectedWords = shuffleArray(pool).slice(0, 6);
    const allVocab = DATA.VOCABULARY;

    return selectedWords.map((word, idx) => {
      let qType = 'en_to_vi';
      if (mode === 'listening') {
        qType = idx % 2 === 0 ? 'listen_en' : 'listen_vi';
      } else if (mode === 'mixed') {
        const types = ['en_to_vi', 'vi_to_en', 'cloze', 'listen_vi'];
        qType = types[idx % types.length];
      }

      const distractors = shuffleArray(allVocab.filter((v) => v.id !== word.id)).slice(0, 3);
      const optionObjects = shuffleArray([word, ...distractors]).map((item) => ({
        vocabId: item.id,
        label: qType === 'en_to_vi' || qType === 'listen_vi' ? item.vi : item.en,
        isCorrect: item.id === word.id
      }));

      return {
        word,
        qType,
        options: optionObjects
      };
    });
  }

  function startGame(customWordsPool) {
    clearInterval(matchTimerInterval);
    const hasCustom = Array.isArray(customWordsPool) && customWordsPool.length > 0;
    const pool = hasCustom ? customWordsPool : getPoolForTopic(selectedGameTopic);

    document.getElementById('game-setup-view').classList.add('hidden');
    document.getElementById('game-summary-view').classList.add('hidden');
    document.getElementById('game-arena-view').classList.remove('hidden');

    if (selectedGameMode === 'match' && !customWordsPool) {
      startSpeedMatchGame(pool);
      return;
    }

    const questions = buildQuestions(pool, selectedGameMode);
    activeGame = {
      type: 'quiz',
      mode: selectedGameMode,
      questions,
      index: 0,
      hearts: 3,
      score: 0,
      baseXp: 0,
      comboBonus: 0,
      speedBonus: 0,
      combo: 0,
      maxCombo: 0,
      correctCount: 0,
      wrongCount: 0,
      wrongWords: [],
      questionStartTs: Date.now(),
      answered: false,
      finished: false
    };

    document.getElementById('quiz-question-card').classList.remove('hidden');
    document.getElementById('match-board-card').classList.add('hidden');
    renderCurrentQuestion();
  }

  function updateArenaHud() {
    if (!activeGame) return;
    const total = activeGame.questions ? activeGame.questions.length : 6;
    const step = activeGame.questions ? Math.min(activeGame.index + 1, total) : activeGame.matchedCount || 0;
    const pct = activeGame.questions
      ? Math.round((activeGame.index / total) * 100)
      : Math.round(((activeGame.matchedCount || 0) / 6) * 100);

    document.getElementById('arena-progress-bar').style.width = `${pct}%`;
    document.getElementById('arena-step-text').textContent = `${step} / ${total}`;
    document.getElementById('arena-hearts').textContent = '❤️'.repeat(Math.max(0, activeGame.hearts)) + '🤍'.repeat(Math.max(0, 3 - activeGame.hearts));
    document.getElementById('arena-score').textContent = activeGame.score;

    const comboEl = document.getElementById('arena-combo');
    if (activeGame.combo >= 2) {
      comboEl.textContent = `🔥 x${activeGame.combo}`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }

    const hintsBtn = document.getElementById('use-hint-btn');
    if (hintsBtn) {
      document.getElementById('arena-hints-left').textContent = state.inventory.hints;
      hintsBtn.disabled = state.inventory.hints <= 0 || activeGame.answered;
    }
  }

  function renderCurrentQuestion() {
    const q = activeGame.questions[activeGame.index];
    const topic = DATA.TOPICS.find((t) => t.id === q.word.topicId);
    activeGame.answered = false;
    activeGame.questionStartTs = Date.now();

    updateArenaHud();

    const typeLabels = {
      en_to_vi: '📘 Dịch Anh → Việt',
      vi_to_en: '✍️ Chọn từ Tiếng Anh',
      cloze: '🧩 Điền từ vào câu',
      listen_en: '🎧 Nghe & chọn từ Tiếng Anh',
      listen_vi: '🎧 Nghe & chọn nghĩa Tiếng Việt'
    };

    document.getElementById('quiz-type-tag').textContent = typeLabels[q.qType];
    document.getElementById('quiz-topic-tag').textContent = `${topic ? topic.icon : '📚'} ${topic ? topic.title : ''}`;

    const promptArea = document.getElementById('quiz-prompt-area');
    if (q.qType === 'en_to_vi') {
      promptArea.innerHTML = `
        <div class="quiz-question-label">Từ hoặc cụm từ này có nghĩa là gì?</div>
        <div class="quiz-main-word">${q.word.en}</div>
        <div class="quiz-ipa">${q.word.ipa} · (${q.word.pos})</div>
        <button type="button" class="audio-play-big" id="prompt-speak-btn">🔊 Nghe phát âm</button>
      `;
      setTimeout(() => speakWord(q.word.en, 0.95), 180);
    } else if (q.qType === 'vi_to_en') {
      promptArea.innerHTML = `
        <div class="quiz-question-label">Chọn từ tiếng Anh phù hợp với nghĩa sau:</div>
        <div class="quiz-main-word" style="color:var(--primary)">“${q.word.vi}”</div>
        <div class="quiz-ipa">Gợi ý ngữ cảnh: ${q.word.exampleVi}</div>
      `;
    } else if (q.qType === 'cloze') {
      promptArea.innerHTML = `
        <div class="quiz-question-label">Điền từ còn thiếu vào chỗ trống:</div>
        <div class="quiz-sentence">${q.word.cloze}</div>
        <div class="quiz-ipa">Nghĩa câu: ${q.word.exampleVi}</div>
      `;
    } else {
      promptArea.innerHTML = `
        <div class="quiz-question-label">${q.qType === 'listen_en' ? 'Nghe và chọn đúng từ tiếng Anh bạn nghe được:' : 'Nghe và chọn nghĩa tiếng Việt tương ứng:'}</div>
        <div>
          <button type="button" class="audio-play-big" id="prompt-speak-btn">🔊 Nghe phát âm</button>
          <button type="button" class="btn btn-outline" id="prompt-speak-slow-btn">🐢 Nghe chậm</button>
        </div>
        <div class="quiz-ipa">Phiên âm gợi ý: ${q.word.ipa}</div>
      `;
      setTimeout(() => speakWord(q.word.en, 0.92), 200);
    }

    const speakBtn = document.getElementById('prompt-speak-btn');
    if (speakBtn) speakBtn.addEventListener('click', () => speakWord(q.word.en, 0.95));
    const slowBtn = document.getElementById('prompt-speak-slow-btn');
    if (slowBtn) slowBtn.addEventListener('click', () => speakWord(q.word.en, 0.72));

    const keys = ['A', 'B', 'C', 'D'];
    const optionsGrid = document.getElementById('quiz-options-grid');
    optionsGrid.innerHTML = q.options
      .map(
        (opt, i) => `
          <button type="button" class="option-btn" data-opt-idx="${i}">
            <span class="option-key">${keys[i]}</span>
            <span>${opt.label}</span>
          </button>
        `
      )
      .join('');

    document.getElementById('quiz-feedback-box').classList.add('hidden');
  }

  function handleOptionClick(optIndex) {
    if (!activeGame || activeGame.answered) return;
    activeGame.answered = true;

    const q = activeGame.questions[activeGame.index];
    const chosen = q.options[optIndex];
    const elapsedSec = (Date.now() - activeGame.questionStartTs) / 1000;
    const buttons = document.querySelectorAll('#quiz-options-grid .option-btn');

    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (q.options[idx].isCorrect) btn.classList.add('correct');
      else if (idx === optIndex && !chosen.isCorrect) btn.classList.add('wrong');
    });

    state.stats.totalAnswered += 1;
    recordWordResult(q.word.id, chosen.isCorrect);

    const feedbackBox = document.getElementById('quiz-feedback-box');
    const feedbackTitle = document.getElementById('feedback-title');
    const feedbackDetail = document.getElementById('feedback-detail');
    feedbackBox.classList.remove('hidden', 'is-correct', 'is-wrong');

    if (chosen.isCorrect) {
      state.stats.totalCorrect += 1;
      activeGame.correctCount += 1;
      activeGame.combo += 1;
      if (activeGame.combo > activeGame.maxCombo) activeGame.maxCombo = activeGame.combo;
      if (activeGame.combo > state.stats.maxComboEver) state.stats.maxComboEver = activeGame.combo;

      const base = 10;
      const comboAdd = (activeGame.combo - 1) * 3;
      const speedAdd = elapsedSec <= 4.5 ? 4 : 0;
      const earned = base + comboAdd + speedAdd;

      activeGame.baseXp += base;
      activeGame.comboBonus += comboAdd;
      activeGame.speedBonus += speedAdd;
      activeGame.score += earned;

      playSfx('correct');
      feedbackBox.classList.add('is-correct');
      const praise = PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
      feedbackTitle.textContent = `${praise} (+${earned} XP${speedAdd > 0 ? ' · Siêu nhanh!' : ''})`;
    } else {
      activeGame.wrongCount += 1;
      activeGame.combo = 0;
      activeGame.hearts -= 1;
      activeGame.wrongWords.push(q.word);

      playSfx('wrong');
      feedbackBox.classList.add('is-wrong');
      feedbackTitle.textContent = 'Chưa chính xác rồi, nhớ lại cùng KietLayLoi.EngJoy nhé!';
    }

    feedbackDetail.innerHTML = `<strong>${q.word.en}</strong> (${q.word.ipa}) = <strong>${q.word.vi}</strong><br/><span style="color:var(--text-muted)">VD: ${q.word.example}</span>`;
    updateArenaHud();
    saveState();

    const nextBtn = document.getElementById('quiz-next-btn');
    nextBtn.textContent = activeGame.hearts <= 0 || activeGame.index + 1 >= activeGame.questions.length ? 'Xem kết quả →' : 'Câu tiếp theo →';
  }

  function useFiftyFiftyHint() {
    if (!activeGame || activeGame.answered || state.inventory.hints <= 0) return;
    const q = activeGame.questions[activeGame.index];
    const buttons = Array.from(document.querySelectorAll('#quiz-options-grid .option-btn'));
    const wrongIndices = q.options
      .map((o, idx) => (!o.isCorrect && !buttons[idx].classList.contains('eliminated') ? idx : -1))
      .filter((idx) => idx !== -1);

    if (wrongIndices.length < 2) return;
    state.inventory.hints -= 1;
    shuffleArray(wrongIndices)
      .slice(0, 2)
      .forEach((idx) => {
        buttons[idx].classList.add('eliminated');
        buttons[idx].disabled = true;
      });

    playSfx('click');
    saveState();
    updateArenaHud();
  }

  function advanceQuizStep() {
    if (!activeGame) return;
    if (activeGame.hearts <= 0 || activeGame.index + 1 >= activeGame.questions.length) {
      finishGame();
    } else {
      activeGame.index += 1;
      renderCurrentQuestion();
    }
  }

  /* --- Speed Match Game --- */
  function startSpeedMatchGame(pool) {
    const pairs = shuffleArray(pool).slice(0, 6);
    activeGame = {
      type: 'match',
      pairs,
      matchedCount: 0,
      hearts: 3,
      score: 0,
      baseXp: 0,
      comboBonus: 0,
      speedBonus: 0,
      combo: 0,
      maxCombo: 0,
      correctCount: 0,
      wrongCount: 0,
      wrongWords: [],
      selectedEn: null,
      selectedVi: null,
      startTime: Date.now(),
      finished: false
    };

    document.getElementById('quiz-question-card').classList.add('hidden');
    document.getElementById('match-board-card').classList.remove('hidden');
    updateArenaHud();

    const enCol = document.getElementById('match-col-en');
    const viCol = document.getElementById('match-col-vi');

    enCol.innerHTML = shuffleArray(pairs)
      .map((w) => `<button type="button" class="match-tile" data-match-side="en" data-id="${w.id}">${w.en}</button>`)
      .join('');
    viCol.innerHTML = shuffleArray(pairs)
      .map((w) => `<button type="button" class="match-tile" data-match-side="vi" data-id="${w.id}">${w.vi}</button>`)
      .join('');

    const timerEl = document.getElementById('match-timer-badge');
    timerEl.textContent = '⏱️ 0s';
    matchTimerInterval = setInterval(() => {
      if (!activeGame || activeGame.finished) return;
      const sec = Math.floor((Date.now() - activeGame.startTime) / 1000);
      timerEl.textContent = `⏱️ ${sec}s`;
    }, 500);
  }

  function handleMatchTileClick(btn) {
    if (!activeGame || activeGame.type !== 'match' || btn.classList.contains('matched')) return;
    const side = btn.dataset.matchSide;
    const id = btn.dataset.id;

    if (side === 'en') {
      document.querySelectorAll('#match-col-en .match-tile').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      activeGame.selectedEn = { id, btn };
      speakWord(btn.textContent, 0.98);
    } else {
      document.querySelectorAll('#match-col-vi .match-tile').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      activeGame.selectedVi = { id, btn };
    }

    if (activeGame.selectedEn && activeGame.selectedVi) {
      const enSel = activeGame.selectedEn;
      const viSel = activeGame.selectedVi;
      activeGame.selectedEn = null;
      activeGame.selectedVi = null;

      state.stats.totalAnswered += 1;

      if (enSel.id === viSel.id) {
        enSel.btn.classList.remove('selected');
        viSel.btn.classList.remove('selected');
        enSel.btn.classList.add('matched');
        viSel.btn.classList.add('matched');
        enSel.btn.disabled = true;
        viSel.btn.disabled = true;

        activeGame.matchedCount += 1;
        activeGame.correctCount += 1;
        activeGame.combo += 1;
        if (activeGame.combo > activeGame.maxCombo) activeGame.maxCombo = activeGame.combo;
        if (activeGame.combo > state.stats.maxComboEver) state.stats.maxComboEver = activeGame.combo;

        const pts = 10 + (activeGame.combo - 1) * 3;
        activeGame.baseXp += 10;
        activeGame.comboBonus += (activeGame.combo - 1) * 3;
        activeGame.score += pts;

        state.stats.totalCorrect += 1;
        recordWordResult(enSel.id, true);
        playSfx('correct');
        updateArenaHud();

        if (activeGame.matchedCount >= activeGame.pairs.length) {
          const sec = (Date.now() - activeGame.startTime) / 1000;
          if (sec <= 28) activeGame.speedBonus = 20;
          else if (sec <= 45) activeGame.speedBonus = 10;
          finishGame();
        }
      } else {
        activeGame.wrongCount += 1;
        activeGame.combo = 0;
        activeGame.hearts -= 1;
        const word = DATA.VOCABULARY.find((v) => v.id === enSel.id);
        if (word && !activeGame.wrongWords.some((w) => w.id === word.id)) {
          activeGame.wrongWords.push(word);
        }
        recordWordResult(enSel.id, false);
        playSfx('wrong');

        enSel.btn.classList.remove('selected');
        viSel.btn.classList.remove('selected');
        enSel.btn.classList.add('shake');
        viSel.btn.classList.add('shake');
        setTimeout(() => {
          enSel.btn.classList.remove('shake');
          viSel.btn.classList.remove('shake');
        }, 380);

        updateArenaHud();
        if (activeGame.hearts <= 0) {
          finishGame();
        }
      }
      saveState();
    }
  }

  function finishGame() {
    clearInterval(matchTimerInterval);
    if (!activeGame) return;
    activeGame.finished = true;

    const completedAll = activeGame.hearts > 0;
    const completionBonus = completedAll ? 20 : 5;
    const perfectBonus = completedAll && activeGame.wrongCount === 0 ? 15 : 0;
    const totalXp = activeGame.baseXp + activeGame.comboBonus + activeGame.speedBonus + completionBonus + perfectBonus;
    const coinsEarned = Math.max(8, Math.round(totalXp / 3));

    state.stats.totalQuizzes += 1;
    const newlyUnlocked = awardXpAndCoins(totalXp, coinsEarned);

    playSfx('win');
    if (completedAll) launchConfetti();

    document.getElementById('game-arena-view').classList.add('hidden');
    document.getElementById('game-summary-view').classList.remove('hidden');

    const totalAttempts = activeGame.correctCount + activeGame.wrongCount;
    const accuracy = totalAttempts > 0 ? Math.round((activeGame.correctCount / totalAttempts) * 100) : 0;

    document.getElementById('summary-mascot').textContent = completedAll ? (perfectBonus ? '🏆' : '🎉') : '💪';
    document.getElementById('summary-heading').textContent =
      perfectBonus > 0 ? 'Xuất sắc tuyệt đối!' : completedAll ? 'Hoàn thành siêu đỉnh!' : 'Cố lên! Thêm chút nữa thôi!';
    document.getElementById('summary-subheading').textContent = completedAll
      ? 'Bạn vừa ghi thêm điểm vào bảng xếp hạng và củng cố trí nhớ.'
      : 'Những từ vừa sai đã được lưu vào mục Ôn bài cũ để bạn luyện lại.';

    document.getElementById('sum-total-xp').textContent = `+${totalXp} XP`;
    document.getElementById('sum-coins').textContent = `+${coinsEarned} 🪙`;
    document.getElementById('sum-accuracy').textContent = `${accuracy}%`;
    document.getElementById('sum-max-combo').textContent = `🔥 x${Math.max(1, activeGame.maxCombo)}`;

    document.getElementById('score-breakdown').innerHTML = `
      <div class="breakdown-row"><span>Điểm câu trả lời đúng</span><strong>+${activeGame.baseXp} XP</strong></div>
      <div class="breakdown-row"><span>Thưởng chuỗi Combo Streak</span><strong>+${activeGame.comboBonus} XP</strong></div>
      <div class="breakdown-row"><span>Thưởng phản xạ nhanh</span><strong>+${activeGame.speedBonus} XP</strong></div>
      <div class="breakdown-row"><span>Thưởng hoàn thành vòng chơi</span><strong>+${completionBonus + perfectBonus} XP</strong></div>
    `;

    const badgesBox = document.getElementById('summary-new-badges');
    if (newlyUnlocked.length > 0) {
      badgesBox.classList.remove('hidden');
      badgesBox.innerHTML = `<strong>🎖️ Huy hiệu mới mở khóa:</strong> ${newlyUnlocked.map((b) => `${b.icon} ${b.name}`).join(' · ')}`;
    } else {
      badgesBox.classList.add('hidden');
    }

    const reviewMistakesBtn = document.getElementById('review-mistakes-btn');
    if (activeGame.wrongWords.length > 0) {
      reviewMistakesBtn.classList.remove('hidden');
    } else {
      reviewMistakesBtn.classList.add('hidden');
    }
  }

  /* ===========================
     AI Speaking Partner & Mic
     =========================== */
  function getActiveScenario() {
    return (
      DATA.SPEAKING_SCENARIOS.find((s) => s.id === speakState.scenarioId) ||
      DATA.SPEAKING_SCENARIOS[0]
    );
  }

  function startSpeakScenario(scenarioId, autoSpeakOpening) {
    if (scenarioId) speakState.scenarioId = scenarioId;
    const sc = getActiveScenario();
    speakState.turnIndex = 0;
    speakState.messages = [
      {
        role: 'ai',
        text: sc.opening.en,
        vi: sc.opening.vi,
        showVi: false
      }
    ];
    speakState.hints = sc.opening.hints.slice();

    const tipBox = document.getElementById('speak-coach-tip');
    if (tipBox) tipBox.classList.add('hidden');

    renderSpeakArena();
    if (autoSpeakOpening && state.aiChat.autoVoice) {
      speakWord(sc.opening.en, 0.94);
    }
  }

  function renderSpeakTab() {
    const listEl = document.getElementById('speak-scenario-list');
    if (listEl) {
      listEl.innerHTML = DATA.SPEAKING_SCENARIOS.map(
        (sc) => `
          <button type="button" class="scenario-btn ${sc.id === speakState.scenarioId ? 'active' : ''}" data-scenario-id="${sc.id}">
            <span class="scenario-ico">${sc.icon}</span>
            <div>
              <span class="scenario-name">${sc.title}</span>
              <span class="scenario-desc">${sc.desc}</span>
            </div>
          </button>
        `
      ).join('');
    }

    document.getElementById('speak-total-turns').textContent = state.stats.speakTurns || 0;
    document.getElementById('speak-auto-voice-chk').checked = Boolean(state.aiChat.autoVoice);
    document.getElementById('gemini-key-input').value = state.aiChat.geminiApiKey || '';
    updateAiEngineStatusText();
    updateMicSupportStatus();

    if (!speakState.messages.length) {
      startSpeakScenario(speakState.scenarioId, false);
    } else {
      renderSpeakArena();
    }
  }

  function updateAiEngineStatusText() {
    const el = document.getElementById('ai-engine-status');
    if (!el) return;
    el.textContent = state.aiChat.geminiApiKey
      ? 'Chế độ hiện tại: Gemini AI Trực Tiếp ✨ (Tự động dự phòng AI nội bộ nếu mất mạng)'
      : 'Chế độ hiện tại: AI Roleplay Thông Minh (Sẵn sàng không cần key)';
  }

  function updateMicSupportStatus() {
    const noteEl = document.getElementById('mic-support-note');
    const copyBtn = document.getElementById('copy-app-url-btn');
    const micBtn = document.getElementById('mic-record-btn');
    if (micBtn) micBtn.disabled = false;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const hasGetUserMedia = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

    if (SpeechRec && speakState.mode !== 'recorder') {
      if (noteEl) {
        noteEl.textContent =
          '🎙️ Sẵn sàng nhận diện giọng nói tiếng Anh. Nhấn nút Micro để nói (nếu không nhận chữ, app tự chuyển sang Ghi âm).';
      }
      if (copyBtn) copyBtn.classList.add('hidden');
      return;
    }

    if (hasGetUserMedia) {
      if (noteEl) {
        noteEl.textContent = state.aiChat.geminiApiKey
          ? '🎙️ Đang dùng chế độ Ghi âm Micro + Gemini AI nghe trực tiếp giọng nói của bạn.'
          : '🎙️ Trình duyệt hiện tại không bật nhận diện giọng nói Google — bấm Micro để ghi âm nghe lại phát âm, hoặc dán Gemini API Key / mở bằng Chrome-Safari.';
      }
      if (copyBtn) copyBtn.classList.remove('hidden');
      return;
    }

    if (noteEl) {
      noteEl.textContent =
        '⚠️ Không tìm thấy quyền truy cập Micro trong khung trình duyệt này. Hãy bấm "Copy link mở Chrome/Safari" hoặc gõ câu tiếng Anh ở ô bên cạnh.';
    }
    if (copyBtn) copyBtn.classList.remove('hidden');
  }

  function renderSpeakArena() {
    const sc = getActiveScenario();
    document.getElementById('speak-partner-avatar').textContent = sc.roleAvatar;
    document.getElementById('speak-partner-name').textContent = sc.roleName;
    document.getElementById('speak-scenario-title').textContent = sc.title;
    document.getElementById('speak-total-turns').textContent = state.stats.speakTurns || 0;

    const logEl = document.getElementById('speak-chat-log');
    logEl.innerHTML = speakState.messages
      .map((msg, idx) => {
        if (msg.role === 'ai') {
          return `
            <div class="chat-msg ai">
              <div class="chat-msg-text">${escapeHtml(msg.text)}</div>
              ${msg.showVi && msg.vi ? `<div class="chat-msg-vi">${escapeHtml(msg.vi)}</div>` : ''}
              <div class="chat-msg-actions">
                <button type="button" class="chat-mini-btn" data-chat-speak="${idx}" data-rate="0.95">🔊 Nghe lại</button>
                <button type="button" class="chat-mini-btn" data-chat-speak="${idx}" data-rate="0.72">🐢 Nghe chậm</button>
                ${msg.vi ? `<button type="button" class="chat-mini-btn" data-chat-toggle-vi="${idx}">${msg.showVi ? '🙈 Ẩn dịch' : '👁️ Dịch Việt'}</button>` : ''}
              </div>
            </div>
          `;
        }
        return `
          <div class="chat-msg user">
            <div class="chat-msg-text">${escapeHtml(msg.text)}</div>
            ${msg.audioUrl ? `<audio controls class="chat-audio-player" src="${msg.audioUrl}"></audio>` : ''}
            <div class="chat-user-meta">${msg.viaMic ? '🎙️ Nói qua Micro' : '⌨️ Nhập văn bản'} · ${escapeHtml(msg.meta || '')}</div>
          </div>
        `;
      })
      .join('');
    logEl.scrollTop = logEl.scrollHeight;

    const hintsEl = document.getElementById('speak-hints-row');
    hintsEl.innerHTML = (speakState.hints || [])
      .map(
        (h, i) => `
          <div class="hint-speech-chip">
            <span>${escapeHtml(h)}</span>
            <button type="button" data-hint-speak="${i}" title="Nghe mẫu">🔊</button>
            <button type="button" data-hint-use="${i}" title="Chọn câu này để trả lời">➤</button>
          </div>
        `
      )
      .join('');
  }

  function evaluateSpokenEnglish(text) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lower = text.toLowerCase();
    const politeRegex = /\b(please|thank|thanks|could|would|excuse|sure|appreciate|because|prefer)\b/;
    let xp = 8;
    if (words.length >= 6) xp += 4;
    if (politeRegex.test(lower)) xp += 3;

    let feedback = '';
    if (words.length <= 2) {
      feedback = `Đã nhận diện ${words.length} từ! Lần tới thử nói trọn vẹn cả câu để ghi tối đa 15 XP nhé.`;
    } else if (politeRegex.test(lower)) {
      feedback = `Phản xạ rất tự nhiên (${words.length} từ, có cấu trúc lịch sự)!`;
    } else {
      feedback = `Rất tốt (${words.length} từ)! Mẹo: thêm từ nối hoặc "please / because..." để câu mượt hơn.`;
    }

    return { xp, coins: 3, feedback, wordCount: words.length };
  }

  function getLocalAiResponse(userText) {
    const sc = getActiveScenario();
    const lower = userText.toLowerCase();
    const turns = sc.turns || [];

    if (speakState.turnIndex < turns.length) {
      const turn = turns[speakState.turnIndex];
      speakState.turnIndex += 1;

      let chosen = turn.fallback;
      if (Array.isArray(turn.branches)) {
        const hit = turn.branches.find((b) => b.match.some((kw) => lower.includes(kw)));
        if (hit) chosen = hit;
      }

      return {
        replyEn: chosen.en,
        replyVi: chosen.vi,
        coachTipVi: turn.upgradeTip || 'Tuyệt lắm! Bạn hãy tiếp tục giữ nhịp nói rõ ràng nhé.',
        hints: turn.hints || sc.opening.hints
      };
    }

    // Extended natural wrap-up & follow-up if user keeps talking beyond script turns
    return {
      replyEn: `That sounds really great! You handled the "${sc.title}" conversation very naturally. Would you like to add anything else, or try another scenario?`,
      replyVi: `Nghe tuyệt lắm! Bạn vừa xử lý đoạn hội thoại "${sc.title}" rất tự nhiên. Bạn muốn nói thêm điều gì nữa không, hay thử tình huống mới nhé?`,
      coachTipVi: '🎉 Xuất sắc! Bạn đã hoàn thành trọn vẹn tình huống này. Có thể nói tiếp tự do hoặc chọn tình huống khác bên trái.',
      hints: [
        'Thank you! That was very helpful.',
        'Can we practice one more question?',
        'I feel much more confident speaking English now!'
      ]
    };
  }

  async function callGeminiSpeakingCoach(userText) {
    const sc = getActiveScenario();
    const historySnippet = speakState.messages
      .slice(-6)
      .map((m) => `${m.role === 'ai' ? sc.roleName : 'Learner'}: ${m.text}`)
      .join('\n');

    const prompt = [
      `You are ${sc.roleName}, roleplaying "${sc.title}" with a Vietnamese English learner (level: ${state.user.level}, goal: ${state.user.personalGoal}).`,
      `Respond naturally in 1-2 short spoken English sentences, plus a Vietnamese translation, a brief Vietnamese speaking tip, and 2 short suggested English replies.`,
      `Return ONLY valid JSON with keys: replyEn, replyVi, coachTipVi, hints (array of 2 strings).`,
      `Recent chat:\n${historySnippet}\nLearner just said: "${userText}"`
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(state.aiChat.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!res.ok) throw new Error('Gemini API request failed');
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    if (!parsed.replyEn) throw new Error('Invalid AI payload');
    return parsed;
  }

  async function submitUserSpeech(rawText, viaMic) {
    const text = (rawText || '').trim();
    if (!text || speakState.isBusy) return;
    speakState.isBusy = true;

    const evalResult = evaluateSpokenEnglish(text);
    state.stats.speakTurns = (state.stats.speakTurns || 0) + 1;

    speakState.messages.push({
      role: 'user',
      text,
      viaMic: Boolean(viaMic),
      meta: `+${evalResult.xp} XP · +${evalResult.coins} 🪙`
    });
    renderSpeakArena();

    let aiReply;
    if (state.aiChat.geminiApiKey) {
      try {
        aiReply = await callGeminiSpeakingCoach(text);
      } catch (e) {
        aiReply = getLocalAiResponse(text);
        showToast('Không gọi được Gemini API, đã tự động dùng AI Roleplay nội bộ.', 'info');
      }
    } else {
      aiReply = getLocalAiResponse(text);
    }

    speakState.messages.push({
      role: 'ai',
      text: aiReply.replyEn,
      vi: aiReply.replyVi || '',
      showVi: false
    });
    speakState.hints = Array.isArray(aiReply.hints) && aiReply.hints.length ? aiReply.hints : [];

    const tipBox = document.getElementById('speak-coach-tip');
    tipBox.classList.remove('hidden');
    tipBox.innerHTML = `<strong>🤖 Góp ý cho bạn (+${evalResult.xp} XP):</strong> ${escapeHtml(evalResult.feedback)}<br/><span style="color:var(--text-muted)">${escapeHtml(aiReply.coachTipVi || '')}</span>`;

    playSfx('correct');
    awardXpAndCoins(evalResult.xp, evalResult.coins);
    renderSpeakArena();

    if (state.aiChat.autoVoice) {
      speakWord(aiReply.replyEn, 0.94);
    }
    speakState.isBusy = false;
  }

  function setMicRecordingUi(recording, liveText) {
    speakState.isRecording = recording;
    const btn = document.getElementById('mic-record-btn');
    const label = document.getElementById('mic-btn-label');
    const liveBox = document.getElementById('mic-live-box');
    const liveTextEl = document.getElementById('mic-live-text');
    const volBar = document.getElementById('mic-volume-bar');

    if (btn) btn.classList.toggle('recording', recording);
    if (label) label.textContent = recording ? 'Đang nghe... (Nhấn để dừng & gửi)' : 'Nhấn để nói tiếng Anh';
    if (liveBox) liveBox.classList.toggle('hidden', !recording);
    if (liveTextEl && liveText) liveTextEl.textContent = liveText;
    if (!recording && volBar) volBar.style.width = '10%';
  }

  function stopMicStreamAndMeter() {
    if (speakState.volumeRaf) {
      cancelAnimationFrame(speakState.volumeRaf);
      speakState.volumeRaf = null;
    }
    if (speakState.volumeCtx) {
      try {
        speakState.volumeCtx.close();
      } catch (e) {
        // Ignore
      }
      speakState.volumeCtx = null;
    }
    if (speakState.mediaStream) {
      speakState.mediaStream.getTracks().forEach((t) => t.stop());
      speakState.mediaStream = null;
    }
  }

  function startVolumeMeter(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      speakState.volumeCtx = ctx;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const bar = document.getElementById('mic-volume-bar');

      const tick = () => {
        if (!speakState.isRecording) return;
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const avg = sum / buf.length;
        const pct = Math.min(100, Math.max(10, Math.round(avg * 2.2)));
        if (bar) bar.style.width = `${pct}%`;
        speakState.volumeRaf = requestAnimationFrame(tick);
      };
      speakState.volumeRaf = requestAnimationFrame(tick);
    } catch (e) {
      // Ignore audio visualizer errors
    }
  }

  async function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function callGeminiAudioSpeakingCoach(audioBlob) {
    const sc = getActiveScenario();
    const historySnippet = speakState.messages
      .slice(-6)
      .map((m) => `${m.role === 'ai' ? sc.roleName : 'Learner'}: ${m.text}`)
      .join('\n');

    const base64Audio = await blobToBase64(audioBlob);
    const mimeType = (audioBlob.type || 'audio/webm').split(';')[0];

    const prompt = [
      `You are ${sc.roleName}, roleplaying "${sc.title}" with a Vietnamese English learner (level: ${state.user.level}, goal: ${state.user.personalGoal}).`,
      `Listen to the learner's English audio recording. Transcribe accurately what they said into "transcriptEn".`,
      `Then reply naturally in 1-2 short spoken English sentences ("replyEn"), Vietnamese translation ("replyVi"), brief Vietnamese pronunciation/speaking tip ("coachTipVi"), and 2 short suggested next English replies ("hints").`,
      `Return ONLY valid JSON with keys: transcriptEn, replyEn, replyVi, coachTipVi, hints.`,
      `Recent chat:\n${historySnippet}`
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(state.aiChat.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: base64Audio } }
            ]
          }
        ],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!res.ok) throw new Error('Gemini audio API failed');
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    if (!parsed.replyEn) throw new Error('Invalid AI audio payload');
    return parsed;
  }

  async function handleRecordedAudioBlob(audioBlob) {
    const audioUrl = URL.createObjectURL(audioBlob);

    if (state.aiChat.geminiApiKey) {
      speakState.isBusy = true;
      showToast('🤖 Đang gửi giọng nói của bạn cho Gemini AI nghe...', 'info');
      try {
        const aiReply = await callGeminiAudioSpeakingCoach(audioBlob);
        const transcript = (aiReply.transcriptEn || '(Bản ghi âm giọng nói)').trim();
        const evalResult = evaluateSpokenEnglish(transcript);
        state.stats.speakTurns = (state.stats.speakTurns || 0) + 1;

        speakState.messages.push({
          role: 'user',
          text: transcript,
          audioUrl,
          viaMic: true,
          meta: `+${evalResult.xp} XP · +${evalResult.coins} 🪙`
        });
        speakState.messages.push({
          role: 'ai',
          text: aiReply.replyEn,
          vi: aiReply.replyVi || '',
          showVi: false
        });
        speakState.hints = Array.isArray(aiReply.hints) ? aiReply.hints : [];

        const tipBox = document.getElementById('speak-coach-tip');
        tipBox.classList.remove('hidden');
        tipBox.innerHTML = `<strong>🤖 Góp ý cho bạn (+${evalResult.xp} XP):</strong> ${escapeHtml(evalResult.feedback)}<br/><span style="color:var(--text-muted)">${escapeHtml(aiReply.coachTipVi || '')}</span>`;

        playSfx('correct');
        awardXpAndCoins(evalResult.xp, evalResult.coins);
        renderSpeakArena();
        if (state.aiChat.autoVoice) speakWord(aiReply.replyEn, 0.94);
        speakState.isBusy = false;
        return;
      } catch (e) {
        speakState.isBusy = false;
        showToast('Không phân tích được audio qua Gemini API, bạn có thể nghe lại bản ghi âm bên dưới.', 'info');
      }
    }

    // Local fallback when SpeechRecognition is blocked & no Gemini API key:
    // Save real audio clip so user can hear their pronunciation & keep practicing!
    state.stats.speakTurns = (state.stats.speakTurns || 0) + 1;
    speakState.messages.push({
      role: 'user',
      text: '🎙️ Bản ghi âm giọng nói của bạn (bấm ▶ để tự nghe lại phát âm)',
      audioUrl,
      viaMic: true,
      meta: '+6 XP · +2 🪙'
    });
    const tipBox = document.getElementById('speak-coach-tip');
    tipBox.classList.remove('hidden');
    tipBox.innerHTML =
      '<strong>🎙️ Micro đã thu âm thành công!</strong> Vì trình duyệt này chưa bật dịch vụ đổi giọng nói thành chữ của Google, bạn hãy bấm <strong>▶</strong> để nghe lại giọng mình, rồi bấm nút <strong>➤</strong> ở câu gợi ý bên dưới (hoặc dán Gemini API Key để AI nghe trực tiếp file ghi âm nhé!).';
    awardXpAndCoins(6, 2);
    renderSpeakArena();
  }

  async function startMediaAudioRecorder() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt không cho phép truy cập Micro. Hãy bấm "Copy link mở Chrome/Safari" hoặc gõ câu tiếng Anh nhé!', 'info');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      speakState.mediaStream = stream;
      speakState.audioChunks = [];

      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const supportedType = typeof MediaRecorder !== 'undefined'
        ? candidates.find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t))
        : '';
      const recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
      speakState.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) speakState.audioChunks.push(ev.data);
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(speakState.audioChunks, { type: mime });
        speakState.mediaRecorder = null;
        stopMicStreamAndMeter();
        setMicRecordingUi(false);
        if (blob.size > 400) {
          handleRecordedAudioBlob(blob);
        } else {
          showToast('Đoạn ghi âm quá ngắn, bạn thử nói lại dài hơn 1 giây nhé!', 'info');
        }
      };

      setMicRecordingUi(true, '🎙️ Đang thu âm giọng nói từ Micro... Hãy nói tiếng Anh rồi nhấn Dừng!');
      startVolumeMeter(stream);
      recorder.start();
    } catch (err) {
      stopMicStreamAndMeter();
      setMicRecordingUi(false);
      if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        showToast('Chưa có quyền Micro! Trên Mac: kiểm tra Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Micrô, và cho phép trình duyệt.', 'info');
      } else {
        showToast('Không mở được Micro trên thiết bị này. Bạn hãy thử mở link trong Chrome/Safari hoặc dùng ô gõ chữ nhé!', 'info');
      }
    }
  }

  function toggleMicrophoneSpeech() {
    // Stop active MediaRecorder or SpeechRecognition if already recording
    if (speakState.isRecording) {
      if (speakState.mediaRecorder && speakState.mediaRecorder.state !== 'inactive') {
        try {
          speakState.mediaRecorder.stop();
        } catch (e) {
          stopMicStreamAndMeter();
          setMicRecordingUi(false);
        }
        return;
      }
      if (speakState.recognition) {
        try {
          speakState.recognition.stop();
        } catch (e) {
          setMicRecordingUi(false);
        }
        return;
      }
    }

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // Ignore
      }
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec || speakState.mode === 'recorder') {
      startMediaAudioRecorder();
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    speakState.recognition = rec;
    speakState.finalTranscript = '';
    speakState.latestTranscript = '';
    setMicRecordingUi(true, 'Đang lắng nghe... Hãy nói tiếng Anh vào micro nhé!');

    rec.onresult = (event) => {
      let interim = '';
      let finalTxt = '';
      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTxt += piece + ' ';
        else interim += piece;
      }
      if (finalTxt.trim()) speakState.finalTranscript = finalTxt.trim();
      const preview = (finalTxt + interim).trim();
      if (preview) {
        speakState.latestTranscript = preview;
        setMicRecordingUi(true, `Bạn đang nói: “${preview}”`);
      }
    };

    rec.onerror = (event) => {
      const errCode = event.error;
      setMicRecordingUi(false);
      speakState.recognition = null;

      if (errCode === 'network' || errCode === 'service-not-allowed' || errCode === 'language-not-supported') {
        speakState.mode = 'recorder';
        updateMicSupportStatus();
        showToast('Trình duyệt không kết nối được nhận diện giọng nói tự động — đang chuyển sang Ghi âm Micro trực tiếp!', 'info');
        startMediaAudioRecorder();
        return;
      }

      const errMap = {
        'not-allowed': 'Bạn chưa cấp quyền Microphone! Hãy cho phép Micro trong trình duyệt hoặc trong Cài đặt Mac → Micrô.',
        'no-speech': 'Chưa nghe rõ giọng nói, bạn thử nói gần micro hơn một chút nhé!',
        'audio-capture': 'Không tìm thấy microphone trên máy tính của bạn.'
      };
      showToast(errMap[errCode] || `Lỗi micro (${errCode}). Đang chuyển sang chế độ Ghi âm hoặc gõ chữ.`, 'info');
    };

    rec.onend = () => {
      const captured = (speakState.finalTranscript || speakState.latestTranscript || '').trim();
      setMicRecordingUi(false);
      speakState.recognition = null;
      if (captured) {
        submitUserSpeech(captured, true);
      }
    };

    try {
      rec.start();
    } catch (e) {
      speakState.mode = 'recorder';
      updateMicSupportStatus();
      startMediaAudioRecorder();
    }
  }

  async function testMicrophoneAccess() {
    const noteEl = document.getElementById('mic-support-note');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Trình duyệt này không hỗ trợ API Micro (getUserMedia). Hãy mở trên Chrome hoặc Safari!', 'info');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const track = stream.getAudioTracks()[0];
      const micName = track?.label || 'Microphone mặc định';
      stream.getTracks().forEach((t) => t.stop());
      if (noteEl) {
        noteEl.textContent = `✅ Đã kết nối thành công với Micro: "${micName}". Bạn có thể bấm nút Micro để nói ngay!`;
      }
      showToast(`✅ Micro hoạt động tốt (${micName})!`, 'success');
    } catch (err) {
      if (noteEl) {
        noteEl.textContent = '❌ Không truy cập được Micro: hãy kiểm tra quyền Micrô của trình duyệt trong Cài đặt máy tính.';
      }
      showToast('Không truy cập được Micro. Hãy cấp quyền Micro rồi thử lại!', 'info');
    }
  }

  /* ===========================
     Tab 3: Review Old Lessons
     =========================== */
  function buildFlashcardDeck() {
    const filter = document.getElementById('review-deck-filter')?.value || 'due';
    let list = [];
    if (filter === 'due') {
      list = DATA.VOCABULARY.filter((v) => {
        const st = classifyWordStatus(v.id);
        return st === 'due' || st === 'learning';
      });
    } else if (filter === 'mistakes') {
      list = DATA.VOCABULARY.filter((v) => (state.vocabProgress[v.id]?.wrongCount || 0) > 0);
    } else {
      list = DATA.VOCABULARY.filter((v) => classifyWordStatus(v.id) !== 'new');
    }

    flashcardState.deck = list;
    flashcardState.index = 0;
    flashcardState.flipped = false;
  }

  function renderReviewTab() {
    const counts = getVocabCounts();
    document.getElementById('rev-due-num').textContent = counts.due;
    document.getElementById('rev-learning-num').textContent = counts.learning;
    document.getElementById('rev-mastered-num').textContent = counts.mastered;

    buildFlashcardDeck();
    renderFlashcardStage();
    renderLearnedVocabList();
  }

  function renderFlashcardStage() {
    const stage = document.getElementById('flashcard-stage');
    const counter = document.getElementById('deck-counter');
    const deck = flashcardState.deck;

    if (!deck.length) {
      counter.textContent = '0 / 0';
      stage.innerHTML = `
        <div style="text-align:center;padding:22px 10px">
          <div style="font-size:3rem;margin-bottom:8px">✨</div>
          <h3>Chưa có từ nào trong bộ thẻ này!</h3>
          <p class="section-sub" style="margin-bottom:16px">Hãy chơi một vòng Mini-game để hệ thống ghi nhận từ vựng cần ôn cho bạn, hoặc nạp nhanh 6 từ mẫu để lật thẻ ngay.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="btn btn-primary" id="rev-go-play-btn">🎮 Chơi Mini-game ngay</button>
            <button type="button" class="btn btn-outline" id="rev-seed-sample-btn">📇 Luyện thử 6 từ gợi ý</button>
          </div>
        </div>
      `;
      document.getElementById('rev-go-play-btn')?.addEventListener('click', () => switchTab('play'));
      document.getElementById('rev-seed-sample-btn')?.addEventListener('click', () => {
        flashcardState.deck = shuffleArray(DATA.VOCABULARY).slice(0, 6);
        flashcardState.index = 0;
        flashcardState.flipped = false;
        renderFlashcardStage();
      });
      return;
    }

    if (flashcardState.index >= deck.length) flashcardState.index = 0;
    const word = deck[flashcardState.index];
    const topic = DATA.TOPICS.find((t) => t.id === word.topicId);
    counter.textContent = `${flashcardState.index + 1} / ${deck.length}`;

    stage.innerHTML = `
      <div class="flip-card-wrap ${flashcardState.flipped ? 'flipped' : ''}" id="active-flashcard">
        <div class="flip-card-inner">
          <div class="flip-face flip-front">
            <span class="quiz-type-tag">${topic ? `${topic.icon} ${topic.title}` : ''}</span>
            <div class="fc-word">${word.en}</div>
            <div class="fc-ipa">${word.ipa} · (${word.pos})</div>
            <button type="button" class="btn btn-outline btn-sm" id="fc-speak-btn">🔊 Nghe phát âm</button>
            <div class="fc-hint">Chạm vào thẻ để lật xem nghĩa tiếng Việt ↻</div>
          </div>
          <div class="flip-face flip-back">
            <div class="fc-meaning">${word.vi}</div>
            <div class="fc-example">“${word.example}”</div>
            <div class="fc-example-vi">${word.exampleVi}</div>
            <div class="fc-hint">Đánh giá mức độ ghi nhớ bên dưới để lên lịch ôn thông minh</div>
          </div>
        </div>
      </div>

      <div class="fc-rate-row">
        <button type="button" class="btn btn-danger-outline" data-fc-rate="forgot">😅 Quên mất</button>
        <button type="button" class="btn btn-outline" data-fc-rate="almost">🤔 Hơi nhớ (+4 XP)</button>
        <button type="button" class="btn btn-secondary" data-fc-rate="easy">💪 Nhớ chắc! (+6 XP)</button>
      </div>
    `;

    document.getElementById('active-flashcard').addEventListener('click', (e) => {
      if (e.target.closest('#fc-speak-btn')) return;
      flashcardState.flipped = !flashcardState.flipped;
      document.getElementById('active-flashcard').classList.toggle('flipped', flashcardState.flipped);
    });

    document.getElementById('fc-speak-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      speakWord(word.en, 0.92);
    });

    stage.querySelectorAll('[data-fc-rate]').forEach((btn) => {
      btn.addEventListener('click', () => rateFlashcard(word, btn.dataset.fcRate));
    });
  }

  function rateFlashcard(word, rating) {
    const now = Date.now();
    const cur = state.vocabProgress[word.id] || {
      seenCount: 0,
      correctCount: 0,
      wrongCount: 0,
      streak: 0,
      status: 'learning',
      lastReviewedAt: 0,
      nextReviewAt: 0
    };
    cur.seenCount += 1;
    cur.lastReviewedAt = now;
    state.stats.reviewCount += 1;

    let xpGain = 2;
    if (rating === 'forgot') {
      cur.wrongCount += 1;
      cur.streak = 0;
      cur.status = 'due';
      cur.nextReviewAt = now + 5 * 60 * 1000;
      playSfx('click');
    } else if (rating === 'almost') {
      cur.correctCount += 1;
      cur.streak = Math.max(1, cur.streak);
      cur.status = 'learning';
      cur.nextReviewAt = now + 12 * 60 * 60 * 1000;
      xpGain = 4;
      playSfx('correct');
    } else {
      cur.correctCount += 1;
      cur.streak += 1;
      cur.status = cur.streak >= 3 ? 'mastered' : 'learning';
      cur.nextReviewAt = now + 3 * 24 * 60 * 60 * 1000;
      xpGain = 6;
      playSfx('correct');
    }

    state.vocabProgress[word.id] = cur;
    awardXpAndCoins(xpGain, 2);

    flashcardState.index = (flashcardState.index + 1) % flashcardState.deck.length;
    flashcardState.flipped = false;
    renderFlashcardStage();

    const counts = getVocabCounts();
    document.getElementById('rev-due-num').textContent = counts.due;
    document.getElementById('rev-learning-num').textContent = counts.learning;
    document.getElementById('rev-mastered-num').textContent = counts.mastered;
    renderLearnedVocabList();
  }

  function renderLearnedVocabList() {
    const select = document.getElementById('vocab-list-topic-filter');
    if (select && select.options.length <= 1) {
      DATA.TOPICS.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = `${t.icon} ${t.title}`;
        select.appendChild(opt);
      });
    }

    const filterTopic = select ? select.value : 'all';
    const items = DATA.VOCABULARY.filter((v) => {
      const seen = classifyWordStatus(v.id) !== 'new';
      const topicMatch = filterTopic === 'all' || v.topicId === filterTopic;
      return seen && topicMatch;
    });

    const container = document.getElementById('learned-vocab-list');
    if (!items.length) {
      container.innerHTML = `<p class="section-sub">Chưa có từ vựng nào được ghi nhận ở bộ lọc này. Hãy chơi Mini-game để lấp đầy sổ tay nhé!</p>`;
      return;
    }

    container.innerHTML = items
      .map((w) => {
        const st = classifyWordStatus(w.id);
        const stLabel = st === 'mastered' ? 'Thành thạo' : st === 'due' ? 'Cần ôn gấp' : 'Đang nhớ';
        return `
          <div class="vocab-row-card">
            <div>
              <div><strong>${w.en}</strong> <span style="font-size:0.8rem;color:var(--text-muted)">${w.ipa}</span></div>
              <div style="font-size:0.9rem;color:var(--primary);font-weight:700">${w.vi}</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <span class="vocab-status-dot status-${st}">${stLabel}</span>
              <button type="button" class="icon-btn" data-speak-text="${w.en.replace(/"/g, '&quot;')}" title="Phát âm">🔊</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ===========================
     Tab 4: Leaderboard & Rewards
     =========================== */
  function computeLeaderboardEntries() {
    const first = new Date((state.firstDayIso || getLocalDateStr()) + 'T00:00:00');
    const now = new Date(getLocalDateStr() + 'T00:00:00');
    const daysElapsed = Math.max(0, Math.min(14, Math.round((now - first) / 86400000)));

    const avatarItem = getShopItem(state.inventory.equippedAvatar);
    const titleItem = getShopItem(state.inventory.equippedTitle);

    const peers = DATA.AI_LEADERBOARD_PEERS.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      title: p.title,
      xp: p.baseXp + daysElapsed * p.dailyRate,
      isMe: false
    }));

    peers.push({
      id: 'me',
      name: `${state.user.name || 'Bạn'} (Bạn)`,
      avatar: avatarItem?.icon || '🐱',
      title: titleItem?.name || 'Tân binh chăm chỉ',
      xp: state.stats.xp,
      isMe: true
    });

    return peers.sort((a, b) => b.xp - a.xp);
  }

  function renderRewardsTab() {
    const league = getLeagueInfo(state.stats.xp);
    document.getElementById('league-badge-pill').textContent = league.pill;
    document.getElementById('league-subtitle').textContent = `Bạn đang ở ${league.name} — Đua top nhận huy hiệu và Xu Vàng!`;

    const entries = computeLeaderboardEntries();
    const medals = ['🥇', '🥈', '🥉'];
    const top3 = entries.slice(0, 3);

    document.getElementById('leaderboard-podium').innerHTML = top3
      .map(
        (entry, i) => `
          <div class="podium-box rank-${i + 1} ${entry.isMe ? 'is-me' : ''}">
            <div class="podium-medal">${medals[i]}</div>
            <div class="podium-avatar">${entry.avatar}</div>
            <div class="podium-name">${entry.name}</div>
            <div class="podium-xp">${entry.xp} XP</div>
          </div>
        `
      )
      .join('');

    document.getElementById('leaderboard-list').innerHTML = entries
      .map(
        (entry, i) => `
          <div class="lb-row ${entry.isMe ? 'is-me' : ''}">
            <div class="lb-rank">#${i + 1}</div>
            <div class="lb-avatar">${entry.avatar}</div>
            <div class="lb-info">
              <div class="lb-name">${entry.name}</div>
              <div class="lb-title">${entry.title}</div>
            </div>
            <div class="lb-xp">${entry.xp} XP</div>
          </div>
        `
      )
      .join('');

    // Badges
    document.getElementById('badges-unlocked-count').textContent = `${state.badges.length} / ${DATA.BADGES.length}`;
    document.getElementById('badges-grid').innerHTML = DATA.BADGES.map((b) => {
      const unlocked = state.badges.includes(b.id);
      return `
        <div class="badge-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="badge-ico">${b.icon}</div>
          <div class="badge-name">${b.name}</div>
          <div class="badge-desc">${unlocked ? b.desc : `🔒 ${b.conditionText}`}</div>
        </div>
      `;
    }).join('');

    renderShop();
  }

  function renderShop() {
    document.getElementById('shop-coins-display').textContent = state.stats.coins;
    const typeNames = {
      avatar: 'Linh vật',
      title: 'Danh hiệu',
      theme: 'Giao diện',
      powerup: 'Vật phẩm hỗ trợ'
    };

    const items = DATA.SHOP_ITEMS.filter(
      (item) => currentShopCategory === 'all' || item.type === currentShopCategory
    );

    document.getElementById('shop-grid').innerHTML = items
      .map((item) => {
        const isPowerup = item.type === 'powerup';
        const owned = !isPowerup && state.inventory.ownedIds.includes(item.id);
        const equipped =
          (item.type === 'avatar' && state.inventory.equippedAvatar === item.id) ||
          (item.type === 'title' && state.inventory.equippedTitle === item.id) ||
          (item.type === 'theme' && state.inventory.equippedTheme === item.id);

        let actionHtml = '';
        if (equipped) {
          actionHtml = `<button type="button" class="btn btn-secondary btn-sm btn-block" disabled>✓ Đang trang bị</button>`;
        } else if (owned) {
          actionHtml = `<button type="button" class="btn btn-outline btn-sm btn-block" data-equip-item="${item.id}">✨ Trang bị ngay</button>`;
        } else {
          const canAfford = state.stats.coins >= item.price;
          actionHtml = `<button type="button" class="btn btn-primary btn-sm btn-block" data-buy-item="${item.id}" ${canAfford ? '' : 'disabled'}>🪙 Đổi ${item.price} Xu</button>`;
        }

        const extraCount = isPowerup ? ` (Đang có: ${state.inventory[item.itemKey] || 0})` : '';

        return `
          <div class="shop-card">
            <div class="shop-card-top">
              <div class="shop-ico">${item.icon}</div>
              <div>
                <div class="shop-name">${item.name}</div>
                <div class="shop-type">${typeNames[item.type]}${extraCount}</div>
              </div>
            </div>
            <div class="shop-desc">${item.desc}</div>
            ${actionHtml}
          </div>
        `;
      })
      .join('');
  }

  function buyShopItem(itemId) {
    const item = getShopItem(itemId);
    if (!item || state.stats.coins < item.price) return;

    state.stats.coins -= item.price;
    if (item.type === 'powerup') {
      state.inventory[item.itemKey] = (state.inventory[item.itemKey] || 0) + 1;
      showToast(`🎁 Đã nhận ${item.icon} ${item.name}!`, 'reward');
    } else {
      if (!state.inventory.ownedIds.includes(item.id)) {
        state.inventory.ownedIds.push(item.id);
      }
      equipShopItem(item.id, true);
      showToast(`🎉 Đã mở khóa & trang bị ${item.icon} ${item.name}!`, 'reward');
    }

    playSfx('coin');
    saveState();
    renderAllHeaderAndHome();
    renderRewardsTab();
  }

  function equipShopItem(itemId, skipToast) {
    const item = getShopItem(itemId);
    if (!item || !state.inventory.ownedIds.includes(item.id)) return;

    if (item.type === 'avatar') state.inventory.equippedAvatar = item.id;
    else if (item.type === 'title') state.inventory.equippedTitle = item.id;
    else if (item.type === 'theme') state.inventory.equippedTheme = item.id;

    saveState();
    renderAllHeaderAndHome();
    renderRewardsTab();
    if (!skipToast) showToast(`✨ Đã trang bị ${item.icon} ${item.name}!`, 'success');
  }

  /* ===========================
     Tab 5: Settings & Reminders
     =========================== */
  function renderSettingsTab() {
    document.getElementById('input-user-name').value = state.user.name || '';
    document.getElementById('input-level').value = state.user.level || 'beginner';
    document.getElementById('input-personal-goal').value = state.user.personalGoal || '';
    document.getElementById('input-daily-xp').value = state.user.dailyXpTarget || 100;

    document.querySelectorAll('#xp-target-group .chip').forEach((chip) => {
      chip.classList.toggle('active', Number(chip.dataset.xp) === Number(state.user.dailyXpTarget));
    });

    const presetWrap = document.getElementById('goal-preset-chips');
    presetWrap.innerHTML = DATA.GOAL_PRESETS.map(
      (g) => `<button type="button" class="chip" data-goal-preset="${g.replace(/"/g, '&quot;')}">${g}</button>`
    ).join('');

    document.getElementById('input-reminder-enabled').checked = Boolean(state.reminder.enabled);
    document.getElementById('input-reminder-time').value = state.reminder.time || '20:00';
    document.getElementById('input-reminder-note').value = state.reminder.note || '';

    updateNotificationStatusText();
  }

  function updateNotificationStatusText() {
    const el = document.getElementById('notification-permission-status');
    if (!el) return;
    if (!('Notification' in window)) {
      el.textContent = 'Trình duyệt không hỗ trợ Web Notification — KietLayLoi.EngJoy vẫn nhắc bằng Banner trong ứng dụng & file lịch .ics.';
      return;
    }
    const permMap = {
      granted: 'Đã cấp quyền ✅ (Thông báo sẽ bật lên khi bạn mở KietLayLoi.EngJoy đúng giờ hẹn)',
      denied: 'Đang bị chặn 🚫 (Bạn vẫn nhận nhắc nhở qua Banner hoặc tải lịch .ics)',
      default: 'Chưa cấp quyền 🔔 (Bấm "Gửi thông báo thử" để bật)'
    };
    el.textContent = `Trạng thái thông báo trình duyệt: ${permMap[Notification.permission] || Notification.permission}`;
  }

  async function triggerNotificationTest(isAutomatic) {
    const msg = state.reminder.note || 'Đến giờ học tiếng Anh 5 phút cùng KietLayLoi.EngJoy rồi!';
    if ('Notification' in window) {
      if (Notification.permission === 'default' && !isAutomatic) {
        try {
          await Notification.requestPermission();
        } catch (e) {
          // Ignore
        }
      }
      updateNotificationStatusText();
      if (Notification.permission === 'granted') {
        new Notification('🦉 KietLayLoi.EngJoy — Nhắc nhở học tiếng Anh', {
          body: `${msg} (Mục tiêu hôm nay: ${state.stats.todayXp}/${state.user.dailyXpTarget} XP)`
        });
        if (!isAutomatic) showToast('🔔 Đã gửi thông báo nhắc học!', 'success');
        return;
      }
    }
    if (!isAutomatic) {
      showToast(`🔔 Nhắc nhở: ${msg}`, 'reward');
    }
  }

  function checkDailyReminderTick() {
    if (!state.reminder.enabled) {
      document.getElementById('reminder-banner').classList.add('hidden');
      return;
    }

    const now = new Date();
    const today = getLocalDateStr(now);
    const curHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const goalIncomplete = state.stats.todayXp < state.user.dailyXpTarget;

    if (curHHMM >= state.reminder.time && goalIncomplete) {
      if (state.reminder.dismissedBannerDate !== today) {
        const banner = document.getElementById('reminder-banner');
        document.getElementById('reminder-banner-text').textContent =
          `🔔 Đã ${state.reminder.time} rồi! ${state.reminder.note} (Còn ${state.user.dailyXpTarget - state.stats.todayXp} XP nữa thôi!)`;
        banner.classList.remove('hidden');
      }

      if (state.reminder.lastNotifiedDate !== today) {
        state.reminder.lastNotifiedDate = today;
        saveState();
        if ('Notification' in window && Notification.permission === 'granted') {
          triggerNotificationTest(true);
        }
      }
    } else if (!goalIncomplete) {
      document.getElementById('reminder-banner').classList.add('hidden');
    }
  }

  function downloadDailyCalendarIcs() {
    const [hh, mm] = (state.reminder.time || '20:00').split(':').map((n) => parseInt(n, 10) || 0);
    const now = new Date();
    const dtStart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
    const endMin = (mm + 10) % 60;
    const endHour = hh + Math.floor((mm + 10) / 60);
    const dtEnd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}T${String(endHour % 24).padStart(2, '0')}${String(endMin).padStart(2, '0')}00`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//KietLayLoi.EngJoy//Daily English Study Reminder//VI',
      'BEGIN:VEVENT',
      `UID:engjoy-daily-${Date.now()}@engjoy.local`,
      `DTSTAMP:${dtStart}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      'RRULE:FREQ=DAILY',
      'SUMMARY:🦉 Học tiếng Anh 5 phút cùng KietLayLoi.EngJoy',
      `DESCRIPTION:${(state.reminder.note || 'Giữ vững mục tiêu mỗi ngày!').replace(/\n/g, ' ')}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Đến giờ học tiếng Anh cùng KietLayLoi.EngJoy!',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'KietLayLoi.EngJoy-Nhac-Hoc-Hang-Ngay.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('📅 Đã tải file lịch .ics! Mở file để thêm nhắc nhở lặp lại mỗi ngày.', 'success');
  }

  /* ===========================
     Event Listeners Wiring
     =========================== */
  function bindEvents() {
    // Navigation tabs
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.getElementById('brand-home-btn').addEventListener('click', () => switchTab('home'));
    document.querySelectorAll('[data-go-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.goTab));
    });

    // Sound toggle
    document.getElementById('sound-toggle-btn').addEventListener('click', () => {
      state.stats.soundEnabled = !state.stats.soundEnabled;
      saveState();
      renderAllHeaderAndHome();
      if (state.stats.soundEnabled) playSfx('click');
    });

    // Home quick actions
    document.getElementById('home-edit-goal-btn').addEventListener('click', () => switchTab('settings'));
    document.getElementById('home-quick-play-btn').addEventListener('click', () => {
      switchTab('play');
      startGame();
    });
    document.getElementById('home-quick-speak-btn').addEventListener('click', () => switchTab('speak'));
    document.getElementById('home-quick-review-btn').addEventListener('click', () => switchTab('review'));
    document.getElementById('home-test-notify-btn').addEventListener('click', () => triggerNotificationTest(false));

    // Topic filter chips
    document.getElementById('home-topic-filter').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (!chip) return;
      currentTopicFilter = chip.dataset.filter;
      document.querySelectorAll('#home-topic-filter .chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderTopicsGrid();
    });

    // Topics Grid Actions
    document.getElementById('topics-grid').addEventListener('click', (e) => {
      const prevBtn = e.target.closest('[data-preview-topic]');
      if (prevBtn) {
        openTopicModal(prevBtn.dataset.previewTopic);
        return;
      }
      const playBtn = e.target.closest('[data-play-topic]');
      if (playBtn) {
        selectedGameTopic = playBtn.dataset.playTopic;
        switchTab('play');
        startGame();
      }
    });

    // Topic Modal Actions
    document.getElementById('close-topic-modal-btn').addEventListener('click', closeTopicModal);
    document.getElementById('topic-modal').addEventListener('click', (e) => {
      if (e.target.id === 'topic-modal') closeTopicModal();
    });
    document.getElementById('topic-modal-words').addEventListener('click', (e) => {
      const spk = e.target.closest('[data-speak-text]');
      if (spk) speakWord(spk.dataset.speakText, 0.92);
    });
    document.getElementById('topic-modal-play-btn').addEventListener('click', () => {
      if (!modalTopicId) return;
      selectedGameTopic = modalTopicId;
      closeTopicModal();
      switchTab('play');
      startGame();
    });
    document.getElementById('topic-modal-review-btn').addEventListener('click', () => {
      if (!modalTopicId) return;
      const words = DATA.VOCABULARY.filter((v) => v.topicId === modalTopicId);
      closeTopicModal();
      switchTab('review');
      flashcardState.deck = words;
      flashcardState.index = 0;
      flashcardState.flipped = false;
      renderFlashcardStage();
    });

    // Mini-game Setup & Arena
    document.getElementById('game-topic-selector').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-game-topic]');
      if (!btn) return;
      selectedGameTopic = btn.dataset.gameTopic;
      renderGameSetup();
    });

    document.getElementById('game-mode-selector').addEventListener('click', (e) => {
      const card = e.target.closest('.mode-card');
      if (!card) return;
      selectedGameMode = card.dataset.mode;
      renderGameSetup();
    });

    document.getElementById('start-game-btn').addEventListener('click', () => startGame());
    document.getElementById('quit-game-btn').addEventListener('click', () => {
      clearInterval(matchTimerInterval);
      activeGame = null;
      renderGameSetup();
    });

    document.getElementById('quiz-options-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.option-btn');
      if (!btn) return;
      handleOptionClick(Number(btn.dataset.optIdx));
    });
    document.getElementById('use-hint-btn').addEventListener('click', useFiftyFiftyHint);
    document.getElementById('quiz-next-btn').addEventListener('click', advanceQuizStep);

    document.getElementById('match-board-card').addEventListener('click', (e) => {
      const tile = e.target.closest('.match-tile');
      if (tile) handleMatchTileClick(tile);
    });

    document.getElementById('play-again-btn').addEventListener('click', () => startGame());
    document.getElementById('back-to-setup-btn').addEventListener('click', () => renderGameSetup());
    document.getElementById('review-mistakes-btn').addEventListener('click', () => {
      if (!activeGame || !activeGame.wrongWords.length) return;
      const mistakes = activeGame.wrongWords.slice();
      selectedGameMode = 'mixed';
      startGame(mistakes);
    });

    // Review Tab
    document.getElementById('review-deck-filter').addEventListener('change', () => {
      buildFlashcardDeck();
      renderFlashcardStage();
    });
    document.getElementById('vocab-list-topic-filter').addEventListener('change', renderLearnedVocabList);
    document.getElementById('learned-vocab-list').addEventListener('click', (e) => {
      const spk = e.target.closest('[data-speak-text]');
      if (spk) speakWord(spk.dataset.speakText, 0.92);
    });
    document.getElementById('start-review-quiz-btn').addEventListener('click', () => {
      selectedGameTopic = 'review_due';
      selectedGameMode = 'mixed';
      switchTab('play');
      startGame();
    });

    // AI Speaking Partner
    document.getElementById('speak-scenario-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scenario-id]');
      if (!btn) return;
      startSpeakScenario(btn.dataset.scenarioId, true);
      renderSpeakTab();
    });

    document.getElementById('speak-restart-btn').addEventListener('click', () => {
      startSpeakScenario(speakState.scenarioId, true);
    });

    document.getElementById('speak-auto-voice-chk').addEventListener('change', (e) => {
      state.aiChat.autoVoice = e.target.checked;
      saveState();
    });

    document.getElementById('speak-chat-log').addEventListener('click', (e) => {
      const spkBtn = e.target.closest('[data-chat-speak]');
      if (spkBtn) {
        const msg = speakState.messages[Number(spkBtn.dataset.chatSpeak)];
        if (msg) speakWord(msg.text, parseFloat(spkBtn.dataset.rate) || 0.95);
        return;
      }
      const viBtn = e.target.closest('[data-chat-toggle-vi]');
      if (viBtn) {
        const idx = Number(viBtn.dataset.chatToggleVi);
        if (speakState.messages[idx]) {
          speakState.messages[idx].showVi = !speakState.messages[idx].showVi;
          renderSpeakArena();
        }
      }
    });

    document.getElementById('speak-hints-row').addEventListener('click', (e) => {
      const spkBtn = e.target.closest('[data-hint-speak]');
      if (spkBtn) {
        const phrase = speakState.hints[Number(spkBtn.dataset.hintSpeak)];
        if (phrase) speakWord(phrase, 0.92);
        return;
      }
      const useBtn = e.target.closest('[data-hint-use]');
      if (useBtn) {
        const phrase = speakState.hints[Number(useBtn.dataset.hintUse)];
        if (phrase) submitUserSpeech(phrase, false);
      }
    });

    document.getElementById('mic-record-btn').addEventListener('click', toggleMicrophoneSpeech);
    document.getElementById('mic-test-btn').addEventListener('click', testMicrophoneAccess);
    document.getElementById('copy-app-url-btn').addEventListener('click', async () => {
      const url = window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        showToast('📋 Đã copy link! Hãy dán vào Google Chrome hoặc Safari để dùng Micro nhận giọng nói.', 'success');
      } catch (e) {
        showToast(`Link ứng dụng: ${url}`, 'info');
      }
    });

    document.getElementById('speak-text-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('speak-text-input');
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      submitUserSpeech(val, false);
    });

    document.getElementById('save-gemini-key-btn').addEventListener('click', () => {
      const key = document.getElementById('gemini-key-input').value.trim();
      state.aiChat.geminiApiKey = key;
      saveState();
      updateAiEngineStatusText();
      showToast(key ? '✨ Đã lưu Gemini API Key!' : 'Đã chuyển về AI Roleplay nội bộ.', 'success');
    });

    document.getElementById('clear-gemini-key-btn').addEventListener('click', () => {
      state.aiChat.geminiApiKey = '';
      document.getElementById('gemini-key-input').value = '';
      saveState();
      updateAiEngineStatusText();
      showToast('🤖 Đã chuyển sang chế độ AI Roleplay nội bộ.', 'info');
    });

    // Shop & Rewards
    document.getElementById('shop-category-tabs').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      currentShopCategory = chip.dataset.cat;
      document.querySelectorAll('#shop-category-tabs .chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderShop();
    });

    document.getElementById('shop-grid').addEventListener('click', (e) => {
      const buyBtn = e.target.closest('[data-buy-item]');
      if (buyBtn) {
        buyShopItem(buyBtn.dataset.buyItem);
        return;
      }
      const equipBtn = e.target.closest('[data-equip-item]');
      if (equipBtn) {
        equipShopItem(equipBtn.dataset.equipItem, false);
      }
    });

    // Settings: Goal Form
    document.getElementById('goal-preset-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-goal-preset]');
      if (!chip) return;
      document.getElementById('input-personal-goal').value = chip.dataset.goalPreset;
    });

    document.getElementById('xp-target-group').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-xp]');
      if (!chip) return;
      document.getElementById('input-daily-xp').value = chip.dataset.xp;
      document.querySelectorAll('#xp-target-group .chip').forEach((c) => c.classList.toggle('active', c === chip));
    });

    document.getElementById('goal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.user.name = document.getElementById('input-user-name').value.trim() || 'Bạn mới';
      state.user.level = document.getElementById('input-level').value;
      state.user.personalGoal = document.getElementById('input-personal-goal').value.trim() || 'Học tiếng Anh mỗi ngày';
      state.user.dailyXpTarget = Math.max(20, parseInt(document.getElementById('input-daily-xp').value, 10) || 100);
      state.user.onboarded = true;
      checkAndUnlockBadges();
      saveState();
      renderAllHeaderAndHome();
      showToast('🎯 Đã cập nhật mục tiêu học cá nhân của bạn!', 'success');
    });

    // Settings: Reminder Form
    document.getElementById('reminder-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.reminder.enabled = document.getElementById('input-reminder-enabled').checked;
      state.reminder.time = document.getElementById('input-reminder-time').value || '20:00';
      state.reminder.note = document.getElementById('input-reminder-note').value.trim() || 'Đến giờ học tiếng Anh rồi!';
      state.reminder.dismissedBannerDate = '';
      saveState();
      renderAllHeaderAndHome();
      checkDailyReminderTick();
      showToast(`⏰ Đã lưu lịch nhắc mỗi ngày lúc ${state.reminder.time}!`, 'success');
    });

    document.getElementById('test-notification-btn').addEventListener('click', () => triggerNotificationTest(false));
    document.getElementById('download-ics-btn').addEventListener('click', downloadDailyCalendarIcs);

    document.getElementById('reset-progress-btn').addEventListener('click', () => {
      if (window.confirm('Bạn có chắc muốn đặt lại toàn bộ điểm XP, Xu và lịch sử từ vựng về ban đầu không?')) {
        state = getDefaultState();
        state.user.onboarded = true;
        saveState();
        renderAllHeaderAndHome();
        renderSettingsTab();
        showToast('🔄 Đã đặt lại dữ liệu về ban đầu.', 'info');
      }
    });

    // Reminder Banner
    document.getElementById('banner-play-now-btn').addEventListener('click', () => {
      document.getElementById('reminder-banner').classList.add('hidden');
      switchTab('play');
      startGame();
    });
    document.getElementById('banner-dismiss-btn').addEventListener('click', () => {
      state.reminder.dismissedBannerDate = getLocalDateStr();
      saveState();
      document.getElementById('reminder-banner').classList.add('hidden');
    });

    // Onboarding Modal
    document.getElementById('onboarding-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.user.name = document.getElementById('ob-name').value.trim() || 'Bạn mới';
      state.user.personalGoal = document.getElementById('ob-goal').value.trim() || 'Giao tiếp tự tin mỗi ngày';
      state.user.dailyXpTarget = parseInt(document.getElementById('ob-daily-xp').value, 10) || 100;
      state.reminder.time = document.getElementById('ob-reminder-time').value || '20:00';
      state.user.onboarded = true;
      saveState();
      document.getElementById('onboarding-modal').classList.add('hidden');
      renderAllHeaderAndHome();
      showToast(`👋 Chào mừng ${state.user.name}! Cùng chinh phục mục tiêu ngay nào!`, 'reward');
    });

    document.getElementById('ob-skip-btn').addEventListener('click', () => {
      state.user.onboarded = true;
      saveState();
      document.getElementById('onboarding-modal').classList.add('hidden');
    });
  }

  /* ===========================
     Initialize App
     =========================== */
  function init() {
    reconcileDailyRollover();
    bindEvents();
    renderAllHeaderAndHome();

    if (!state.user.onboarded) {
      document.getElementById('onboarding-modal').classList.remove('hidden');
    }

    checkDailyReminderTick();
    setInterval(checkDailyReminderTick, 30000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
