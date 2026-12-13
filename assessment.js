/* Shared page code for /spiritual-gifts-assessment and /five-fold-office-assessment.
   Question wording lives in assessment-data.js, not here. */
(function(){
  'use strict';

  // ---------- Setup ----------
  const FJ = window.FJ_ASSESSMENT;
  const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uZmxybWlpZmpqamJvZWltbnZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczNTQ3NDUsImV4cCI6MjEwMjkzMDc0NX0.CeHfkR5PIH1dLW6JUPAoHSwx_AcQkFg0HtFQXV9jk5A';
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Which assessment? Decided by the URL path.
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  // Each page sets data-assessment on <html>; the path is a fallback.
  const TYPE = document.documentElement.getAttribute('data-assessment') ||
    (path.indexOf('five-fold') > -1 || path.indexOf('fivefold') > -1 ? 'fivefold' : 'gifts');
  const A = FJ.ASSESSMENTS[TYPE];
  const OTHER = FJ.ASSESSMENTS[TYPE === 'gifts' ? 'fivefold' : 'gifts'];
  const ORDER = FJ.buildQuestionOrder(TYPE);
  const PER_PAGE = TYPE === 'gifts' ? 6 : 5;
  const PAGES = Math.ceil(ORDER.length / PER_PAGE);
  const MAX = FJ.maxScore(TYPE);
  const STORE_KEY = 'fj-assessment-' + TYPE + '-v' + FJ.QUESTION_VERSION;
  const IN_APP = navigator.userAgent.indexOf('median') > -1;
  // Start-page header content (matches the link-preview images in /assets).
  const HERO = TYPE === 'fivefold' ? {
    title: ['Five-Fold Office', 'Assessment'],
    sub: 'Apostle · Prophet · Evangelist · Pastor · Teacher',
    chips: ['5 offices', ORDER.length + ' statements', 'About ' + A.minutes + ' minutes'],
    verse: 'Ephesians 4:11–13',
    icon: '<path d="M12 2v4"/><path d="M10 4h4"/><path d="M12 6l-5 4v11h10V10z"/><path d="M7 13l-4 2.5V21h4"/><path d="M17 13l4 2.5V21h-4"/><path d="M10.5 21v-3.5a1.5 1.5 0 0 1 3 0V21"/>'
  } : {
    title: ['Discover Your', 'Spiritual Gifts'],
    sub: '',
    chips: [A.categories.length + ' gifts', ORDER.length + ' statements', 'About ' + A.minutes + ' minutes'],
    verse: '1 Peter 4:10',
    icon: '<path d="M12 2.5c.6 3.2 2.6 5 4.4 7.1 1.4 1.6 2.6 3.4 2.6 5.9a7 7 0 0 1-14 0c0-2.6 1.3-4.6 2.9-6.1.2 1.9 1.1 3.1 2.4 3.6-.6-3.9.4-7.6 1.7-10.5z"/><path d="M12 21.5a3 3 0 0 1-3-3c0-1.7 1.3-2.8 3-4.5 1.7 1.7 3 2.8 3 4.5a3 3 0 0 1-3 3z"/>'
  };
  // Short versions of the scale labels for the always-visible answer key.
  const KEY_LABELS = { 1:'Never', 2:'Rarely', 3:'Sometimes', 4:'Often', 5:'Always' };

  document.title = A.title + ' | Following Jesus';

  const app = document.getElementById('app');
  let user = null;          // signed-in (non-anonymous) user, or null
  let state = loadState();  // { answers:{}, page:0, finished:false }
  let lastResult = null;    // latest saved row from Supabase

  // ---------- Small helpers ----------
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function loadState(){
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object' && s.answers) return { answers:s.answers, page:s.page|0, finished:!!s.finished };
      }
      // Nothing saved under this version? Carry answers forward from an older
      // version (statement IDs stay the same when wording changes), so a deploy
      // in the middle of someone's assessment — or while they're signing in —
      // doesn't lose their answers.
      const prefix = 'fj-assessment-' + TYPE + '-v';
      const older = Object.keys(localStorage)
        .filter(k => k.indexOf(prefix) === 0 && k !== STORE_KEY)
        .map(k => ({ k, v: parseInt(k.slice(prefix.length), 10) }))
        .filter(o => o.v > 0 && o.v < FJ.QUESTION_VERSION)
        .sort((a, b) => b.v - a.v);
      for (const o of older) {
        let s = null;
        try { s = JSON.parse(localStorage.getItem(o.k)); } catch(e) {}
        if (!s || typeof s !== 'object' || !s.answers) continue;
        const answers = {};
        Object.keys(s.answers).forEach(id => {
          const v = s.answers[id];
          if (A.groupRole && id === A.groupRole.id) answers[id] = v;
          else if (A.churchInfo && (id === A.churchInfo.churchId || id === A.churchInfo.roleId)) answers[id] = v;
          else if (ORDER.some(q => q.id === id) && FJ.isValidAnswer(v)) answers[id] = v;
        }); // the tie-breaker pick is dropped; it's asked again if still needed
        const moved = { answers, page:s.page|0, finished:!!s.finished };
        older.forEach(x => localStorage.removeItem(x.k));
        localStorage.setItem(STORE_KEY, JSON.stringify(moved));
        return moved;
      }
    } catch(e) {}
    return { answers:{}, page:0, finished:false };
  }
  function saveState(){ try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch(e) {} }
  function clearState(){ state = { answers:{}, page:0, finished:false }; try { localStorage.removeItem(STORE_KEY); } catch(e) {} }
  function answeredCount(){ return ORDER.filter(q => FJ.isValidAnswer(state.answers[q.id])).length; }
  function scrollTop(){ window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' }); }

  function renderTopLinks(){
    const nav = document.getElementById('topLinks');
    let html = IN_APP
      ? '<a href="/app">Home</a>'
      : '<a href="https://qrco.de/fjapp">Get the app</a>';
    if (IN_APP) document.getElementById('brandLink').setAttribute('href', '/app');
    if (user) html += '<button type="button" id="signOutBtn">Sign out</button>';
    nav.innerHTML = html;
    const so = document.getElementById('signOutBtn');
    if (so) so.onclick = async () => { await sb.auth.signOut(); user = null; lastResult = null; renderTopLinks(); renderIntro(); };
  }

  function bestUseHtml(){
    const n = FJ.BEST_USE_NOTE;
    let h = '<div class="card note">';
    n.sections.forEach(s => { h += '<h3>' + esc(s.heading) + '</h3><p>' + esc(s.body) + '</p>'; });
    n.verses.forEach(v => { h += '<blockquote class="verse">"' + esc(v.text) + '"<cite>' + esc(v.ref) + '</cite></blockquote>'; });
    h += '<p class="muted">' + esc(n.closing) + '</p></div>';
    return h;
  }

  // ---------- Intro ----------
  function renderIntro(){
    const n = answeredCount();
    const inProgress = n > 0 && !state.finished;
    // Retakes are allowed; the newest result is what shows everywhere.
    // Someone who's already taken it sees their results first, then Retake.
    const startLabel = inProgress ? 'Continue (' + n + ' of ' + ORDER.length + ' answered)'
      : (lastResult ? 'Retake the assessment' : 'Start the assessment');
    const takenOn = lastResult ? new Date(lastResult.created_at).toLocaleDateString(undefined, { year:'numeric', month:'long', day:'numeric' }) : '';
    app.innerHTML =
      // Header laid out to match the link-preview artwork (assets/og-*.png).
      '<div class="hero hero-intro"><div class="hero-glow"></div><div class="wrap">' +
        '<div class="hero-grid">' +
          '<div class="hero-text">' +
            '<div class="eyebrow">Free assessment</div><div class="hero-rule"></div>' +
            '<h1>' + esc(HERO.title[0]) + '<span>' + esc(HERO.title[1]) + '</span></h1>' +
            (HERO.sub ? '<p class="hero-sub">' + esc(HERO.sub) + '</p>' : '') +
            '<div class="chips">' + HERO.chips.map(c => '<span>' + esc(c) + '</span>').join('') + '</div>' +
          '</div>' +
          '<div class="hero-art" aria-hidden="true"><div class="hero-ring2"></div><div class="hero-ring"></div>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round">' + HERO.icon + '</svg>' +
            '<div class="hero-verse">' + esc(HERO.verse) + '</div></div>' +
        '</div>' +
        '<p class="hero-intro-text">' + esc(A.intro) + '</p>' +
        '<p class="hero-signin">' + (user ? 'Free' : 'Free · sign in with Google or Apple to start') + '</p>' +
        (lastResult && !inProgress ? '<p class="small" style="color:#a8a399;margin:-10px 0 18px">You took this on ' + esc(takenOn) + '. Retaking it replaces those as your latest results, which is a great way to see how God has grown you.</p>' : '') +
        '<div class="btn-row">' +
          (lastResult && !inProgress
            ? '<button class="btn btn-ember" id="viewLastBtn">See your results</button>' +
              '<button class="btn btn-ghost" id="startBtn">' + esc(startLabel) + '</button>'
            : '<button class="btn btn-ember" id="startBtn">' + esc(startLabel) + '</button>' +
              (lastResult ? '<button class="btn btn-ghost" id="viewLastBtn">See your latest results</button>' : '')) +
          (inProgress ? '<button class="btn btn-ghost" id="restartBtn">Start over</button>' : '') +
          '<button class="btn btn-ghost" id="shareBtn">' + SHARE_ICON + 'Share this assessment</button>' +
        '</div>' +
      '</div></div>' +
      '<section><div class="wrap">' +
        '<div class="eyebrow" style="margin-bottom:8px">Before you begin</div>' +
        '<h2>How to get the most from this</h2>' +
        bestUseHtml() +
        '<p class="small muted" style="margin-top:16px">' + esc(A.footnote) + '</p>' +
        '<p class="small" style="margin-top:8px">Also try the <a href="' + esc(OTHER.path) + '">' + esc(OTHER.title) + '</a>.</p>' +
      '</div></section>';
    document.getElementById('startBtn').onclick = () => {
      // Sign in first, so nobody answers 90 statements and then loses them at sign-in.
      if (!user) { setAutostart(true); renderWall('start'); return; }
      if (state.finished) clearState();
      startQuiz();
    };
    const vl = document.getElementById('viewLastBtn');
    if (vl) vl.onclick = () => renderResults({ id:lastResult.id, answers:lastResult.answers, scores:lastResult.scores, ranked:lastResult.ranked, created_at:lastResult.created_at });
    const rs = document.getElementById('restartBtn');
    if (rs) rs.onclick = () => { clearState(); renderIntro(); };
    document.getElementById('shareBtn').onclick = openShare;
    scrollTop();
  }

  // ---------- About you (Five-Fold only) ----------
  // Asked right after sign-in, before the statements: their church and
  // current role there. Required. Saved inside answers, never scored.
  const CI = A.churchInfo;
  function churchInfoDone(){
    if (!CI) return true;
    const role = state.answers[CI.roleId];
    if (!CI.roleOptions.some(o => o.key === role)) return false;
    return role === CI.noChurchKey || !!String(state.answers[CI.churchId] || '').trim();
  }
  function startQuiz(){
    if (!churchInfoDone()) { renderAboutYou(renderQuiz); return; }
    renderQuiz();
  }
  function renderAboutYou(next){
    // Start from their last result's answers, if they have one.
    const prev = (lastResult && lastResult.answers) || {};
    if (state.answers[CI.roleId] === undefined && CI.roleOptions.some(o => o.key === prev[CI.roleId])) state.answers[CI.roleId] = prev[CI.roleId];
    if (!state.answers[CI.churchId] && prev[CI.churchId]) state.answers[CI.churchId] = prev[CI.churchId];
    const role = state.answers[CI.roleId];
    app.innerHTML =
      '<div class="wrap about-you">' +
        '<h2 style="margin-top:28px">Before You Begin</h2>' +
        '<fieldset class="q church-q" id="q-' + CI.churchId + '" style="border:1px solid var(--line)' + (role === CI.noChurchKey ? ';display:none' : '') + '">' +
          '<legend class="hidden">Your church</legend>' +
          '<label class="q-text" for="churchInput" style="display:block">' + esc(CI.churchPrompt) + '</label>' +
          '<input type="text" id="churchInput" class="church-input" maxlength="120" autocomplete="organization" placeholder="' + esc(CI.churchPlaceholder) + '" value="' + esc(state.answers[CI.churchId] || '') + '">' +
        '</fieldset>' +
        '<fieldset class="q role-q" id="q-' + CI.roleId + '" style="border:1px solid var(--line)">' +
          '<legend class="hidden">Your church role</legend>' +
          '<p class="q-text">' + esc(CI.rolePrompt) + '</p>' +
          '<div class="role-opts">' + CI.roleOptions.map(o =>
            '<label class="role-opt"><input type="radio" name="' + CI.roleId + '" value="' + o.key + '"' + (role === o.key ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>').join('') +
          '</div>' +
        '</fieldset>' +
        '<div class="quiz-error" id="quizErr"></div>' +
        '<div class="quiz-nav">' +
          '<button class="btn btn-light" id="backBtn">Back</button>' +
          '<button class="btn btn-dark" id="nextBtn">Continue</button>' +
        '</div>' +
      '</div>';
    const input = document.getElementById('churchInput');
    const churchBox = document.getElementById('q-' + CI.churchId);
    app.querySelectorAll('input[name="' + CI.roleId + '"]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.answers[CI.roleId] = inp.value; saveState();
        document.getElementById('q-' + CI.roleId).classList.remove('missing');
        churchBox.style.display = inp.value === CI.noChurchKey ? 'none' : '';
        document.getElementById('quizErr').textContent = '';
      });
    });
    input.addEventListener('input', () => {
      state.answers[CI.churchId] = input.value.trim(); saveState();
      if (input.value.trim()) { churchBox.classList.remove('missing'); document.getElementById('quizErr').textContent = ''; }
    });
    if (!input.value) prefillChurch(input);
    document.getElementById('backBtn').onclick = () => renderIntro();
    document.getElementById('nextBtn').onclick = () => {
      const r = state.answers[CI.roleId];
      const missing = [];
      if (!CI.roleOptions.some(o => o.key === r)) missing.push(CI.roleId);
      if (r !== CI.noChurchKey && !String(state.answers[CI.churchId] || '').trim()) missing.push(CI.churchId);
      if (missing.length) {
        missing.forEach(id => document.getElementById('q-' + id).classList.add('missing'));
        document.getElementById('quizErr').textContent = 'Please answer both questions to continue.';
        document.getElementById('q-' + missing[0]).scrollIntoView({ behavior:'smooth', block:'center' });
        return;
      }
      if (r === CI.noChurchKey) delete state.answers[CI.churchId];
      else state.answers[CI.churchId] = String(state.answers[CI.churchId]).trim();
      saveState();
      next(); scrollTop();
    };
    scrollTop();
  }
  // If they're connected to a church on the platform, start with its name.
  async function prefillChurch(input){
    if (!user || !sb) return;
    try {
      const { data: prof } = await sb.from('profiles').select('church_id').eq('id', user.id).maybeSingle();
      if (!prof || !prof.church_id) return;
      const { data: church } = await sb.from('churches').select('name').eq('id', prof.church_id).maybeSingle();
      if (church && church.name && !input.value && document.body.contains(input)) {
        input.value = church.name;
        state.answers[CI.churchId] = church.name;
        saveState();
      }
    } catch (e) { /* prefill is a nice-to-have */ }
  }

  // ---------- Questions ----------
  function renderQuiz(){
    if (state.page >= PAGES) state.page = PAGES - 1;
    if (state.page < 0) state.page = 0;
    const start = state.page * PER_PAGE;
    const slice = ORDER.slice(start, start + PER_PAGE);
    let qs = '';
    slice.forEach((q, i) => {
      const num = start + i + 1;
      let opts = '';
      FJ.SCALE.forEach(s => {
        const checked = state.answers[q.id] === s.value ? ' checked' : '';
        opts += '<label title="' + esc(s.label) + '"><input type="radio" name="' + q.id + '" value="' + s.value + '"' + checked + ' aria-label="' + esc(s.label) + '"><span>' + s.value + '</span></label>';
      });
      qs += '<fieldset class="q" id="q-' + q.id + '" style="border:1px solid var(--line)">' +
              '<legend class="hidden">Statement ' + num + '</legend>' +
              '<span class="q-num">' + num + ' of ' + ORDER.length + '</span>' +
              '<p class="q-text">' + esc(q.text) + '</p>' +
              (q.id === q.categoryKey + '-' + (A.confirmIndex + 1) ? '<p class="q-hint">' + esc(FJ.CONFIRM_HINT) + '</p>' : '') +
              '<div class="scale" role="radiogroup">' + opts + '</div>' +
              '<div class="scale-ends"><span>Never true</span><span>Consistently true</span></div>' +
              '<label class="notyet"><input type="radio" name="' + q.id + '" value="' + FJ.NOT_YET + '"' + (state.answers[q.id] === FJ.NOT_YET ? ' checked' : '') + '><span>' + esc(FJ.NOT_YET_LABEL) + '</span></label>' +
            '</fieldset>';
    });
    const isLast = state.page === PAGES - 1;
    // Five-Fold only: "which role do you take in a group?" on the last page.
    const GR = A.groupRole;
    const roleHtml = (isLast && GR) ?
      '<fieldset class="q role-q" id="q-' + GR.id + '" style="border:1px solid var(--line)">' +
        '<legend class="hidden">Last question</legend>' +
        '<span class="q-num">One last question</span>' +
        '<p class="q-text">' + esc(GR.prompt) + '</p>' +
        '<div class="role-opts">' + GR.options.map(o =>
          '<label class="role-opt"><input type="radio" name="' + GR.id + '" value="' + o.key + '"' + (state.answers[GR.id] === o.key ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>').join('') +
        '</div>' +
      '</fieldset>' : '';
    app.innerHTML =
      '<div class="progress-shell"><div class="wrap">' +
        '<div class="progress-text"><span>' + esc(A.shortTitle) + ' · Page ' + (state.page + 1) + ' of ' + PAGES + '</span><span id="pct"></span></div>' +
        '<div class="progress"><div id="bar"></div></div>' +
        // Answer key, on every page, lined up with the 1–5 buttons below.
        '<div class="scale-key" aria-hidden="true">' + FJ.SCALE.map(s => '<span><b>' + s.value + '</b>' + esc(KEY_LABELS[s.value] || s.label) + '</span>').join('') + '</div>' +
      '</div></div>' +
      '<div class="wrap">' +
        (state.page === 0 ? '<p class="legend">Answer based on what\'s true of you <b>now</b>, not what you hope will be true. The key at the top stays with you on every page. If a statement is about something you haven\'t had the opportunity to do, choose <b>' + esc(FJ.NOT_YET_LABEL) + '</b>. It won\'t count against you.</p>' : '') +
        qs + roleHtml +
        '<div class="quiz-error" id="quizErr"></div>' +
        '<div class="quiz-nav">' +
          '<button class="btn btn-light" id="backBtn">' + (state.page === 0 ? 'Back to intro' : 'Back') + '</button>' +
          '<button class="btn btn-dark" id="nextBtn">' + (isLast ? 'See my results' : 'Next') + '</button>' +
        '</div>' +
      '</div>';
    updateProgress();

    app.querySelectorAll('.q input[type=radio]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.answers[inp.name] = (GR && inp.name === GR.id) ? inp.value : parseInt(inp.value, 10);
        delete state.answers[FJ.PICK_ID]; // answers changed, so any tie-breaker pick is stale
        saveState();
        const box = document.getElementById('q-' + inp.name);
        if (box) box.classList.remove('missing');
        document.getElementById('quizErr').textContent = '';
        updateProgress();
      });
    });
    document.getElementById('backBtn').onclick = () => {
      if (state.page === 0) { renderIntro(); return; }
      state.page--; saveState(); renderQuiz(); scrollTop();
    };
    document.getElementById('nextBtn').onclick = () => {
      const missing = slice.filter(q => !FJ.isValidAnswer(state.answers[q.id]));
      if (isLast && GR && !GR.options.some(o => o.key === state.answers[GR.id])) missing.push({ id: GR.id });
      if (missing.length) {
        missing.forEach(q => document.getElementById('q-' + q.id).classList.add('missing'));
        document.getElementById('quizErr').textContent = 'Please answer every statement on this page.';
        document.getElementById('q-' + missing[0].id).scrollIntoView({ behavior:'smooth', block:'center' });
        return;
      }
      if (!isLast) { state.page++; saveState(); renderQuiz(); scrollTop(); return; }
      const result = FJ.scoreAnswers(TYPE, state.answers);
      if (!result.complete) {
        // Shouldn't happen, but if an earlier page has a gap, jump to it.
        const firstGap = ORDER.findIndex(q => !FJ.isValidAnswer(state.answers[q.id]));
        state.page = firstGap < 0 ? PAGES - 1 : Math.floor(firstGap / PER_PAGE); saveState(); renderQuiz(); scrollTop();
        return;
      }
      state.finished = true; saveState();
      finish();
    };
    scrollTop();
  }

  function updateProgress(){
    const n = answeredCount();
    const pct = Math.round(n / ORDER.length * 100);
    const bar = document.getElementById('bar'); if (bar) bar.style.width = pct + '%';
    const t = document.getElementById('pct'); if (t) t.textContent = pct + '% complete';
  }

  // ---------- Finish: sign-in wall → save → results ----------
  async function finish(){
    const pre = FJ.scoreAnswers(TYPE, state.answers);
    if (pre.needsPick) { renderPick(pre.tieBreak); return; }
    if (!user) { renderWall(); return; }
    if (!churchInfoDone()) { renderAboutYou(finish); return; }
    const result = FJ.scoreAnswers(TYPE, state.answers);
    const result_answers = Object.assign({}, state.answers);
    app.innerHTML = '<div class="loading">Saving your results…</div>';
    let saveFailed = false;
    try {
      const { data, error } = await sb.from('gift_assessment_results').insert({
        user_id: user.id,
        assessment_type: TYPE,
        question_version: FJ.QUESTION_VERSION,
        answers: state.answers,
        scores: result.scores,
        ranked: result.ranked
      }).select('id, answers, scores, ranked, created_at').single();
      if (error) throw error;
      lastResult = data;
      clearState();
    } catch (e) {
      console.error('Saving assessment failed', e);
      saveFailed = true; // keep answers in this browser so nothing is lost
    }
    renderResults({ id: saveFailed ? null : (lastResult && lastResult.id), answers:result_answers, scores:result.scores, ranked:result.ranked, created_at:new Date().toISOString() }, saveFailed);
  }

  // Tie-breaker: shown only when gifts tie across the top-N cutoff.
  function renderPick(tb){
    const word = ['', 'one', 'two', 'three'];
    const many = TYPE === 'gifts' ? 'gifts' : 'offices';
    const topWord = A.topCount === 3 ? 'three' : 'two';
    const lockedNames = FJ.listNames(TYPE, tb.locked);
    const single = tb.slots === 1;
    const chosen = () => Array.from(app.querySelectorAll('.pick-opt input:checked')).map(i => i.value);
    app.innerHTML =
      '<section><div class="wrap"><div class="card pick-card">' +
        '<div class="eyebrow">One more question</div>' +
        '<h2 style="margin-top:8px">These ' + many + ' tied</h2>' +
        '<p class="muted">' + (tb.locked.length ? esc(lockedNames) + (tb.locked.length > 1 ? ' are' : ' is') + ' in your top ' + topWord + '. ' : '') +
          'These ' + tb.tied.length + ' ' + many + ' scored exactly the same for ' + (single ? 'the last spot' : 'the last ' + word[tb.slots] + ' spots') + '. ' +
          '<b>Which ' + (single ? 'one energizes' : word[tb.slots] + ' energize') + ' you most?</b></p>' +
        '<div class="pick-opts">' + tb.tied.map(k => {
          const c = FJ.categoryByKey(TYPE, k);
          return '<label class="pick-opt"><input type="' + (single ? 'radio' : 'checkbox') + '" name="pick" value="' + k + '"><span><b>' + esc(c.name) + '</b><small>' + esc(c.path || c.functions[0] || '') + '</small></span></label>';
        }).join('') + '</div>' +
        '<div class="small" id="pickStatus" style="margin:10px 0; min-height:20px; color:var(--ember-dark)">' + (single ? '' : 'Choose ' + word[tb.slots] + '.') + '</div>' +
        '<div class="quiz-nav">' +
          '<button class="btn btn-light" id="pickBack">Review my answers</button>' +
          '<button class="btn btn-dark" id="pickGo" disabled>See my results</button>' +
        '</div>' +
      '</div></div></section>';
    const go = document.getElementById('pickGo');
    app.querySelectorAll('.pick-opt input').forEach(inp => inp.addEventListener('change', () => {
      let sel = chosen();
      if (!single && sel.length > tb.slots) { inp.checked = false; sel = chosen(); }
      go.disabled = sel.length !== tb.slots;
      document.getElementById('pickStatus').textContent = single ? '' : (sel.length === tb.slots ? '' : 'Choose ' + word[tb.slots] + ' (' + sel.length + ' selected).');
    }));
    go.onclick = () => {
      state.answers[FJ.PICK_ID] = chosen();
      state.finished = true; saveState();
      finish();
    };
    document.getElementById('pickBack').onclick = () => { state.finished = false; state.page = PAGES - 1; saveState(); renderQuiz(); };
    scrollTop();
  }

  const AUTOSTART_KEY = 'fj-assessment-autostart-' + TYPE;
  function setAutostart(on){ try { if (on) localStorage.setItem(AUTOSTART_KEY, String(Date.now())); else localStorage.removeItem(AUTOSTART_KEY); } catch(e) {} }
  function takeAutostart(){
    try {
      const t = parseInt(localStorage.getItem(AUTOSTART_KEY) || '0', 10);
      localStorage.removeItem(AUTOSTART_KEY);
      return t > 0 && Date.now() - t < 30 * 60 * 1000; // only right after a sign-in started here
    } catch(e) { return false; }
  }

  function renderWall(mode){
    const atStart = mode === 'start';
    const appleSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.19-1.73-1.36-.14-2.65.8-3.34.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.63 1.11 8.8.73 1.06 1.6 2.25 2.75 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.33-3.55zM14.18 6.13c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.59-2.57 1.32-.56.65-1.06 1.69-.93 2.69.98.08 1.98-.5 2.59-1.23z"/></svg>';
    const gSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.92l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1z"/><path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77z"/></svg>';
    app.innerHTML =
      '<section class="wall"><div class="wrap"><div class="card">' +
        '<div class="eyebrow">' + (atStart ? 'Before you start' : 'You finished') + '</div>' +
        '<h2 style="margin-top:8px">' + (atStart ? 'Sign in to start' : 'Sign in to see your results') + '</h2>' +
        '<p class="muted">' + (atStart
          ? 'Sign in first so your answers and results are saved to your account. You can come back to them anytime, on any device, and share them with your pastor.'
          : 'Your answers are saved on this device. Sign in and we\'ll save your results to your account so you can come back to them anytime and share them with your pastor.') + '</p>' +
        '<div class="auth-btns">' +
          '<button class="btn btn-light" id="googleBtn">' + gSvg + 'Continue with Google</button>' +
          '<button class="btn btn-dark" id="appleBtn">' + appleSvg + 'Continue with Apple</button>' +
        '</div>' +
        '<p class="small muted" style="margin-top:16px; max-width:360px; margin-left:auto; margin-right:auto">By signing in, you\'ll also get occasional emails from Following Jesus with encouragement and resources to grow in your gifts. You can unsubscribe anytime.</p>' +
        '<p class="small muted" style="margin-top:12px"><button type="button" id="editBtn" style="background:none;border:0;color:var(--ember-dark);cursor:pointer;text-decoration:underline;font-size:14px;padding:0">' + (atStart ? 'Back' : 'Go back and review my answers') + '</button></p>' +
      '</div></div></section>';
    // No hash or query in redirectTo, so the OAuth return lands cleanly.
    const redirectTo = window.location.origin + window.location.pathname;
    document.getElementById('googleBtn').onclick = () => sb.auth.signInWithOAuth({ provider:'google', options:{ redirectTo, queryParams:{ prompt:'select_account' } } });
    document.getElementById('appleBtn').onclick = () => sb.auth.signInWithOAuth({ provider:'apple', options:{ redirectTo } });
    document.getElementById('editBtn').onclick = atStart
      ? () => { setAutostart(false); renderIntro(); }
      : () => { state.finished = false; state.page = PAGES - 1; saveState(); renderQuiz(); };
    scrollTop();
  }

  // ---------- Results ----------
  function resourceListHtml(list){
    if (!list || !list.length) return '';
    return '<ul class="res-list">' + list.map(r =>
      '<li><a href="' + esc(r.url) + '"' + (/^https?:/.test(r.url) ? ' target="_blank" rel="noopener"' : '') + '><b>' + esc(r.label) + '</b><span>' + esc(r.note || '') + '</span></a></li>'
    ).join('') + '</ul>';
  }

  function renderResults(res, saveFailed){
    const ranked = (res.ranked || []).filter(k => FJ.categoryByKey(TYPE, k));
    const top = ranked.slice(0, A.topCount);
    const dateStr = res.created_at ? new Date(res.created_at).toLocaleDateString(undefined, { year:'numeric', month:'long', day:'numeric' }) : '';
    const noun = TYPE === 'gifts' ? 'gift' : 'office';
    // "Haven't had the chance yet" answers, per gift/office (older results have none).
    const na = res.answers ? FJ.notYetCounts(TYPE, res.answers) : {};
    const naTotal = Object.values(na).reduce((t, v) => t + v, 0);
    const perCat = A.categories[0].questions.length;

    let topHtml = '';
    const topCards = [];
    top.forEach((key, i) => {
      const c = FJ.categoryByKey(TYPE, key);
      const score = res.scores[key] || 0;
      const card =
        '<div class="card top-card">' +
          '<span class="rank-badge">' + (i === 0 ? 'Your top ' + noun : '#' + (i + 1)) + '</span>' +
          '<h2>' + esc(c.name) + '</h2>' +
          '<div class="confirmed-by" data-confirm-key="' + key + '"></div>' +
          '<p class="score-line">' + score + ' of ' + MAX + ' · ' + esc(FJ.bandFor(TYPE, score)) + ' · ' + esc(c.scripture) + '</p>' +
          (c.path ? '<p class="path-line">' + esc(c.path) + '</p>' : '') +
          (FJ.isThin(TYPE, na[key] || 0) ? '<p class="thin-note">Based on fewer statements: you hadn\'t had the chance yet for ' + na[key] + ' of ' + perCat + '. As you get more chances to serve, retake this to see how it grows.</p>' : '') +
          '<p>' + esc(c.description) + '</p>' +
          '<h3 style="margin-top:14px">How you can put this ' + (TYPE === 'gifts' ? 'gift' : 'calling') + ' to use</h3>' +
          '<ul class="functions">' + c.functions.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
          (c.characters && c.characters.length ? '<h3 style="margin-top:18px">' + (TYPE === 'gifts' ? 'Biblical Stories to Study for your Gift' : 'Biblical characters to study') + '</h3><ul class="functions chars">' + c.characters.map(ch => '<li><b>' + esc(ch.name) + '</b> <span class="muted">· ' + esc(ch.ref) + '</span></li>').join('') + '</ul>' : '') +
          (FJ.resourcesFor(key).length ? '<h3 style="margin-top:18px">Grow in this ' + noun + '</h3>' + resourceListHtml(FJ.resourcesFor(key)) : '') +
        '</div>';
      topCards.push(card);
      topHtml += card;
    });

    const topScore = top.length ? (res.scores[top[0]] || 0) : 0;
    const ties = FJ.tieSummary(TYPE, res.scores, ranked, res.answers);
    const tieNoteText = FJ.tieNote(TYPE, ties);
    let barsHtml = '';
    ranked.forEach((key, i) => {
      const c = FJ.categoryByKey(TYPE, key);
      const score = res.scores[key] || 0;
      const pct = Math.max(4, Math.round(score / MAX * 100));
      barsHtml +=
        '<div class="bar-row">' +
          '<span class="bar-name">' + esc(c.name) + '</span>' +
          '<span class="bar-score">' + (score < perCat ? 'No answers yet' : score + '/' + MAX + ' · ' + esc(FJ.bandFor(TYPE, score)) + (FJ.isThin(TYPE, na[key] || 0) ? ' · fewer answers' : '') + (ties.kind && ties.group.indexOf(key) > -1 ? ' · tied' : '')) + '</span>' +
          '<div class="bar-track"><div class="bar-fill' + (i < A.topCount ? ' top' : '') + '" style="width:' + pct + '%"></div></div>' +
        '</div>';
    });
    const bandKey = A.bands.map((b, i) => {
      const hi = i === 0 ? MAX : A.bands[i - 1].min - 1;
      const lo = Math.max(b.min, A.categories[0].questions.length);
      return '<span><b>' + esc(b.label) + '</b> ' + lo + '–' + hi + '</span>';
    }).join('');

    // Five-Fold: the role they said they take in a group.
    let roleNoteHtml = '';
    if (A.groupRole && res.answers && res.answers[A.groupRole.id]) {
      const opt = A.groupRole.options.find(o => o.key === res.answers[A.groupRole.id]);
      if (opt) {
        const inTop = top.indexOf(opt.key) > -1;
        roleNoteHtml = '<div class="card role-card"><h3>The role you take in a group</h3><p style="margin:0">You said: <b>' + esc(opt.label.replace(/\.$/, '')) + '</b> (' + esc(FJ.categoryByKey(TYPE, opt.key).name) + '). ' +
          (inTop ? 'That lines up with your results.' : 'That\'s different from your top results, which is worth talking through with your pastor. Sometimes the role we take is the one that was needed, and sometimes it shows a calling that\'s still emerging.') + '</p></div>';
      }
    }

    const keepGrowingHtml = resourceListHtml([
      IN_APP ? { label:'Back to the Following Jesus app', note:'Daily devotionals, prayer, and discipleship', url:'/app' }
             : { label:'The Following Jesus app', note:'Free daily devotionals, prayer, and discipleship', url:'https://qrco.de/fjapp' },
      FJ.LINKS.book,
      { label:'Take the ' + OTHER.title, note:OTHER.categories.length + ' ' + (OTHER.type === 'gifts' ? 'spiritual gifts' : 'offices') + ' · about ' + OTHER.minutes + ' minutes', url:OTHER.path }
    ]);
    const compareNote = 'These scores compare your ' + (TYPE === 'gifts' ? 'gifts' : 'offices') + ' to each other. If several look high, lean into your top ' + (A.topCount === 3 ? 'three' : 'two') + ' first.';
    // Printed / "Save as PDF" layout (hidden on screen): summary → all scores →
    // one page per top result → keep growing + remember.
    const printPages =
      '<section class="print-only print-page pp-scores"><div class="wrap">' +
        '<h2>All your scores</h2>' +
        '<p class="small muted" style="margin:0 0 8px">' + esc(compareNote) + '</p>' +
        '<div class="band-key">' + bandKey + '</div>' +
        '<div class="card"><div class="bars">' + barsHtml + '</div></div>' +
        (tieNoteText ? '<p class="pp-tie">' + esc(tieNoteText) + '</p>' : '') +
        roleNoteHtml +
      '</div></section>' +
      topCards.map(card => '<section class="print-only print-page pp-detail pp-' + TYPE + '"><div class="wrap">' + card + '</div></section>').join('') +
      '<section class="print-only print-page pp-growth"><div class="wrap">' +
        '<h2>Keep growing</h2>' + keepGrowingHtml +
        '<h2 style="margin-top:22px">Remember</h2>' + bestUseHtml() +
      '</div></section>';
    app.innerHTML =
      '<div class="hero"><div class="wrap">' +
        '<div class="eyebrow">Your results' + (dateStr ? ' · ' + esc(dateStr) : '') + '</div>' +
        '<h1>' + esc(A.shortTitle) + ' results</h1>' +
        '<p>' + resultsGreeting() + '</p>' +
      '</div></div>' +
      '<section><div class="wrap">' +
        (saveFailed ? '<div class="save-warn">We couldn\'t save these results to your account just now. Your answers are still on this device, so refresh the page to try again.</div>' : '') +
        (naTotal >= Math.ceil(ORDER.length * 0.2) ? '<div class="card notyet-card"><h3>Still discovering</h3><p style="margin:0">You answered <b>' + esc(FJ.NOT_YET_LABEL) + '</b> to ' + naTotal + ' of ' + ORDER.length + ' statements. That\'s completely okay! Gifts often show up as you step out and serve. Try serving in a few different areas at your church, then come back and retake this to see what God is growing in you.</p></div>' : '') +
        topHtml +
        roleNoteHtml +
        (tieNoteText ? '<div class="card tie-card"><h3>Some of your scores are tied</h3><p style="margin:0">' + esc(tieNoteText) + '</p></div>' : '') +
        '<div class="card keep-card no-print">' +
          '<h3>Keep a copy of your results</h3>' +
          '<p class="small muted" style="margin:0 0 14px">Email them to yourself to forward to your pastor, or save them as a PDF.</p>' +
          '<div class="btn-row">' +
            (user && user.email ? '<button class="btn btn-dark" id="emailBtn">Email my results</button>' : '') +
            (IN_APP ? '' : '<button class="btn btn-light" id="pdfBtn">Save as PDF</button>') +
          '</div>' +
          '<div class="small" id="emailStatus" style="margin-top:10px; min-height:20px; color:var(--ember-dark)"></div>' +
        '</div>' +
      '</div></section>' +
      '<section style="padding-top:0"><div class="wrap">' +
        '<h2>All your scores</h2>' +
        '<p class="small muted" style="margin:0 0 12px">These scores compare your ' + (TYPE === 'gifts' ? 'gifts' : 'offices') + ' to each other. If several look high, lean into your top ' + (A.topCount === 3 ? 'three' : 'two') + ' first.</p>' +
        '<div class="band-key">' + bandKey + '</div>' +
        '<div class="card"><div class="bars">' + barsHtml + '</div></div>' +
        (res.id ? '<div id="feedbackSlot"></div>' : '') +
      '</div></section>' +
      '<section style="padding-top:0"><div class="wrap">' +
        '<div class="card soon">' +
          '<div class="eyebrow">Confirm your results</div>' +
          '<h2 style="margin-top:8px">Invite your pastor to confirm your results</h2>' +
          '<p>' + (TYPE === 'gifts'
            ? 'Gifts are affirmed in community, and confirmed by your pastor and those God has placed over you. Invite your pastor or a mature Christian leader to confirm your top gifts. Their voice matters more than any score.'
            : 'Calling is delegated by the Holy Spirit, affirmed in community, and confirmed or released by those who already serve in the five-fold offices. Invite your pastor or a leader serving in these offices to confirm your results.') + '</p>' +
          (res.id ? '<div id="confirmSlot"></div>' : '<p style="margin-bottom:0">Once your results are saved, you\'ll be able to invite up to 3 people here.</p>') +
        '</div>' +
      '</div></section>' +
      '<section style="padding-top:0"><div class="wrap">' +
        '<h2>Keep growing</h2>' +
        keepGrowingHtml +
      '</div></section>' +
      '<section style="padding-top:0"><div class="wrap">' +
        '<h2>Remember</h2>' + bestUseHtml() +
        '<div class="card invite-card no-print" style="margin-top:22px">' +
          '<h3>Invite a friend to take the assessment</h3>' +
          '<p class="small muted" style="margin:0 0 14px">This sends them a link to the free ' + esc(A.title) + ' so they can discover their own gifts. Your results are not shared.</p>' +
          '<button class="btn btn-light" id="inviteBtn">Invite a friend</button>' +
          '<div class="small" id="inviteStatus" style="margin-top:10px; min-height:20px; color:var(--ember-dark)"></div>' +
        '</div>' +
        '<div class="btn-row no-print" style="margin-top:22px">' +
          '<button class="btn btn-dark" id="retakeBtn">Retake the assessment</button>' +
        '</div>' +
      '</div></section>' +
      // Print-only pages go last in the page so on-screen lookups find the visible copies first.
      printCoverHtml(top, res, dateStr, ties) + printPages;

    if (res.id) fillConfirmSlot(res.id, top);
    if (res.id) fillFeedbackSlot(res.id, top);
    document.getElementById('retakeBtn').onclick = () => { clearState(); startQuiz(); };
    document.getElementById('inviteBtn').onclick = inviteFriend;
    const eb = document.getElementById('emailBtn');
    if (eb) eb.onclick = emailResults;
    const pb = document.getElementById('pdfBtn');
    if (pb) pb.onclick = () => window.print();
    scrollTop();
  }

  // One-page summary that prints first (hidden on screen), so people can keep
  // or hand someone just their top results. The full results follow on page 2.
  function printCoverHtml(top, res, dateStr, ties){
    const meta = (user && user.user_metadata) || {};
    const name = String(meta.full_name || meta.name || '').trim();
    const gifts = TYPE === 'gifts';
    const verse = gifts
      ? { text: FJ.BEST_USE_NOTE.verses[0].text, ref: FJ.BEST_USE_NOTE.verses[0].ref }
      : { text: 'So Christ himself gave the apostles, the prophets, the evangelists, the pastors and teachers, to equip his people for works of service, so that the body of Christ may be built up.', ref: 'Ephesians 4:11–12' };
    const items = top.map((key, i) => {
      const c = FJ.categoryByKey(TYPE, key);
      const score = res.scores[key] || 0;
      return '<div class="pc-item">' +
          '<div class="pc-rank">' + (i === 0 ? 'Top ' + (gifts ? 'gift' : 'office') : '#' + (i + 1)) + '</div>' +
          '<div class="pc-name">' + esc(c.name) + '</div>' +
          '<div class="pc-meta">' + score + ' of ' + MAX + ' · ' + esc(FJ.bandFor(TYPE, score)) + ' · ' + esc(c.scripture) + '</div>' +
          (c.path ? '<div class="pc-path">' + esc(c.path) + '</div>' : '') +
          '<ul>' + c.functions.slice(0, A.topCount === 3 ? 3 : 4).map(f => '<li>' + esc(f.replace(/\s*\([^)]*\d+:\d+[^)]*\)\s*$/, '')) + '</li>').join('') + '</ul>' +
        '</div>';
    }).join('');
    return '<section class="print-only print-cover" aria-hidden="true">' +
        '<div class="pc-brand">Following Jesus</div>' +
        '<div class="pc-eyebrow">' + esc(A.title) + (dateStr ? ' · ' + esc(dateStr) : '') + '</div>' +
        '<h1>' + (name ? esc(name) + (/s$/i.test(name) ? '\u2019' : '\u2019s') + ' ' : 'My ') + (gifts ? 'Spiritual Gifts' : 'Five-Fold Calling') + '</h1>' +
        '<p class="pc-lead">The top ' + (gifts ? 'spiritual gifts' : 'five-fold offices') + (name ? ' ' + esc(name.split(/\s+/)[0]) + ' is' : ' I\u2019m') + ' leaning toward right now.</p>' +
        items +
        // Short tie line for the cover (the full note is on the next pages).
        (ties && ties.kind ? '<p class="pc-note">Also tied at ' + ties.score + '/' + MAX + ': ' + esc(FJ.listNames(TYPE, ties.group.filter(k => top.indexOf(k) < 0))) + '</p>' : '') +
        '<div class="pc-verse">\u201C' + esc(verse.text) + '\u201D<span>' + esc(verse.ref) + '</span></div>' +
        '<div class="pc-foot">Take the free assessment at followingjesus.com' + esc(A.path) + '</div>' +
      '</section>';
  }

  // Results header: "Hi Samuel, here are the spiritual gifts you're leaning toward right now…"
  function resultsGreeting(){
    const meta = (user && user.user_metadata) || {};
    const first = String(meta.full_name || meta.name || '').trim().split(/\s+/)[0];
    const what = TYPE === 'gifts' ? 'spiritual gifts' : 'five-fold offices';
    const use = TYPE === 'gifts' ? 'your gifts' : 'your calling';
    return esc((first ? 'Hi ' + first + ', here' : 'Here') + ' are the ' + what + ' you\'re leaning toward right now. Let this be a starting point for you to use ' + use + ' to build up the body of Christ!');
  }

  // ---------- "How accurate was this?" feedback ----------
  // One response per saved result. Shown until answered, then a thank-you.
  // Wording lives here (not assessment-data.js) since it isn't part of scoring.
  const FEEDBACK_ACCURACY = [
    { v:1, label:'Not at all' }, { v:2, label:'A little' }, { v:3, label:'Somewhat' }, { v:4, label:'Mostly' }, { v:5, label:'Very accurate' }
  ];
  const FEEDBACK_TOPFIT = [
    { v:'yes', label:'Yes, that\'s me' }, { v:'somewhat', label:'Somewhat' }, { v:'no', label:'Not really' }
  ];
  async function fillFeedbackSlot(resultId, topKeys){
    const slot = document.getElementById('feedbackSlot');
    if (!slot || !user) return;
    try {
      const { data: existing } = await sb.from('gift_assessment_feedback').select('id').eq('result_id', resultId).maybeSingle();
      if (existing) { slot.innerHTML = '<div class="card feedback-card"><p style="margin:0">Thanks for your feedback on these results.</p></div>'; return; }
    } catch (e) { return; } // table not there yet: just don't show the box
    const noun = TYPE === 'gifts' ? 'gifts' : (topKeys.length > 1 ? 'offices' : 'office');
    const topNames = topKeys.map(k => FJ.categoryByKey(TYPE, k).name).join(', ');
    const pills = (name, opts) => '<div class="pill-row" role="radiogroup">' + opts.map(o =>
      '<label class="pill"><input type="radio" name="' + name + '" value="' + o.v + '"><span>' + esc(o.label) + '</span></label>').join('') + '</div>';
    slot.innerHTML =
      '<div class="card feedback-card">' +
        '<h3>How accurate was this?</h3>' +
        '<p class="small muted" style="margin:0 0 16px">Three quick questions. Your answers help us improve the assessment.</p>' +
        '<p class="fb-q">1. How well did these results describe you?</p>' + pills('fbAccuracy', FEEDBACK_ACCURACY) +
        '<p class="fb-q">2. Do your top ' + noun + ' (' + esc(topNames) + ') feel right?</p>' + pills('fbTopFit', FEEDBACK_TOPFIT) +
        '<p class="fb-q">3. Anything that felt off, or questions that were confusing? <span class="muted">(optional)</span></p>' +
        '<textarea id="fbComment" rows="3" maxlength="2000" placeholder="For example, a gift you expected to see, or a statement that was hard to answer"></textarea>' +
        '<div style="margin-top:14px"><button class="btn btn-dark" id="fbSubmit" disabled>Send feedback</button></div>' +
        '<div class="small" id="fbStatus" style="margin-top:10px; min-height:20px; color:var(--ember-dark)"></div>' +
      '</div>';
    const submit = document.getElementById('fbSubmit');
    const val = name => { const el = slot.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; };
    slot.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener('change', () => { submit.disabled = !(val('fbAccuracy') && val('fbTopFit')); }));
    submit.onclick = async () => {
      const status = document.getElementById('fbStatus');
      submit.disabled = true; status.textContent = 'Sending…';
      const { error } = await sb.from('gift_assessment_feedback').insert({
        result_id: resultId,
        user_id: user.id,
        assessment_type: TYPE,
        accuracy: parseInt(val('fbAccuracy'), 10),
        top_fit: val('fbTopFit'),
        comment: (document.getElementById('fbComment').value || '').trim() || null
      });
      if (error && !/duplicate|unique/i.test(error.message || '')) { status.textContent = "Couldn't send that. Please try again."; submit.disabled = false; return; }
      slot.innerHTML = '<div class="card feedback-card"><h3>Thank you!</h3><p style="margin:0">Your feedback helps us make this assessment better for everyone.</p></div>';
    };
  }

  // ---------- Pastor / five-fold confirmation ----------
  // Up to 3 invitations per result. Invitees get a private link (no sign-in)
  // to /confirm-gifts, where they mark the top results Yes / Somewhat / Not yet.
  const CONFIRM_LABELS = { yes: 'Yes, I see this in you', somewhat: 'Somewhat', not_yet: 'Not yet', cant_observe: 'No ability to observe' };
  async function fillConfirmSlot(resultId, topKeys){
    const slot = document.getElementById('confirmSlot');
    if (!slot || !user) return;
    let rows = [];
    try {
      await sb.auth.getSession();
      const { data, error } = await sb.rpc('get_my_gift_confirmations', { p_result_id: resultId });
      if (error) throw error;
      rows = data || [];
    } catch (e) { slot.innerHTML = ''; return; } // not set up yet: show nothing

    // Mark top gifts that someone confirmed with "Yes".
    document.querySelectorAll('[data-confirm-key]').forEach(el => {
      const names = rows.filter(r => r.out_status === 'confirmed' && (r.out_ratings || {})[el.dataset.confirmKey] === 'yes').map(r => r.out_confirmer_name);
      el.innerHTML = names.length ? '<span class="confirmed-chip">✓ Confirmed by ' + esc(names.join(', ')) + '</span>' : '';
    });

    const listHtml = rows.map(r => {
      const done = r.out_status === 'confirmed';
      return '<div class="conf-row">' +
        '<div class="conf-row-head"><b>' + esc(r.out_confirmer_name) + '</b>' + (r.out_confirmer_role ? ' <span class="conf-role">' + esc(r.out_confirmer_role) + '</span>' : '') +
          '<span class="conf-state' + (done ? ' done' : '') + '">' + (done ? 'Confirmed' : 'Invited · waiting') + '</span></div>' +
        (done ? '<div class="conf-ratings">' + topKeys.map(k => '<span>' + esc(FJ.categoryByKey(TYPE, k).name) + ': <b>' + esc(CONFIRM_LABELS[(r.out_ratings || {})[k]] || '—') + '</b></span>').join('') + '</div>' +
          (r.out_comment ? '<div class="conf-note">“' + esc(r.out_comment) + '”</div>' : '') : '') +
      '</div>';
    }).join('');
    const left = 3 - rows.length;
    slot.innerHTML =
      (rows.length ? '<div class="conf-list">' + listHtml + '</div>' : '') +
      (left > 0
        ? '<div class="conf-form">' +
            '<div class="conf-form-title">' + (rows.length ? 'Invite someone else' : 'Who should confirm your results?') + ' <span>(' + left + ' of 3 left)</span></div>' +
            '<input type="text" id="confName" maxlength="120" placeholder="Their name (e.g. Pastor Jurgen)">' +
            '<input type="email" id="confEmail" maxlength="320" placeholder="Their email">' +
            '<input type="text" id="confRole" maxlength="120" placeholder="Role (optional, e.g. Lead Pastor)">' +
            '<button class="btn btn-ember" id="confSend">Send invitation</button>' +
            '<div class="share-status" id="confSendStatus"></div>' +
          '</div>'
        : '<p class="small" style="color:#a8a399;margin:12px 0 0">You\'ve invited 3 people, the most for one result.</p>');

    const btn = document.getElementById('confSend');
    if (btn) btn.onclick = async () => {
      const status = document.getElementById('confSendStatus');
      const name = document.getElementById('confName').value.trim();
      const email = document.getElementById('confEmail').value.trim();
      const role = document.getElementById('confRole').value.trim();
      if (!name || !email) { status.textContent = 'Please add their name and email.'; return; }
      btn.disabled = true; status.textContent = 'Sending…';
      try {
        const { data } = await sb.auth.getSession();
        const tok = data && data.session && data.session.access_token;
        const resp = await fetch('/.netlify/functions/send-gift-confirmation-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (tok || '') },
          body: JSON.stringify({ result_id: resultId, invites: [{ name, email, role }] })
        });
        const body = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(body.error || 'Something went wrong');
        await fillConfirmSlot(resultId, topKeys);
        const s2 = document.getElementById('confSendStatus') || document.querySelector('#confirmSlot .conf-list');
        if (s2 && s2.id === 'confSendStatus') s2.textContent = 'Invitation sent to ' + name + '.';
      } catch (e) { status.textContent = "Couldn't send: " + e.message; btn.disabled = false; }
    };
  }

  // ---------- Invite a friend (shares the assessment link only) ----------
  function inviteFriend(){ openShare(); }

  // ---------- Share this assessment (pop-up: text, email, social, copy link) ----------
  // Shares the assessment link only, never anyone's results. The link carries
  // utm tags so the Website admin page can show how many visits came from shares.
  const SHARE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:0 0 auto"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>';

  function shareLink(){
    return window.location.origin + A.path + '?utm_source=share&utm_medium=assessment&utm_campaign=' + encodeURIComponent(TYPE);
  }
  function shareText(){
    return 'I found a free ' + A.title + ' from Following Jesus. It helps you discover how God has gifted you. Take it here:';
  }
  function injectShareCss(){
    if (document.getElementById('fjShareCss')) return;
    const st = document.createElement('style'); st.id = 'fjShareCss';
    st.textContent =
      '#fjShare{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);}' +
      '#fjShare .sh-card{background:#f6f4ef;color:#1c1a17;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,.3);max-height:92vh;overflow:auto;}' +
      '@media (min-width:560px){#fjShare{align-items:center;}#fjShare .sh-card{border-radius:18px;padding-bottom:20px;}}' +
      '#fjShare .sh-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:4px;}' +
      '#fjShare h3{margin:0;font-size:19px;line-height:1.25;}' +
      '#fjShare .sh-x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:#57534d;padding:2px 6px;}' +
      '#fjShare .sh-sub{margin:0 0 14px;font-size:14px;color:#57534d;}' +
      '#fjShare .sh-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}' +
      '#fjShare .sh-opt{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #d9d3c7;border-radius:12px;padding:13px 14px;font:inherit;font-size:15px;font-weight:600;color:#1c1a17;text-decoration:none;cursor:pointer;text-align:left;}' +
      '#fjShare .sh-opt:active{transform:translateY(1px);}' +
      '#fjShare .sh-opt span.ic{width:30px;height:30px;border-radius:8px;background:#0a0a0a;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;flex:0 0 30px;}' +
      '#fjShare .sh-link{display:flex;gap:8px;margin-top:14px;}' +
      '#fjShare .sh-link input{flex:1;min-width:0;border:1.5px solid #d9d3c7;border-radius:10px;padding:11px 12px;font:inherit;font-size:14px;background:#fff;color:#1c1a17;}' +
      '#fjShare .sh-copy{border:0;border-radius:10px;background:#c89b3c;color:#0a0a0a;font:inherit;font-weight:700;padding:0 18px;cursor:pointer;}' +
      '#fjShare .sh-status{min-height:20px;margin-top:8px;font-size:13px;color:#8f6a1f;}';
    document.head.appendChild(st);
  }
  function openShare(){
    if (document.getElementById('fjShare')) return;
    injectShareCss();
    const url = shareLink(), text = shareText();
    const full = text + ' ' + url;
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const sms = 'sms:' + (isIOS ? '&' : '?') + 'body=' + encodeURIComponent(full);
    const mail = 'mailto:?subject=' + encodeURIComponent(A.title + ' from Following Jesus') + '&body=' + encodeURIComponent(full);
    const fb = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
    const tw = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
    const wa = 'https://wa.me/?text=' + encodeURIComponent(full);
    const opt = (href, ic, label, ext) => '<a class="sh-opt" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '><span class="ic">' + ic + '</span>' + label + '</a>';
    const box = document.createElement('div');
    box.id = 'fjShare'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Share this assessment');
    box.innerHTML =
      '<div class="sh-card">' +
        '<div class="sh-head"><h3>Share the ' + esc(A.title) + '</h3><button type="button" class="sh-x" aria-label="Close">&times;</button></div>' +
        '<p class="sh-sub">Send a friend the link to take it free. Your own results are never shared.</p>' +
        '<div class="sh-grid">' +
          opt(sms, '&#9993;', 'Text message', false) +
          opt(mail, '@', 'Email', false) +
          opt(fb, 'f', 'Facebook', true) +
          opt(tw, 'X', 'X (Twitter)', true) +
          opt(wa, 'W', 'WhatsApp', true) +
          (navigator.share ? '<button type="button" class="sh-opt" id="shMore"><span class="ic">&hellip;</span>More options</button>' : '') +
        '</div>' +
        '<div class="sh-link"><input type="text" readonly id="shUrl" value="' + esc(url) + '" aria-label="Link to share"><button type="button" class="sh-copy" id="shCopy">Copy link</button></div>' +
        '<div class="sh-status" id="shStatus" aria-live="polite"></div>' +
      '</div>';
    document.body.appendChild(box);
    const prevFocus = document.activeElement;
    const close = () => { document.removeEventListener('keydown', onKey); box.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    box.addEventListener('click', e => { if (e.target === box) close(); });
    box.querySelector('.sh-x').onclick = close;
    box.querySelector('.sh-x').focus();
    const status = box.querySelector('#shStatus');
    box.querySelector('#shCopy').onclick = async () => {
      try { await navigator.clipboard.writeText(url); status.textContent = 'Link copied. Paste it into a text, email or post.'; }
      catch (e) { const i = box.querySelector('#shUrl'); i.focus(); i.select(); status.textContent = 'Press and hold the link to copy it.'; }
    };
    const more = box.querySelector('#shMore');
    if (more) more.onclick = async () => { try { await navigator.share({ title: A.title, text, url }); } catch (e) {} };
  }

  // ---------- Email my results (sent to the signed-in email address) ----------
  async function emailResults(){
    const btn = document.getElementById('emailBtn');
    const status = document.getElementById('emailStatus');
    btn.disabled = true; status.textContent = 'Sending…';
    try {
      const { data } = await sb.auth.getSession();
      const token = data && data.session && data.session.access_token;
      const res = await fetch('/.netlify/functions/email-assessment-results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
        body: JSON.stringify({ type: TYPE })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Something went wrong');
      status.textContent = 'Sent to ' + (body.to || user.email) + '. Check your inbox (and spam folder) in a minute.';
      btn.textContent = 'Sent ✓';
    } catch (e) {
      status.textContent = "Couldn't send the email: " + e.message;
      btn.disabled = false;
    }
  }

  // ---------- Boot ----------
  async function loadLastResult(){
    if (!user) { lastResult = null; return; }
    try {
      const { data, error } = await sb.from('gift_assessment_results')
        .select('id, answers, scores, ranked, created_at')
        .eq('user_id', user.id).eq('assessment_type', TYPE)
        .order('created_at', { ascending:false }).limit(1);
      if (error) throw error;
      lastResult = data && data.length ? data[0] : null;
    } catch (e) { console.error('Loading results failed', e); lastResult = null; }
  }

  async function boot(){
    // Anonymous sessions (created by the app) don't count as signed in.
    const { data } = await sb.auth.getSession();
    const s = data && data.session;
    user = s && s.user && !s.user.is_anonymous ? s.user : null;
    renderTopLinks();

    // Clean OAuth leftovers out of the address bar.
    if (window.location.hash.indexOf('access_token') > -1 || /[?&]code=/.test(window.location.search)) {
      history.replaceState(null, '', window.location.pathname);
    }

    // Just came back from sign-in with a finished assessment → save + show results.
    if (user && state.finished && FJ.scoreAnswers(TYPE, state.answers).complete) { setAutostart(false); finish(); return; }
    // Just came back from "Sign in to start" → go straight into the questions.
    if (user && takeAutostart()) { if (state.finished) clearState(); startQuiz(); return; }

    await loadLastResult();
    // Profile pages link here with ?view=results to jump straight to them.
    if (lastResult && new URLSearchParams(window.location.search).get('view') === 'results') {
      renderResults({ id:lastResult.id, answers:lastResult.answers, scores:lastResult.scores, ranked:lastResult.ranked, created_at:lastResult.created_at });
      return;
    }
    renderIntro();
  }

  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') { user = null; renderTopLinks(); }
  });

  boot();
})();
