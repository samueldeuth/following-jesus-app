/* Grow Together: small groups going through a course or a reading plan (app.html).
   Anyone can host. Invites and chat work the same way as in the 365 app,
   but groups started there stay there.
   Uses app.html's supabaseClient, main, myId, render, topView, view and showApp* helpers. */
const Together = (() => {
  const LINK = 'https://followingjesus.com/app?together=';
  const PLANS = [['new_believer', '52 days'], ['hope', '52 days'], ['miracles', '52 days'], ['men', '52 days'], ['youth', '52 days'], ['kids', '52 days']];
  const TITLES = { hope: '52 Bible Verses on Hope', miracles: '52 Bible Verses on Miracles', new_believer: '52 Bible Verses for New Believers', kids: '52 Bible Verses to Teach Your Kids', men: '52 Bible Verses for Men', youth: '52 Bible Verses for Youth' };
  const COLORS = ['#8a6414', '#2b5a78', '#7a3b52', '#4a6b3a', '#5b4a8a', '#8a4a24', '#2f6d6a'];
  const P = {
    ch: '<path d="M9 6l6 6-6 6"/>', ok: '<path d="M5 13l4 4L19 7"/>', play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.8.2 5 2.3 5 5"/>',
    book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z"/>', drop: '<path d="M12 3c3.5 4.5 6 7.3 6 10.5a6 6 0 0 1-12 0C6 10.3 8.5 7.5 12 3z"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', send: '<path d="M12 19V5M6 11l6-6 6 6"/>'
  };
  const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const first = n => String(n || 'Friend').trim().split(/\s+/)[0];
  const $ = s => main.querySelector(s), all = (s, f) => main.querySelectorAll(s).forEach(f);
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  const OOPS = "That didn't go through. Check your connection and try again.";
  const why = e => /^(Please reword|Messages can|That’s a lot|Write something|Only the person|This group is full|That invite link|You already have|Check the date)/.test(e?.message || '') ? e.message + '.' : OOPS;
  const call = async (f, a) => { const { data, error } = await supabaseClient.rpc(f, a); if (error) throw error; return data; };
  const err = t => { const e = $('#tg-err'); if (e) e.textContent = t || ''; };
  let page = 'pick', gid = null, groups = null, sessions = null, chat = null, timer = null, drafts = {}, failed = {};

  // ---- small pieces ----
  // Courses go by session; reading plans go by day. The Following Jesus Course starts with an Introduction, then Session 1.
  const isCourse = g => g.plan_key === 'course' || g.plan_key === 'baptism';
  const sName = (g, n) => g.plan_key === 'course' ? (n === 1 ? 'Introduction' : 'Session ' + (n - 1)) : 'Session ' + n;
  const hue = id => COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const face = (m, cls = '', done = false) => `<span class="tg-av ${cls}" style="background:${hue(m.id || m.name)}">${esc(first(m.name)[0]?.toUpperCase() || '?')}${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${done ? `<u>${ic('ok')}</u>` : ''}</span>`;
  const row = (attr, icon, t, s, cls = '', end = '') => `<button type="button" class="tg-c tg-r ${cls}" ${attr}>${icon ? ic(icon) : ''}<span><span class="t">${t}</span><span class="s">${s}</span></span>${end || ic('ch')}</button>`;
  const put = html => { main.innerHTML = `<div class="tg">${html}</div>`; all('[data-go]', b => b.onclick = () => go(b.dataset.go, b.dataset.id || gid)); };
  const back = (to, label) => `<button type="button" class="tg-back" data-go="${to}">← ${label}</button>`;
  const title = t => { if (typeof showPageHeader === 'function') showPageHeader(t); };
  const top = () => { discipleBody.scrollTop = 0; window.scrollTo(0, 0); };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const group = id => (groups || []).find(g => g.id === id && g.status === 'joined');
  async function load() { groups = await call('together_list') || []; return groups; }
  async function loadSessions(g) {
    if (g.plan_key === 'baptism') return WB_STEPS.map((t, i) => ({ n: i + 1, long: `Session ${i + 1}: ${t}`, short: `${i + 1}: ${t}` }));
    if (sessions) return sessions;
    const { data: c } = await supabaseClient.from('courses').select('id').eq('url_path', 'course').maybeSingle();
    const { data } = await supabaseClient.from('sessions').select('id, title, sort_order, session_items(id, sort_order)').eq('course_id', c?.id).order('sort_order');
    const s = (data || []).map((x, i) => ({
      n: i + 1, long: x.title.replace(/^Following Jesus:\s*/, ''), short: x.title.replace(/^(Following Jesus:|Session)\s*/, ''),
      item: [...(x.session_items || [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.id
    }));
    if (s.length) sessions = s;
    return s;
  }
  // Where the group is today. A guide only: nobody is ever shown as behind.
  function where(g) {
    const p = g.start.split('-'), t = new Date(), days = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(+p[0], p[1] - 1, +p[2])) / 864e5);
    const mine = g.members[0]?.done || [];
    if (!isCourse(g)) return { n: Math.max(1, Math.min(g.total, days + 1)), label: days < 0 ? 'Starting soon' : 'Today', over: days >= g.total };
    if (!g.pace) { let n = 1; while (n < g.total && mine.includes(n)) n++; return { n, label: 'Next for you', over: mine.length >= g.total }; }
    return { n: Math.max(1, Math.min(g.total, Math.floor(days / g.pace) + 1)), label: g.pace === 7 ? 'This week' : 'Right now', over: g.members.length > 0 && g.members.every(m => m.done.length >= g.total) };
  }
  const lastLine = g => g.last ? `${g.last.mine ? 'You' : esc(first(g.last.name))}: ${esc(g.last.body)}` : 'Say hello to your group';
  const badge = g => g.new ? `<span class="tg-new">${g.new > 99 ? '99+' : g.new} new</span>` : '';

  // ---- moving around: each screen has its own address, so Back and refresh work ----
  function hash() { return page === 'join' ? 'disciple/join' : page === 'baptism' && !gid ? 'disciple/baptism' : 'disciple/together' + (page === 'pick' ? '' : `/${gid}${page === 'group' ? '' : '/' + page}`); }
  function fromHash(parts) {
    if (parts[1] === 'join' || parts[1] === 'baptism') { page = parts[1]; gid = null; return; }
    gid = parts[2] || null; page = !gid ? 'pick' : ['chat', 'people', 'ready', 'settings', 'baptism'].includes(parts[3]) ? parts[3] : 'group';
  }
  function go(p, id) {
    if (p === 'hub') { topView = 'hub'; view = 'home'; top(); return render(); }
    page = p; gid = id || null; topView = 'together'; view = 'home'; top(); return render();
  }
  async function draw() {
    stop();
    try {
      if (page === 'join') return await joinPage();
      if (page === 'pick') return pick();
      if (page === 'baptism') return await renderBaptismCourse(() => gid ? go('group', gid) : go('hub'), gid ? 'Group' : 'My Journey', group(gid) ? where(group(gid)).n - 1 : null);
      await load();
      if (!group(gid)) { await showAppAlert("That group was closed, or you're not in it anymore."); return go('hub'); }
      return await ({ ready, chat: chatPage, people, settings, group: groupPage }[page] || groupPage)(group(gid));
    } catch (e) {
      console.error('Together', e);
      title('Grow Together');
      put(`${back('hub', 'My Journey')}<p class="lead" style="margin-top:20px">${OOPS}</p><button type="button" class="tg-btn" id="tg-again">Try Again</button>`);
      $('#tg-again').onclick = draw;
    }
  }
  const busy = (b, t) => { b.disabled = true; b.dataset.t = b.dataset.t || b.innerHTML; if (t) b.textContent = t; return () => { b.disabled = false; b.innerHTML = b.dataset.t; }; };

  // ---- choose something, and the group is made ----
  function pick() {
    title('Grow Together');
    put(`${back('hub', 'My Journey')}<h1 tabindex="-1">What do you want to do together?</h1><p class="lead">Pick one, then send your friends a link.</p>
      ${row('data-plan="course"', 'play', 'Following Jesus Course', '9 sessions, about one a week', 'k')}
      ${row('data-plan="baptism"', 'drop', 'Water Baptism Course', '3 sessions to get ready for baptism')}
      <div class="lab">Reading plans</div>${PLANS.map(([k, d]) => row(`data-plan="${k}"`, 'book', esc(TITLES[k]), d)).join('')}
      <a class="tg-c tg-r" href="https://followingjesus.com/365" target="_blank" rel="noopener">${ic('book')}<span><span class="t">365 Days with Jesus</span><span class="s">Has its own groups. Opens the 365 app</span></span>${ic('ch')}</a>
      <p class="tg-err" id="tg-err" role="alert"></p>
      <div class="lab">Were you invited?</div><button type="button" class="tg-link" id="tg-code">Paste an invite link</button>`);
    all('[data-plan]', b => b.onclick = () => start(b.dataset.plan, b));
    $('#tg-code').onclick = async () => {
      const v = (await showAppPrompt('Paste the link your friend sent you', 'https://followingjesus.com/app?together=...') || '').trim();
      if (!v) return;
      const c = (v.match(/together=([a-z0-9]+)/i) || v.match(/^([a-z0-9]{16,})$/i) || [])[1];
      if (!c) return err("That doesn't look like an invite link. Ask your friend to send it again.");
      ls.set('fj_pending_together', c); go('join');
    };
  }
  async function start(key, b) {
    const un = b ? busy(b) : () => {};
    err();
    try { const id = await call('together_start', { p_plan_key: key, p_start: iso(new Date()) }); await go('ready', id); }
    catch (e) { un(); main.querySelector('#tg-err') ? err(why(e)) : showAppAlert(why(e)); }
  }

  // ---- your group is ready: send the link ----
  async function share(g, b, copyOnly) {
    err();
    const un = busy(b);
    try {
      const code = g.code || (g.code = await call('get_group_invite_code', { p_group: g.id })), url = LINK + code;
      const text = `Want to follow Jesus together? I started ${isCourse(g) ? 'a group for the free ' + g.title : 'a group to read "' + g.title + '"'}. Tap to join me: ${url}`;
      un();
      if (!copyOnly && navigator.share) { navigator.share({ text }).catch(() => {}); return; }
      try { await navigator.clipboard.writeText(copyOnly ? url : text); b.textContent = 'Copied'; setTimeout(un, 1800); }
      catch (e) { await showAppAlert(url); }
    } catch (e) { un(); err(why(e)); }
  }
  const nameField = g => `<label for="tg-name">Group name</label><input type="text" id="tg-name" maxlength="40" value="${esc(g.name)}">`;
  const paceField = g => !isCourse(g) ? '' : `<label for="tg-pace">How fast?</label><select id="tg-pace">${[[7, 'One session a week'], [3, 'Two sessions a week'], ['', 'Everyone at their own pace']].map(([v, t]) => `<option value="${v}"${(g.pace || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select><p class="s" style="margin:8px 4px 0!important">It's only a guide. Nobody falls behind, and anyone can go ahead.</p>`;
  function wireFields(g) {
    const n = $('#tg-name'), p = $('#tg-pace');
    if (n) n.onchange = async () => {
      const v = n.value.trim(); err();
      if (!v) { n.value = g.name; return; }
      if (v === g.name) return;
      try { g.name = await call('rename_reading_group', { p_group: g.id, p_name: v }); all('[data-gname]', x => x.textContent = g.name); } catch (e) { n.value = g.name; err(why(e)); }
    };
    if (p) p.onchange = async () => { err(); const old = g.pace; g.pace = p.value ? +p.value : null; try { await call('together_pace', { p_group: g.id, p_pace: g.pace }); } catch (e) { g.pace = old; p.value = old || ''; err(why(e)); } };
  }
  function ready(g) {
    title('Grow Together');
    put(`${back('pick', 'Back')}<h1 tabindex="-1">Your group is ready</h1><p class="lead">Send the link to anyone you'd like to ${isCourse(g) ? 'go through the course' : 'read'} with.</p>
      <div class="tg-c"><span class="t" data-gname>${esc(g.name)}</span><span class="s">${esc(g.title)}. ${g.members.length === 1 ? '1 person' : g.members.length + ' people'} so far.</span></div>
      <button type="button" class="tg-btn" id="tg-send">Send Invite Link</button><button type="button" class="tg-btn b2" id="tg-copy">Copy Link</button>
      <p class="tg-err" id="tg-err" role="alert"></p>${g.host === myId ? nameField(g) + paceField(g) : ''}
      <button type="button" class="tg-btn b2" data-go="group" style="margin-top:26px">Go to the Group</button>`);
    $('#tg-send').onclick = e => share(g, e.currentTarget); $('#tg-copy').onclick = e => share(g, e.currentTarget, true);
    wireFields(g);
  }

  // ---- the group ----
  async function groupPage(g) {
    title('Together');
    const c = isCourse(g), bap = g.plan_key === 'baptism', w = where(g), ss = c ? await loadSessions(g) : null, s = c ? ss[w.n - 1] : null;
    const allDone = n => g.members.every(m => m.done.includes(n));
    const count = n => { const d = g.members.filter(m => m.done.includes(n)).length; return allDone(n) ? (g.members.length > 1 ? 'All done' : 'Done') : d ? `${d} of ${g.members.length}` : n === w.n + 1 ? 'Next' : ''; };
    const line = x => `<div class="tg-st${x.n === w.n && !w.over ? ' now' : ''}">${esc(x.short)}<span>${count(x.n)}</span></div>`;
    const near = c ? ss.filter(x => x.n <= Math.max(4, w.n + 1) && x.n >= Math.min(w.n - 2, ss.length - 3)) : [];
    const heading = w.over ? (c ? 'You finished the course together!' : 'You finished the plan!') : c ? (s?.long || '') : `Day ${w.n} of ${g.total}`;
    put(`<div class="tg-head">${back('hub', 'My Journey')}${g.host === myId ? '<button type="button" class="tg-link" data-go="settings">Settings</button>' : ''}</div><h1 tabindex="-1">${esc(g.name)}</h1><p class="lead" style="margin-bottom:16px">${esc(g.title)}</p>
      <div class="tg-c">${w.over ? '' : `<div class="lab" style="margin:2px 0 6px">${w.label}</div>`}<span class="t" style="font-size:22px">${esc(heading)}</span>
        <div class="tg-ppl">${g.members.map(m => { const d = w.over ? m.done.length >= g.total : m.done.includes(w.n); return `<span>${face(m, '', d)}${m.id === myId ? 'You' : esc(first(m.name))}${d ? '<span class="sr" style="position:absolute;clip-path:inset(50%)"> finished</span>' : ''}</span>`; }).join('')}</div>
        ${w.over ? '' : bap ? `<button type="button" class="tg-btn" data-go="baptism">Open ${sName(g, w.n)}</button>` : c ? `<a class="tg-btn" href="https://followingjesus.com/course${s?.item ? '?item=' + s.item : ''}" target="_blank" rel="noopener">Open ${w.n === 1 ? 'the Introduction' : 'Session ' + (w.n - 1)}</a>` : `<button type="button" class="tg-btn" id="tg-open">Open Day ${w.n}</button>`}</div>
      ${row(`data-go="chat"`, 'chat', 'Chat', `<span class="one" style="display:block">${lastLine(g)}</span>`, '', badge(g))}
      ${c ? `<div class="tg-c" style="padding:6px 18px" id="tg-list">${near.map(line).join('')}${near.length < ss.length ? `<button type="button" class="tg-link" id="tg-all" style="padding:0">See all ${ss.length} sessions</button>` : ''}</div>` : ''}
      <div class="tg-two"><button type="button" class="tg-btn b2" id="tg-send">Invite Friends</button><button type="button" class="tg-btn b2" data-go="people">People</button></div>
      <p class="tg-err" id="tg-err" role="alert"></p>
      ${g.host === myId ? row('data-go="settings"', 'gear', 'Group Settings', `Change the name${c ? ' or pace' : ''}, or close the group`) : '<button type="button" class="tg-link bad" id="tg-leave" style="margin-top:10px">Leave this group</button>'}`);
    wireEnd(g);
    $('#tg-send').onclick = e => share(g, e.currentTarget);
    if ($('#tg-open')) $('#tg-open').onclick = () => { if (window.fjRTOpenDay) window.fjRTOpenDay(g.plan_key, w.n); };
    if ($('#tg-all')) $('#tg-all').onclick = () => { $('#tg-list').innerHTML = ss.map(line).join(''); };
  }

  // ---- settings (host only): name, pace, close, or hand it over ----
  function settings(g) {
    if (g.host !== myId) return go('group', g.id);
    title('Together');
    put(`${back('group', 'Group')}<h1 tabindex="-1">Group Settings</h1><p class="lead" data-gname>${esc(g.name)}</p>
      ${nameField(g)}${paceField(g)}<button type="button" class="tg-btn" id="tg-save" style="margin-top:20px">Save</button><p class="tg-err" id="tg-err" role="alert"></p>
      <div class="lab">Finished with this group?</div>
      <div class="tg-c"><span class="t">Close the group</span><span class="s">It ends for everyone, and the chat and invite link stop working. Everyone keeps their own progress.</span><button type="button" class="tg-btn b2 bad" id="tg-close">Close Group</button></div>
      ${g.members.length > 1 ? '<button type="button" class="tg-link" id="tg-leave">Leave, and let someone else host</button>' : ''}`);
    wireFields(g); wireEnd(g);
    // The fields save on their own as they change. Save is there so nobody has to wonder.
    $('#tg-save').onclick = async e => {
      const n = $('#tg-name'), v = n.value.trim(); if (!v) return err('Give the group a name.');
      const un = busy(e.currentTarget); err();
      try { if (v !== g.name) g.name = await call('rename_reading_group', { p_group: g.id, p_name: v }) || v; go('group', g.id); } catch (x) { un(); err(why(x)); }
    };
  }
  function wireEnd(g) {
    const end = async (q, yes, f) => { if (!(await showAppConfirm(q, { yesLabel: yes }))) return; err(); try { await call(f, { p_group: g.id }); go('hub'); } catch (e) { err(why(e)); } };
    if ($('#tg-close')) $('#tg-close').onclick = () => end(`Close ${g.name}?${g.members.length > 1 ? ` It ends for all ${g.members.length} of you, and the chat goes away.` : ''} This can't be undone.`, 'Close Group', 'together_close');
    if ($('#tg-leave')) $('#tg-leave').onclick = () => end(`Leave ${g.name}?${g.host === myId ? ' Someone else in the group will become the host.' : ''}`, 'Leave', 'together_leave');
  }

  // ---- people ----
  async function people(g) {
    title('Together');
    const host = g.host === myId;
    const { data } = await supabaseClient.from('discipleship_blocked_users').select('blocked_id').eq('blocker_id', myId);
    const blocked = new Set((data || []).map(r => r.blocked_id)), unit = isCourse(g) ? 'session' : 'day';
    put(`${back('group', 'Group')}<h1 tabindex="-1">People</h1><p class="lead" data-gname>${esc(g.name)}</p>
      ${g.members.map(m => `<div class="tg-c"><div class="tg-r">${face(m)}<span><span class="t">${m.id === myId ? 'You' : esc(m.name)}</span><span class="s">${m.id === g.host ? 'Host. ' : ''}${m.done.length ? `${m.done.length} ${unit}${m.done.length > 1 ? 's' : ''} finished` : 'Just getting started'}</span></span></div>
        ${m.id === myId ? '' : `<div class="tg-acts" style="padding:4px 0 0 56px"><button type="button" class="tg-link" data-block="${m.id}" data-on="${blocked.has(m.id) ? '' : 1}">${blocked.has(m.id) ? 'Unblock' : 'Block'}</button>${host ? `<button type="button" class="tg-link bad" data-kick="${m.id}">Remove</button>` : ''}</div>`}</div>`).join('')}
      <button type="button" class="tg-btn b2" id="tg-send">Invite Friends</button><p class="tg-err" id="tg-err" role="alert"></p>`);
    $('#tg-send').onclick = e => share(g, e.currentTarget);
    const act = async (q, yes, f) => { if (q && !(await showAppConfirm(q, { yesLabel: yes }))) return; err(); try { await f(); } catch (e) { err(why(e)); } };
    const nm = id => first(g.members.find(m => m.id === id)?.name);
    all('[data-block]', b => b.onclick = () => act(b.dataset.on ? `Block ${nm(b.dataset.block)}? You won't see their messages. They won't be told.` : '', 'Block', async () => { await call('block_group_member', { p_user: b.dataset.block, p_on: !!b.dataset.on }); await draw(); }));
    all('[data-kick]', b => b.onclick = () => act(`Remove ${nm(b.dataset.kick)} from the group? They won't see the chat anymore. Your old invite link will stop working too.`, 'Remove', async () => { await call('remove_from_reading_group', { p_group: g.id, p_user: b.dataset.kick }); await draw(); }));
  }

  // ---- chat ----
  function stop() { clearTimeout(timer); timer = null; }
  const scroller = () => discipleBody.scrollHeight > discipleBody.clientHeight + 4 && getComputedStyle(discipleBody).overflowY !== 'visible' ? discipleBody : document.scrollingElement;
  const toEnd = () => { const s = scroller(); s.scrollTop = s.scrollHeight; };
  const onChat = id => topView === 'together' && page === 'chat' && gid === id && !!$('#tg-log') && document.getElementById('discipleModal').classList.contains('open');
  function log(id) {
    const day = d => { const t = new Date(d), n = new Date(), k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5); return k === 0 ? 'Today' : k === 1 ? 'Yesterday' : t.toLocaleDateString(undefined, k < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric' }); };
    let d = '', who = '', h = chat.more ? '<div style="text-align:center"><button type="button" class="tg-link" id="tg-more">Earlier messages</button></div>' : '';
    if (!chat.messages.length) h += '<p class="lead" style="text-align:center;margin:40px 10px">No messages yet. Say hello!</p>';
    chat.messages.forEach(m => {
      const x = day(m.at); if (x !== d) { h += `<div class="tg-day">${x}</div>`; d = x; who = ''; }
      const open = chat.open === m.id;
      h += `<div class="tg-m${m.mine ? ' me' : ''}">${m.mine ? '' : face({ id: m.user_id, name: m.name, photo: m.photo }, 'sm')}<div>${m.mine || who === m.user_id ? '' : `<b>${esc(first(m.name))}</b>`}<button type="button" class="tg-x" data-m="${m.id}" aria-expanded="${open}">${esc(m.body)}</button>
        ${open ? `<div class="tg-acts">${m.can_delete ? `<button type="button" class="tg-link bad" data-del="${m.id}">Delete</button>` : ''}${m.mine ? '' : `<button type="button" class="tg-link" data-rep="${m.id}">Report</button><button type="button" class="tg-link" data-blk="${m.user_id}">Block ${esc(first(m.name))}</button>`}</div>` : ''}</div></div>`;
      who = m.user_id;
    });
    $('#tg-log').innerHTML = h;
    all('[data-m]', b => b.onclick = () => { chat.open = chat.open === b.dataset.m ? null : b.dataset.m; log(id); });
    const cut = f => { chat.messages = chat.messages.filter(f); log(id); };
    const act = async (q, yes, f) => { if (!(await showAppConfirm(q, { yesLabel: yes }))) return; err(); try { await f(); } catch (e) { err(why(e)); } };
    all('[data-del]', b => b.onclick = () => act('Delete this message for everyone?', 'Delete', async () => { await call('delete_group_message', { p_message: b.dataset.del }); cut(m => m.id !== b.dataset.del); }));
    all('[data-rep]', b => b.onclick = () => act("Report this message? We'll read it and decide what to do. You won't see it anymore.", 'Report', async () => { await call('report_group_message', { p_message: b.dataset.rep }); cut(m => m.id !== b.dataset.rep); await showAppAlert("Thank you. We'll look at that message."); }));
    all('[data-blk]', b => b.onclick = () => act("Block this person? You won't see their messages. They won't be told.", 'Block', async () => { await call('block_group_member', { p_user: b.dataset.blk, p_on: true }); cut(m => m.user_id !== b.dataset.blk); }));
    if ($('#tg-more')) $('#tg-more').onclick = async e => {
      busy(e.currentTarget); const s = scroller(), was = s.scrollHeight;
      try { const o = await call('group_chat', { p_group: id, p_before: chat.messages[0].at }); chat.messages = o.messages.concat(chat.messages); chat.more = o.more; if (onChat(id)) { const y = s.scrollTop; log(id); s.scrollTop = y + s.scrollHeight - was; } }
      catch (x) { err(OOPS); log(id); }
    };
  }
  async function pull(id, down) {
    const d = await call('group_chat', { p_group: id });
    if (!onChat(id)) return;
    const s = scroller(), near = s.scrollHeight - s.scrollTop - s.clientHeight < 160, old = chat?.messages || [], f = d.messages[0];
    const keep = f ? old.filter(m => m.at < f.at) : [], joined = keep.length && old.some(m => m.id === f.id);
    const nx = { messages: (joined ? keep : []).concat(d.messages), more: joined ? chat.more : d.more, open: chat?.open };
    if (!down && chat && JSON.stringify(nx) === JSON.stringify(chat)) return;
    chat = nx; log(id); if (down || near) toEnd();
  }
  async function chatPage(g) {
    title('Together');
    chat = null;
    put(`${back('group', esc(g.name))}<p class="s" style="text-align:center;margin:0 10px!important">Everyone in the group can read this, including people who join later.</p>
      <div id="tg-log" role="log" aria-label="Messages"><p class="lead" style="text-align:center;margin:40px 10px">Loading…</p></div>
      <p class="tg-err" id="tg-err" role="alert"></p>
      <div class="tg-comp"><textarea id="tg-msg" maxlength="1000" rows="1" aria-label="Write a message" placeholder="Write a message">${esc(drafts[g.id] || '')}</textarea><button type="button" id="tg-post" aria-label="Send">${ic('send')}</button></div>`);
    const t = $('#tg-msg'), b = $('#tg-post');
    const grow = () => { t.style.height = '50px'; t.style.height = Math.min(140, t.scrollHeight + 3) + 'px'; };
    t.oninput = () => { drafts[g.id] = t.value; grow(); }; if (t.value) grow();
    b.onclick = async () => {
      const v = t.value.trim(); if (!v) return;
      err(); b.disabled = true;
      // The same message keeps the same id, so trying again after a weak signal can't post it twice.
      const f = failed[g.id]?.v === v ? failed[g.id] : (failed[g.id] = { v, id: uuid() });
      try { await call('post_group_message', { p_group: g.id, p_body: v, p_id: f.id }); delete failed[g.id]; drafts[g.id] = ''; t.value = ''; grow(); await pull(g.id, true).catch(() => {}); }
      catch (e) { err(why(e)); }
      b.disabled = false;
    };
    const tick = async () => {
      if (!onChat(g.id)) return stop();
      if (!document.hidden) try { await pull(g.id); } catch (e) { if (/Group not found/.test(e?.message)) { stop(); return go('hub'); } }
      if (onChat(g.id)) timer = setTimeout(tick, 8000);
    };
    await pull(g.id, true);
    stop(); timer = setTimeout(tick, 8000);
  }
  function uuid() {
    const a = crypto.getRandomValues(new Uint8Array(16)); a[6] = a[6] & 15 | 64; a[8] = a[8] & 63 | 128;
    return [...a].map(x => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
  }

  // ---- invite link: what a friend sees ----
  async function joinPage() {
    title('Following Jesus');
    document.getElementById('syncStatusBadge')?.classList.remove('show');   // means nothing to someone who hasn't signed in yet
    const code = ls.get('fj_pending_together');
    put('<p class="lead" style="text-align:center;margin-top:60px">Opening your invitation…</p>');
    const gone = `<div class="tg-inv"><h1 tabindex="-1">This link isn't working anymore</h1><p class="lead">Ask your friend to send you a new one.</p></div><button type="button" class="tg-btn" data-go="hub">Go to My Journey</button>`;
    if (!code) return put(gone);
    const [i, { data: { session } }] = await Promise.all([call('together_invite', { p_code: code }), supabaseClient.auth.getSession()]);
    if (!i) { ls.set('fj_pending_together'); ls.set('fj_together_go'); return put(gone); }
    const real = !!session?.user && session.user.is_anonymous !== true && !!(await dSafeGet('account'));
    if (real) { myId = session.user.id; }
    const join = async () => {
      const id = await call('join_group_by_invite', { p_code: code });
      ls.set('fj_pending_together'); ls.set('fj_together_go');
      return go('group', id);
    };
    if (real && (i.joined || ls.get('fj_together_go'))) { ls.set('fj_together_go'); try { return await join(); } catch (e) { put(`<p class="tg-err" style="margin-top:40px!important">${esc(why(e))}</p><button type="button" class="tg-btn" data-go="hub">Go to My Journey</button>`); return; } }
    const c = isCourse(i), n = i.names, more = i.count - Math.min(2, n.length);
    const who = n.length < 2 ? `${n[0] || i.host} is in` : n.length === 2 && !more ? `${n[0]} and ${n[1]} are in` : `${n[0]}, ${n[1]} and ${more} more are in`;
    put(`<div class="tg-inv"><div class="tg-faces">${n.slice(0, 3).map(x => face({ name: x })).join('')}</div>
      <h1 tabindex="-1">${esc(i.host)} invited you to follow Jesus together</h1>
      <p class="lead" style="margin-top:12px">${i.plan_key === 'baptism' ? "You'll get ready for water baptism side by side: three sessions with simple action steps, and a group chat. It's free." : c ? "You'll take the Following Jesus Course side by side: short videos, memory verses and a group chat. It's free." : `You'll read "${esc(i.title)}" side by side, with a group chat. It's free.`}</p></div>
      <div class="tg-c"><span class="t">${esc(i.name)}</span><span class="s">${esc(who)}.</span></div>
      ${real ? '<button type="button" class="tg-btn" id="tg-join">Join the Group</button>' : '<button type="button" class="tg-btn" id="tg-g">Join with Google</button><button type="button" class="tg-btn b2" id="tg-a">Join with Apple</button>'}
      <p class="tg-err" id="tg-err" role="alert"></p>
      <p class="s" style="text-align:center;margin:16px 12px 0!important">The group can see your name, photo and which ${c ? 'sessions' : 'days'} you've finished.</p>
      ${real ? '<div style="text-align:center"><button type="button" class="tg-link" id="tg-no">Not now</button></div>' : ''}`);
    if (real) {
      $('#tg-join').onclick = async e => { err(); const un = busy(e.currentTarget, 'Joining…'); try { await join(); } catch (x) { un(); err(why(x)); } };
      $('#tg-no').onclick = () => { ls.set('fj_pending_together'); go('hub'); };
    } else {
      const signIn = f => () => { ls.set('fj_together_go', '1'); ls.set('fj_oauth_return_to', 'together'); f(); };
      $('#tg-g').onclick = signIn(handleGoogleAuth); $('#tg-a').onclick = signIn(handleAppleAuth);
    }
  }

  // ---- what My Journey shows: your groups, invitations, and the way in ----
  async function hub() {
    let g; try { g = await load(); } catch (e) { return null; }   // not set up yet, or offline: My Journey still works
    const mine = g.filter(x => x.status === 'joined'), asked = g.filter(x => x.status === 'invited');
    const state = x => { const w = where(x); return w.over ? 'Finished' : isCourse(x) ? sName(x, w.n) : 'Day ' + w.n; };
    return {
      top: asked.map(x => `<div class="tg-c"><span class="t">${esc(x.from)} invited you</span><span class="s">${esc(x.name)}: ${esc(x.title)}</span><div class="tg-two"><button type="button" class="tg-btn" data-yes="${x.id}">Join</button><button type="button" class="tg-btn b2" data-no="${x.id}">No Thanks</button></div></div>`).join('')
        + mine.map(x => row(`data-go="group" data-id="${x.id}"`, 'people', esc(x.name), `${esc(x.title)}. ${state(x)}`, '', badge(x))).join('')
        + row('data-go="pick"', 'people', mine.length ? 'Start Another Group' : 'Grow Together', 'Take a course or read a plan with friends', 'k')
    };
  }
  function wireHub() {
    all('[data-go]', b => b.onclick = () => go(b.dataset.go, b.dataset.id));
    const answer = (b, yes) => async () => { const un = busy(b); try { await call('respond_reading_group', { p_group: b.dataset.yes || b.dataset.no, p_accept: yes }); yes ? go('group', b.dataset.yes) : render(true); } catch (e) { un(); showAppAlert(why(e)); } };
    all('[data-yes]', b => b.onclick = answer(b, true)); all('[data-no]', b => b.onclick = answer(b, false));
  }

  return { go, draw, hash, fromHash, hub, wireHub, stop, start, row, pending: () => ls.get('fj_pending_together'), setPending: c => ls.set('fj_pending_together', c) };
})();
