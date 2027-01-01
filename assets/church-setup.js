/* Guided church setup for church-admin-dashboard.html: five skippable steps, a
   "Finish setting up" card, and the team invite links (also used in Settings).
   Uses supabaseClient, myChurch, allRows, currentAdminId and extractYoutubeId from that page. */
const ChurchSetup = (() => {
  const STEPS = [
    ['page','Your page','<path d="M4 5h16v14H4z"/><path d="M4 15l4-4 4 4 3-3 5 5"/><circle cx="15.5" cy="9" r="1.3"/>'],
    ['welcome','Welcome','<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>'],
    ['groups','Groups','<circle cx="9" cy="9" r="3"/><path d="M3 19c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M15.5 6.3a3 3 0 0 1 0 5.4M17.5 14.5c2.2.6 3.5 2.2 3.5 4.5"/>'],
    ['leaders','Leaders','<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>'],
    ['share','Invite','<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v8h14v-8"/>']
  ];
  const COLORS = [['#3E82F7','Blue'],['#1F3A5F','Navy'],['#2F7D4F','Green'],['#0F766E','Teal'],['#6D4BB8','Purple'],['#A92B4B','Red'],['#B4521E','Orange'],['#17191D','Black']];
  const COLOR0 = '#3E82F7';
  let st = null, groups = [], admins = [], leaders = {};
  const $ = s => document.querySelector(s);
  const all = (s, f) => document.querySelectorAll(s).forEach(f);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const OK = '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>', NO = '<circle cx="12" cy="12" r="9"/>';
  const rpc = async (n, a) => { const { data, error } = await supabaseClient.rpc(n, a); if (error) throw error; return data; };
  const err = t => { const e = $('#cs-err'); if (e) e.textContent = t || ''; };
  const courseUrl = g => `https://followingjesus.com/courses/${myChurch.slug}${g ? '?group=' + g : ''}`;
  const joinUrl = code => `https://followingjesus.com/join-team?code=${code}`;
  const live = () => myChurch.course_status === 'live';

  // ---- what's done: saved steps, plus anything the church already has in place ----
  const inPlace = {
    page: () => !!(myChurch.letter_image_url || myChurch.letter_video_youtube_id),
    welcome: () => !!myChurch.letter_body,
    groups: () => groups.length > 0,
    leaders: () => admins.length > 1 || groups.some(g => g.leader_id),
    share: () => allRows.some(r => r.student_id !== currentAdminId)
  };
  const done = k => st.setup.includes(k) || inPlace[k]();
  const left = () => STEPS.filter(([k]) => !done(k));
  const mark = async (k, on = true) => { st.setup = await rpc('church_setup_mark', { p_step: k, p_on: on }); };

  async function load() {
    const [s, a, g] = await Promise.all([
      supabaseClient.rpc('church_setup_state'),
      supabaseClient.rpc('get_church_admins_with_email', { p_church_id: myChurch.id }),
      supabaseClient.from('course_groups').select('*').eq('church_id', myChurch.id).order('name')
    ]);
    st = s.error ? null : s.data;
    admins = a.data || []; groups = g.data || [];
  }

  // ---- unsaved typing is kept in this tab, so moving between steps loses nothing ----
  const dk = k => `fj_setup_${myChurch.id}_${k}`;
  const draft = k => { try { return JSON.parse(sessionStorage.getItem(dk(k))) || {}; } catch (e) { return {}; } };
  const keep = (k, v) => { try { v ? sessionStorage.setItem(dk(k), JSON.stringify(v)) : sessionStorage.removeItem(dk(k)); } catch (e) {} };

  // ---- moving around: each step has its own address, so Back and refresh work ----
  const at = () => { const m = location.hash.match(/^#setup(?:-(\w+))?$/); return m ? (m[1] || 'start') : null; };
  const open = k => { const h = '#setup' + (k && k !== 'start' ? '-' + k : ''); location.hash === h ? draw() : location.hash = h; };
  const close = () => { history.pushState(null, '', location.pathname + location.search); init(); scrollTo(0, 0); };
  const next = k => { const n = STEPS[STEPS.findIndex(s => s[0] === k) + 1]; open(n ? n[0] : 'end'); };

  function head(k, title, why) {
    const i = STEPS.findIndex(s => s[0] === k);
    return `<p class="cs-count">Step ${i + 1} of ${STEPS.length}</p>
      <ol class="cs-track" aria-label="Setup steps">${STEPS.map(([s, l, p]) => `<li class="${s === k ? 'now' : done(s) ? 'done' : ''}"><button type="button" data-step="${s}"${s === k ? ' aria-current="step"' : ''}>${icon(done(s) && s !== k ? OK : p)}${l}${done(s) ? '<span class="sr"> (done)</span>' : ''}</button></li>`).join('')}</ol>
      <h2 tabindex="-1">${title}</h2><p class="why">${why}</p>`;
  }
  const foot = (label = 'Save and continue') => `<p class="cs-err" id="cs-err" role="alert"></p>
    <button type="button" class="cs-main" id="cs-go">${label}</button>
    <div class="cs-skip"><button type="button" class="cs-link" id="cs-skip">Skip for now</button><button type="button" class="cs-link" id="cs-later">Finish later</button></div>`;

  function bind(k, save) {
    all('[data-step]', b => b.onclick = () => open(b.dataset.step));
    if ($('#cs-skip')) $('#cs-skip').onclick = () => next(k);
    if ($('#cs-later')) $('#cs-later').onclick = close;
    $('#cs-go').onclick = async () => {
      const b = $('#cs-go'), t = b.textContent; err(); b.disabled = true; b.textContent = 'Saving…';
      try { if (await save() === false) return; keep(k); next(k); }
      catch (e) { err("That didn't save. Check your connection and try again."); }
      finally { b.disabled = false; b.textContent = t; }
    };
  }
  async function saveChurch(u) {
    const { data, error } = await supabaseClient.from('churches').update(u).eq('id', myChurch.id).select(CHURCH_COLS).maybeSingle();
    if (error || !data) throw error || new Error('not saved');
    myChurch = data;
  }
  const put = html => { const c = document.getElementById('content'); c.className = ''; c.innerHTML = `<div class="cs">${html}</div>`; c.firstChild.oninput = () => err(); };
  function copy(text, b) {
    const t = b.dataset.t || (b.dataset.t = b.textContent), say = m => { b.textContent = m; setTimeout(() => { b.textContent = t; }, 1800); };
    const old = () => { const x = document.createElement('textarea'); x.value = text; document.body.append(x); x.select(); const ok = document.execCommand('copy'); x.remove(); b.focus(); say(ok ? 'Copied' : 'Press and hold to copy'); };
    navigator.clipboard ? navigator.clipboard.writeText(text).then(() => say('Copied'), old) : old();
  }

  // ---- screens ----
  const SCREENS = {
    start() {
      const d = draft('start');
      put(`<h2 tabindex="-1">Let's set up ${esc(myChurch.name)}</h2>
        <p class="why">Five short steps get your Following Jesus course ready for your people. You can skip any of them and change your answers later.</p>
        <label for="cs-name">Your name</label><input type="text" id="cs-name" autocomplete="name" maxlength="80" value="${esc(d.name ?? st.my_name)}">
        <p class="hint">Setting this up for ${esc(myChurch.name)}. Wrong church, or the name needs fixing? <a href="mailto:info@followingjesusbook.com?subject=${encodeURIComponent('Church name: ' + myChurch.name)}">Email us</a>.</p>
        <p class="cs-err" id="cs-err" role="alert"></p>
        <button type="button" class="cs-main" id="cs-go">Get started</button>
        <div class="cs-skip"><button type="button" class="cs-link" id="cs-later">Not now, go to my dashboard</button></div>`);
      $('#cs-name').oninput = e => keep('start', { name: e.target.value });
      $('#cs-later').onclick = close;
      $('#cs-go').onclick = async () => {
        const n = $('#cs-name').value.trim();
        if (!n) return err('Add your name so your people know who is running the course.');
        if (n !== st.my_name) {
          const { error } = await supabaseClient.from('profiles').update({ full_name: n }).eq('id', currentAdminId);
          if (error) return err("That didn't save. Check your connection and try again.");
          st.my_name = n;
        }
        keep('start'); open((left()[0] || STEPS[0])[0]);
      };
    },

    page() {
      const d = Object.assign({ color: myChurch.primary_color || COLOR0, img: myChurch.letter_image_url || '', vid: myChurch.letter_video_youtube_id ? 'https://youtu.be/' + myChurch.letter_video_youtube_id : '' }, draft('page'));
      put(head('page', 'How should your page look?', "Add a photo or video your people will recognize, and your church's color. No photo handy? Leave it and your page still looks good.")
        + `<span class="lab">Photo</span><input type="file" id="cs-file" accept="image/*" class="sr"><button type="button" class="cs-2" id="cs-pick"></button> <button type="button" class="cs-link" id="cs-nopic">Remove</button>
        <p class="cs-ok" id="cs-up" role="status"></p>
        <label for="cs-vid">Or a YouTube video link</label><input type="text" id="cs-vid" inputmode="url" placeholder="https://youtube.com/watch?v=..." value="${esc(d.vid)}">
        <p class="hint">If you add both, people see the video.</p>
        <span class="lab">Color</span><div class="cs-colors">${COLORS.map(([c, n]) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${n}"></button>`).join('')}<label title="Pick your own"><input type="color" id="cs-any" aria-label="Pick your own color"></label></div>
        <div class="cs-prev" aria-hidden="true" id="cs-prev"></div>` + foot());
      const show = () => {
        const id = extractYoutubeId(d.vid.trim()), pic = id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : d.img;
        $('#cs-prev').innerHTML = `${pic ? `<img class="pic" src="${esc(pic)}" alt="">` : ''}<div class="in"><b>${esc(myChurch.letter_title || 'Welcome to ' + myChurch.name)}</b><i style="background:${esc(d.color)}">Start Course</i></div>`;
        $('#cs-pick').textContent = d.img ? 'Change photo' : 'Choose a photo'; $('#cs-nopic').hidden = !d.img;
        all('[data-c]', b => { const on = b.dataset.c.toLowerCase() === d.color.toLowerCase(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        const own = !COLORS.some(c => c[0].toLowerCase() === d.color.toLowerCase());
        $('#cs-any').parentNode.classList.toggle('on', own); if (/^#[0-9a-f]{6}$/i.test(d.color)) $('#cs-any').value = d.color;
      };
      const upd = o => { Object.assign(d, o); keep('page', d); show(); };
      all('[data-c]', b => b.onclick = () => upd({ color: b.dataset.c }));
      $('#cs-any').oninput = e => upd({ color: e.target.value });
      $('#cs-vid').oninput = e => upd({ vid: e.target.value });
      $('#cs-pick').onclick = () => $('#cs-file').click();
      $('#cs-nopic').onclick = () => upd({ img: '' });
      let busy = false;
      $('#cs-file').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        const say = t => { if ($('#cs-up')) $('#cs-up').textContent = t; };
        err(); busy = true; say('Uploading your photo…');
        try {
          const b = await shrink(f), path = `${myChurch.id}/${Date.now()}.jpg`;
          const { error } = await supabaseClient.storage.from('church-photos').upload(path, b, { contentType: 'image/jpeg' });
          if (error) throw error;
          d.img = supabaseClient.storage.from('church-photos').getPublicUrl(path).data.publicUrl; keep('page', d);
          if (at() === 'page') show(); say('Photo added.');
        } catch (x) { say(''); err(x.message === 'type' ? "That photo type didn't open. Try a JPG or PNG." : "That photo didn't upload. Check your connection and try again."); }
        busy = false; e.target.value = '';
      };
      show();
      bind('page', async () => {
        if (busy) { err('Your photo is still uploading. One moment.'); return false; }
        const v = d.vid.trim(), id = extractYoutubeId(v);
        if (v && !id) { err("That doesn't look like a YouTube link. Check it, or clear the box."); return false; }
        await saveChurch({ primary_color: d.color, letter_image_url: d.img || null, letter_video_youtube_id: id || null }); await mark('page');
      });
    },

    welcome() {
      const c = myChurch, none = !c.letter_title && !c.letter_body;
      const d = Object.assign({
        title: none ? `Welcome to ${c.name}!` : c.letter_title || '',
        body: c.letter_body || `We couldn't be more excited to welcome you to the family of God and to ${c.name}! This Following Jesus course will help you walk through the 7 essentials of following Jesus.\n\nOur prayer is that you would know Jesus in a personal and powerful way, and that you would experience the fresh, real, and powerful life of a follower of Jesus.\n\nGod bless you as you begin your new journey!`,
        who: c.letter_author_name || '', role: c.letter_author_title || ''
      }, draft('welcome'));
      const ids = { title: 'cs-t', body: 'cs-b', who: 'cs-w', role: 'cs-r' };
      put(head('welcome', 'What do you want to say to your people?', "This is the first thing they read. " + (c.letter_body ? "Here's what your page says now." : "We've written one you can use as it is, or make it your own."))
        + `<label for="cs-t">Title</label><input type="text" id="cs-t" value="${esc(d.title)}">
        <label for="cs-b">Message</label><textarea id="cs-b">${esc(d.body)}</textarea><p class="hint">Leave a blank line between paragraphs.</p>
        <label for="cs-w">Signed by</label><input type="text" id="cs-w" value="${esc(d.who)}" placeholder="Pastor's name">
        <label for="cs-r">Their title</label><input type="text" id="cs-r" value="${esc(d.role)}" placeholder="Lead Pastor">` + foot());
      Object.entries(ids).forEach(([k, i]) => $('#' + i).oninput = e => { d[k] = e.target.value; keep('welcome', d); });
      bind('welcome', async () => {
        const v = k => d[k].trim() || null;
        await saveChurch({ letter_title: v('title'), letter_body: v('body'), letter_author_name: v('who'), letter_author_title: v('role') }); await mark('welcome');
      });
    },

    groups() {
      const d = Object.assign({ mode: groups.length ? 'split' : 'one', name: '' }, draft('groups'));
      put(head('groups', 'Is everyone going through it together?', 'Most churches start with everyone together. Use groups if different leaders will each follow their own people.')
        + `<div role="radiogroup" aria-label="Groups"><label class="cs-choice"><input type="radio" name="g" value="one"${d.mode === 'one' ? ' checked' : ''}><span><b>Yes, one group</b><span>Everyone is in one list.</span></span></label>
        <label class="cs-choice"><input type="radio" name="g" value="split"${d.mode === 'split' ? ' checked' : ''}><span><b>No, we have groups</b><span>Such as Wednesday Night or Youth.</span></span></label></div>
        <div id="cs-split"${d.mode === 'split' ? '' : ' hidden'}>${groups.map(g => `<div class="cs-row"><div>${esc(g.name)}</div><button type="button" class="cs-link" data-rmg="${g.id}" aria-label="Remove ${esc(g.name)}">Remove</button></div>`).join('')}
        <label for="cs-g">Group name</label><div class="cs-add"><input type="text" id="cs-g" maxlength="80" placeholder="Wednesday Night" value="${esc(d.name)}"><button type="button" class="cs-2" id="cs-addg">Add</button></div></div>` + foot());
      all('[name=g]', r => r.onchange = () => { d.mode = r.value; keep('groups', d); $('#cs-split').hidden = d.mode !== 'split'; err(); });
      $('#cs-g').oninput = e => { d.name = e.target.value; keep('groups', d); };
      const add = async () => {
        const n = d.name.trim();
        if (!n) { err('Type a group name first.'); return false; }
        if (groups.some(g => g.name.toLowerCase() === n.toLowerCase())) { err(`You already have a group called ${n}.`); return false; }
        const { error } = await supabaseClient.from('course_groups').insert({ church_id: myChurch.id, name: n });
        if (error) throw error;
        d.name = ''; keep('groups', d); await load();
      };
      const redo = () => { SCREENS.groups(); $('#cs-g').focus(); };
      $('#cs-addg').onclick = () => { err(); add().then(r => r !== false && redo(), () => err("That didn't save. Check your connection and try again.")); };
      $('#cs-g').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#cs-addg').click(); } };
      all('[data-rmg]', b => b.onclick = async () => {
        const g = groups.find(x => x.id === b.dataset.rmg);
        if (!confirm(`Remove ${g.name}? Its people stay in your church and keep their progress.`)) return;
        if (g.leader_id) await supabaseClient.rpc('remove_group_leader', { target_group_id: g.id });
        const { error } = await supabaseClient.from('course_groups').delete().eq('id', g.id);
        if (error) return err("That didn't save. Check your connection and try again.");
        await load(); redo();
      });
      bind('groups', async () => {
        if (d.mode === 'split') {
          if (d.name.trim() && await add() === false) return false;
          if (!groups.length) { err('Add your first group, or choose "Yes, one group."'); return false; }
        } else if (groups.length) { err(`You have ${groups.length} group${groups.length > 1 ? 's' : ''} now. Choose "No, we have groups" to keep or remove them.`); return false; }
        await mark('groups');
      });
    },

    leaders() {
      const d = Object.assign({ mode: inPlace.leaders() || st.invites.length ? 'more' : 'me' }, draft('leaders'));
      put(head('leaders', "Who's helping you?", 'Each helper gets their own invite link. Nothing is sent until you send it to them.')
        + `<div role="radiogroup" aria-label="Helpers"><label class="cs-choice"><input type="radio" name="h" value="me"${d.mode === 'me' ? ' checked' : ''}><span><b>Just me for now</b><span>You can add people any time.</span></span></label>
        <label class="cs-choice"><input type="radio" name="h" value="more"${d.mode === 'more' ? ' checked' : ''}><span><b>I have people helping</b><span>Admins${groups.length ? ' or group leaders' : ''}.</span></span></label></div>
        <div id="cs-team"${d.mode === 'more' ? '' : ' hidden'}>${teamHtml()}</div>` + foot());
      all('[name=h]', r => r.onchange = () => { d.mode = r.value; keep('leaders', d); $('#cs-team').hidden = d.mode !== 'more'; err(); });
      bindTeam(() => SCREENS.leaders());
      bind('leaders', async () => {
        if (d.mode === 'more' && $('#cs-tn').value.trim()) { err(`Make ${$('#cs-tn').value.trim()}'s invite link first, or clear the name.`); return false; }
        await mark('leaders');
      });
    },

    share() {
      const u = courseUrl(), n = myChurch.name;
      const M = [
        ['Text message', `Hi! ${n} is going through Following Jesus, a free online course about the 7 essentials of following Jesus. You can start here: ${u}`],
        ['Email', `Subject: Join us in the Following Jesus course\n\nHi,\n\n${n} is going through a free online course called Following Jesus. It walks you through the 7 essentials of following Jesus, one short session at a time, and you can do it at your own pace.\n\nStart here:\n${u}\n\nYou'll sign in with Google or Apple so it can save your progress.\n\nWe'd love for you to join us!`],
        ['Announcement', `Whether you just said yes to Jesus or you've followed Him for years, we'd love for you to join us in the Following Jesus course. It's free and it's online, so you can go at your own pace. Scan the code on the screen to start today.`]
      ];
      put(head('share', live() ? 'Ready to share your link?' : 'Your link is almost ready', live() ? 'This is how your people join. Everyone who signs up here shows up on your dashboard.' : 'This is the link your people will use once enrollment is open.')
        + (live() ? '' : `<div class="cs-note"><p>Enrollment is turned off for ${esc(n)} right now, so no one new can join yet. Ask us to turn it on before you share your link.</p><a class="cs-2" href="mailto:info@followingjesusbook.com?subject=${encodeURIComponent('Please open enrollment for ' + n)}&body=${encodeURIComponent(`Hi,\n\nWe're ready to use the Following Jesus course. Please open enrollment for ${n}.\n\n${u}\n\nThank you,\n${st.my_name || ''}`)}">Ask us to open enrollment</a></div>`)
        + `<p class="cs-url">${esc(u.replace('https://', ''))}</p><button type="button" class="cs-2" data-copy="${esc(u)}">Copy link</button> ${navigator.share ? `<button type="button" class="cs-2" id="cs-share">Share</button> ` : ''}<a class="cs-2" href="${esc(u)}" target="_blank" rel="noopener">See your page</a>
        <div class="cs-qr"><div id="cs-qr"></div><div><b>QR code</b><p class="hint">For your slides, bulletin or a table sign.</p><button type="button" class="cs-link" id="cs-dl">Download</button></div></div>`
        + (groups.length ? `<div class="cs-box"><span class="lab">Group links</span><p class="hint">People who join with a group's link go straight into that group.</p>${groups.map(g => `<div class="cs-row"><div>${esc(g.name)}</div><button type="button" class="cs-2" data-copy="${esc(courseUrl(g.id))}" aria-label="Copy the ${esc(g.name)} link">Copy link</button></div>`).join('')}</div>` : '')
        + `<div class="cs-box"><span class="lab">Ready-made invitations</span>${M.map(([t, m]) => `<details><summary>${t}</summary><p class="msg">${esc(m)}</p><button type="button" class="cs-2" data-copy="${esc(m)}">Copy</button></details>`).join('')}</div>`
        + foot(live() ? "I've shared it" : 'Continue'));
      try { const q = qrcode(0, 'M'); q.addData(u); q.make(); $('#cs-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
        $('#cs-dl').onclick = () => png(q); } catch (e) { $('.cs-qr').remove(); }
      all('[data-copy]', b => b.onclick = () => copy(b.dataset.copy, b));
      if ($('#cs-share')) $('#cs-share').onclick = () => navigator.share({ title: 'Following Jesus', text: M[0][1] }).catch(() => {});
      bind('share', async () => { if (live()) await mark('share'); });
    },

    end() {
      const l = left();
      put(`<h2 tabindex="-1">${l.length ? "Here's where things stand" : "You're all set"}</h2>
        <p class="why">${l.length ? 'You can finish the rest any time from your dashboard.' : `${esc(myChurch.name)} is ready to go. You can change any of this later in Settings.`}</p>
        ${STEPS.map(([k, t]) => `<div class="cs-row"><div class="cs-status ${done(k) ? 'y' : ''}">${icon(done(k) ? OK : NO)}<div>${k === 'share' ? 'Invite your people' : t}<small>${done(k) ? 'Done' : k === 'share' && !live() ? 'Waiting for enrollment to open' : 'Not done yet'}</small></div></div><button type="button" class="cs-link" data-step="${k}">${done(k) ? 'Change' : 'Do this now'}<span class="sr">: ${t}</span></button></div>`).join('')}
        <button type="button" class="cs-main" id="cs-go">Go to my dashboard</button>`);
      all('[data-step]', b => b.onclick = () => open(b.dataset.step)); $('#cs-go').onclick = close;
    }
  };

  // Phone photos are huge, so send a web-sized copy.
  async function shrink(f) {
    const url = URL.createObjectURL(f);
    try {
      const im = new Image(); im.src = url; await im.decode().catch(() => { throw new Error('type'); });
      const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); if (!b) throw new Error('type'); return b;
    } finally { URL.revokeObjectURL(url); }
  }
  function png(q) {
    const n = q.getModuleCount(), z = Math.ceil(1000 / (n + 8)), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = (n + 8) * z; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.width); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + 4) * z, (r + 4) * z, z, z);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `${myChurch.slug}-following-jesus-qr.png`; a.click();
  }

  // ---- team: who has access, open invite links, and a small form for a new one ----
  function teamHtml() {
    const gname = id => groups.find(g => g.id === id)?.name || 'a group';
    const free = groups.filter(g => !g.leader_id);
    return `<div>${admins.map(a => `<div class="cs-row wrap"><div>${esc(a.full_name || a.email)}<small>Admin${a.id === currentAdminId ? ', you' : ''}</small></div>${a.id === currentAdminId ? '' : `<div class="acts"><button type="button" class="cs-link" data-rma="${a.id}" aria-label="Remove ${esc(a.full_name || a.email)}">Remove</button></div>`}</div>`).join('')}
      ${groups.filter(g => g.leader_id).map(g => `<div class="cs-row wrap"><div>${esc(g.leader_name || 'Leader')}<small>Leads ${esc(g.name)}</small></div><div class="acts"><button type="button" class="cs-link" data-rml="${g.id}" aria-label="Remove the leader of ${esc(g.name)}">Remove</button></div></div>`).join('')}
      ${st.invites.map(i => `<div class="cs-row wrap"><div>${esc(i.name)}<small>${i.role === 'admin' ? 'Admin' : 'Leads ' + esc(gname(i.group_id))}. Hasn't joined yet</small></div><div class="acts"><button type="button" class="cs-2" data-inv="${i.id}">${navigator.share ? 'Send link' : 'Copy link'}</button><button type="button" class="cs-link" data-rmi="${i.id}" aria-label="Cancel ${esc(i.name)}'s invite">Cancel</button></div></div>`).join('')}</div>
      <label for="cs-tn">Add someone: their name</label><input type="text" id="cs-tn" maxlength="80" autocomplete="off" placeholder="First and last name">
      <label for="cs-tr">What they'll do</label><select id="cs-tr"><option value="admin">Admin (sees everyone)</option>${free.map(g => `<option value="${g.id}">${esc(g.name)} leader</option>`).join('')}</select>
      ${groups.length ? '' : '<p class="hint">Want someone to follow just part of your church? Add groups first.</p>'}
      <p class="cs-err" id="cs-terr" role="alert"></p><button type="button" class="cs-2" id="cs-tadd" style="margin-top:14px;">Make their invite link</button>
      <p class="hint">Admins can change settings. Group leaders see only their group. Each link works for one person and lasts 30 days.</p>`;
  }
  function bindTeam(redo) {
    const bad = t => { $('#cs-terr').textContent = t; }, oops = "That didn't save. Check your connection and try again.";
    const run = async f => { bad(''); try { if (await f() !== false) { await load(); redo(); } } catch (e) { bad(oops); } };
    $('#cs-tadd').onclick = () => run(async () => {
      const n = $('#cs-tn').value.trim(), r = $('#cs-tr').value;
      if (!n) { bad('Type their name first.'); return false; }
      const x = await rpc('church_team_invite', { p_role: r === 'admin' ? 'admin' : 'leader', p_name: n, p_group: r === 'admin' ? null : r });
      if (x.status !== 'success') throw new Error(x.status);
    });
    all('[data-inv]', b => b.onclick = () => {
      const i = st.invites.find(x => x.id === b.dataset.inv), g = groups.find(x => x.id === i.group_id);
      const t = `Hi ${i.name.split(' ')[0]}! Here's your link to help ${g ? 'lead ' + g.name : 'run the Following Jesus course'} at ${myChurch.name}. It's just for you: ${joinUrl(i.code)}`;
      navigator.share ? navigator.share({ text: t }).catch(() => {}) : copy(t, b);
    });
    all('[data-rmi]', b => b.onclick = () => run(() => rpc('church_team_invite_cancel', { p_id: b.dataset.rmi })));
    all('[data-rma]', b => b.onclick = () => run(async () => { if (!confirm('Remove this person as an admin? They keep their own course progress.')) return false; if (await rpc('remove_church_admin', { p_id: b.dataset.rma }) !== 'success') throw 0; }));
    all('[data-rml]', b => b.onclick = () => run(async () => { if (!confirm('Remove this group leader?')) return false; if (await rpc('remove_group_leader', { target_group_id: b.dataset.rml }) !== 'success') throw 0; }));
  }

  async function draw() {
    const k = at(); if (!k || !st?.main) return;
    (SCREENS[k] || SCREENS.start)();
    scrollTo(0, 0); $('.cs h2').focus({ preventScroll: true });
  }

  return {
    // Called once the dashboard has its data. True means setup took the screen.
    async start() {
      await load();
      if (!st?.main) { if (at()) history.replaceState(null, '', location.pathname + location.search); return false; }
      if (!at() && !st.setup.includes('seen') && !st.setup.includes('hide') && left().length) {
        try { await mark('seen'); } catch (e) { return false; }
        history.replaceState(null, '', location.pathname + location.search + '#setup');
      }
      if (!at()) return false;
      draw(); return true;
    },
    card() {
      if (!st?.main || st.setup.includes('hide')) return '';
      const l = left(); if (!l.length) return '';
      return `<section class="cs-card" id="cs-card"><div><b>Finish setting up</b><p>${STEPS.length - l.length} of ${STEPS.length} steps done. Next: ${l[0][1].toLowerCase()}.</p></div><button type="button" class="cs-main" id="cs-cont">Continue</button><button type="button" class="cs-link" id="cs-hide">Hide</button></section>`;
    },
    settings: () => !st ? '' : (st.main ? `<div class="cs cs-card" style="max-width:none;"><div><b>Guided setup</b><p>Walk through your page, welcome, groups, leaders and invite link again.</p></div><button type="button" class="cs-2" id="cs-re">Open setup</button></div>` : ''),
    team: () => st ? `<div class="cs" id="cs-teambox" style="margin:0;">${teamHtml()}</div>` : '',
    bind() {
      if ($('#cs-cont')) $('#cs-cont').onclick = () => open((left()[0] || ['end'])[0]);
      if ($('#cs-hide')) $('#cs-hide').onclick = () => mark('hide').then(() => $('#cs-card').remove(), () => {});
      if ($('#cs-re')) $('#cs-re').onclick = () => open('end');
      const t = $('#cs-teambox'); if (t) { const redo = () => { t.innerHTML = teamHtml(); bindTeam(redo); }; bindTeam(redo); }
    },
    moved: () => at() ? draw() : init()
  };
})();
addEventListener('hashchange', () => { if (myChurch) ChurchSetup.moved(); });
