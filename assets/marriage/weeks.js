// The two course formats. Church couples have four meetings; everyone else has the online sessions, 12 instead of 15.
// The database decides which (mg_format), so either one can be changed or turned off there without publishing.
// Both mark the same underlying sessions done. Uses rpc, show, on and the rest from marriage.html.
let FM={fold:{}},week=null;
// The words come from our database as plain text.
const inWeeks=()=>!!FM.in_weeks,WK=()=>FM.weeks?.list||[];
async function loadCourse(){const[f,L]=await Promise.all([rpc('mg_format'),rpc('mg_course')]);FM=f;return inWeeks()?L:foldCourse(L)}

// Shows a session that isn't one of the 12 safeguards as part of the safeguard it fits.
function foldCourse(L){
  const get=id=>L.find(s=>s.id===id),into=s=>{const h=(FM.fold||{})[s.id];return h!=null&&get(h)?h:null};
  return L.filter(s=>into(s)==null).map(s=>{const kids=L.filter(k=>into(k)===s.id);if(!kids.length)return s;
    // The introduction comes before its session. The others come after.
    const parts=[...kids.filter(k=>!k.id),s,...kids.filter(k=>k.id)];
    return{...s,parts,first:!parts[0].id,done:parts.every(p=>p.done),some:parts.some(p=>p.done),done_at:parts.map(p=>p.done_at||'').sort().pop()||null,minutes:parts.reduce((a,p)=>a+(p.minutes||0),0),locked:parts.every(p=>p.locked)}})}
const partsOf=s=>s.parts||[s];
// Shares the time across the sessions they covered, and leaves any that were already done as they were.
async function finish(list,min){const todo=list.filter(s=>!s.done);for(const s of todo)await rpc('mg_finish_session',{p_session:s.id,p_minutes:Math.max(1,Math.round(min/todo.length))});course=await loadCourse()}
async function unfinish(list){for(const s of list)await rpc('mg_mark_session',{p_session:s.id,p_done:false});course=await loadCourse()}

const inWeek=(w,L=course)=>w.sessions.map(id=>L.find(s=>s.id===id)).filter(Boolean);
const weekDone=(w,L)=>inWeek(w,L).every(s=>s.done);
const nextWeek=()=>WK().find(w=>!weekDone(w));
const list=a=>`<ul class="wl">${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const sLinks=(ids,L,attr)=>`<span class="wlinks">${ids.map(id=>L.find(s=>s.id===id)).filter(Boolean).map(s=>s.locked?`<span class="mute">${esc(s.title)} (locked)</span>`:`<button class="link" ${attr}="${s.id}">${esc(s.title)}</button>`).join('')}</span>`;
const weekRows=(W,L)=>W.map(w=>{const n=inWeek(w,L).filter(s=>s.done).length;return `<div class="step"><span class="sline"><span class="wn" aria-hidden="true">${w.n}</span><button class="link sess" data-w="${w.n}"><span class="small mute">Week ${w.n}</span><br>${esc(w.title)}</button></span><span class="small mute" style="white-space:nowrap">${weekDone(w,L)?'<strong class="done">Done</strong>':n?'Started':''}</span></div>`}).join('');
const extraRow=(L,attr)=>{const x=L.find(s=>s.id===15);return x?`<div class="step"><span class="sline"><span class="wn" aria-hidden="true">+</span>${x.locked?`<span class="mute">${esc(x.title)}</span>`:`<button class="link sess" ${attr}="15"><span class="small mute">Extra meeting</span><br>${esc(x.title)}</button>`}</span><span class="small mute">${x.done?'<strong class="done">Done</strong>':x.locked?'Locked':''}</span></div>`:''};

// The couple's home page: the big card at the top, and the list of meetings.
function weekNext(){const w=nextWeek();
  if(w)return `<h2>Week ${w.n}: ${esc(w.title)}</h2><p class="mute">${esc(w.goal)}</p><div class="row"><button data-w="${w.n}">Get ready for week ${w.n}</button><button class="link" id="results">See our results</button></div>`;
  return `<h2>${esc(course.find(s=>!s.done).title)}</h2><p class="mute">You finished your four meetings. This extra one is for couples bringing children into the marriage.</p><button data-s="${course.find(s=>!s.done).id}">Open session</button>`}
const weekCard=()=>`<section class="card"><h2>Your four meetings</h2><p class="mute small">${!access.open?'These open once you have the course.':'You meet with your facilitators once a week, for about two hours. Each week has something to do before you meet.'}</p>${FM.weeks?weekRows(WK(),course)+extraRow(course,'data-s')+(nextWeek()?'':`<div class="step"><button class="link sess" data-after>${esc(FM.weeks.after.title)}</button></div>`):''}<button class="link small" id="bl">${extra.blended?'Remove the blended family meeting':'Bringing children into this marriage? Add an extra meeting for blended families'}</button></section>`;
const hasBook=()=>church?.mine_ok&&['buy','church'].includes(church.books);

function weekPage(n){
  const w=WK().find(x=>x.n===n);if(!w)return home();
  const S=inWeek(w),fin=weekDone(w),locked=S.some(s=>s.locked),part=S.some(s=>s.done);week=n;
  show(`<button class="link" id="home">Back</button><p class="gold">Week ${n} of ${WK().length}</p><h1>${esc(w.title)}</h1><p>${esc(w.goal)}</p>
  <section class="card"><h2>Before you meet</h2>${list(w.before.map(b=>named(b.t)+(b.s?sLinks(b.s,course,'data-s'):'')))}
  ${hasBook()?`<p><strong>In the book:</strong> ${esc(w.book)}</p>`:''}${w.bring?`<p><strong>Bring:</strong> ${esc(w.bring)}</p>`:''}
  ${w.ask?`<details><summary>Expectations questions</summary><p class="mute small" style="margin-top:10px">Write your answers on paper or in a private note, and keep them to yourself until you meet.</p><ol>${w.ask.map(q=>`<li>${esc(q)}</li>`).join('')}</ol><button class="alt" id="print">Print</button></details>`:''}
  <p class="mute small" style="margin:14px 0 0">If you ever feel afraid of your partner's reaction, skip the exercise and talk to someone safe. You can open Private help at the bottom of any page.</p></section>
  <section class="card"><h2>After you meet</h2>${fin?`<p><strong class="done">You finished this week.</strong></p><button class="alt" id="undo">Mark as not done</button>`
    :locked?'<p class="mute">You can mark this meeting done once you have both finished the assessment.</p>'
    :`<p>This marks ${part?'the rest of ':''}the week's sessions done for both of you: ${names(S.filter(s=>!s.done).map(s=>s.title))}.</p><form id="done" class="row"><label style="margin:0">About how long did you meet?<select name="m" required><option value="">Choose one</option><option value="60">1 hour</option><option value="90">1 hour 30 minutes</option><option value="120">2 hours</option><option value="150">2 hours 30 minutes</option><option value="180">3 hours or more</option></select></label><button type="submit">We finished week ${n}</button></form>`}</section>
  <div class="row" style="justify-content:space-between">${n>1?`<button class="link" data-w="${n-1}">Week ${n-1}</button>`:'<span></span>'}${n<WK().length?`<button class="${fin?'':'link'}" data-w="${n+1}">${fin?'Get ready for week':'Week'} ${n+1}</button>`:`<button class="${fin?'':'link'}" data-after>${esc(FM.weeks.after.title)}</button>`}</div>`);
  bindSessions();on('#home',home);on('#print',()=>print());
  on('#done',async f=>{await finish(S,+f.m.value);n<WK().length?weekPage(n):await home();note(`Week ${n} is done.`)},'submit');
  on('#undo',async b=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to mark this whole week as not done';return}await unfinish(S);weekPage(n)})}
function afterPage(){const a=FM.weeks.after;show(`<button class="link" id="home">Back</button><h1>${esc(a.title)}</h1><section class="card">${list(a.tasks.map(named))}${hasBook()?`<p><strong>In the book:</strong> ${esc(a.book)}</p>`:''}</section>`);on('#home',home)}
function bindWeeks(){on('[data-w]',b=>weekPage(+b.dataset.w));on('[data-after]',afterPage)}

// The facilitator's side. With a couple, it shows how strong they are in each area. Without one, it is for reading ahead.
async function weekLead(id){
  const[g,L]=await Promise.all([rpc('mg_weeks_guide'),id?rpc('mg_course',{p_couple:id}):[]]),W=g.weeks.list,p=id&&me.pastoring.find(x=>x.couple_id===id),who=p?p.partners.map(x=>esc(x.name)).join(' &amp; '):'Four-meeting guide';
  const back=(f,t)=>{show(`<button class="link" id="up">${t}</button>${f}`)},up=f=>{on('#up',f);on('#print',()=>print())};
  const all=()=>{back(`<h1>${who}</h1><p>Four meetings of about 2 hours 15 minutes, once a week. ${id?'The couple marks each week done after you meet.':'Read this before you get your first couple.'}</p>${L.some(s=>s.locked)?'<p class="mute">The sessions open when this couple has paid for the course.</p>':''}
    <section class="card tip"><h2>Before you start</h2><p>How to prepare, keep their trust, and what to do if someone may not be safe.</p><button class="alt" id="start">Read this first</button></section>
    <section class="card">${W.map(w=>`<div class="step"><span class="sline"><span class="wn" aria-hidden="true">${w.n}</span><button class="link sess" data-g="${w.n}"><span class="small mute">Week ${w.n}</span><br>${esc(w.title)}</button></span><span class="small mute">${id&&weekDone(w,L)?'<strong class="done">Done</strong>':''}</span></div>`).join('')}${extraRow(L,'data-l')}<div class="step"><button class="link sess" id="after">After week 4</button></div></section>`,'Back');
    up(id||me.couple||me.pastoring.length?home:()=>{location.href='/marriagedashboard'});on('#start',start);on('#after',after);bind(all,'Back to all weeks')};
  const bind=(from,t)=>{on('[data-g]',b=>one(+b.dataset.g));on('[data-l]',b=>{const s=L.find(x=>x.id===+b.dataset.l);back(`${s.leader?`<section class="card tip"><h2>For you, the leader</h2><p style="margin:0">${esc(s.leader)}</p></section>`:''}${lesson(s,esc)}<button class="alt" id="print">Print</button>`,t);up(from)})};
  const start=()=>{back(`<h1>Before you start</h1><p>You are a guide, not a counselor. Listen well, point the couple to God's Word, and help them talk to each other instead of only to you.</p>${g.guide.start.map(([t,x,l])=>`<section class="card"><h2>${esc(t)}</h2>${x?`<p>${esc(x)}</p>`:''}${l.length?list(l.map(esc)):''}</section>`).join('')}<button class="alt" id="print">Print</button>`,'Back to all weeks');up(all)};
  const after=()=>{back(`<h1>After week 4</h1><section class="card">${list(g.guide.after.map(esc))}</section>`,'Back to all weeks');up(all)};
  const one=n=>{const w=W[n-1],x=g.guide.weeks[n-1],look=x.look.map(i=>L.find(s=>s.id===i)).filter(Boolean),next=W[n];let at=0;
    back(`<p class="gold">Week ${n} of ${W.length}${id?', '+who:''}</p><h1>${esc(w.title)}</h1><p><strong>Goal:</strong> ${esc(x.goal)}</p>
    <section class="card tip"><h2>Before they arrive</h2>${look.length?`<p>Look at their answers in these areas first:</p>${look.map(s=>`<div class="step"><strong>${esc(s.title)}</strong>${s.level?`<span class="pill ${s.level}">${LV[s.level]}</span>`:'<span class="small mute">Not finished yet</span>'}</div>`).join('')}`:''}<p style="margin:12px 0 0">${esc(x.note)}</p></section>
    ${look.some(s=>s.level)?`<p class="noprint"><button class="alt" id="ans">See their answers</button></p>`:''}
    <section class="card"><h2>The meeting</h2>${x.plan.map(([m,t,d])=>{const f=at;at+=m;return `<div class="wp"><span class="wm"><b>${m} min</b><br><span class="small mute">${Math.floor(f/60)}:${String(f%60).padStart(2,'0')}</span></span><div><h3>${esc(t)}</h3>${d?`<p>${esc(d)}</p>`:''}</div></div>`}).join('')}<p class="mute small" style="margin:12px 0 0">${Math.floor(at/60)} hours ${at%60} minutes in all. The smaller time shows how far into the meeting each part starts.</p></section>
    ${x.extra?`<section class="card"><h2>${esc(x.extra.title)}</h2><p>${esc(x.extra.intro)}</p><ol>${x.extra.list.map(q=>`<li>${esc(q)}</li>`).join('')}</ol></section>`:''}
    <section class="card"><h2>Listen for</h2>${list(x.listen.map(esc))}</section>
    ${L.length?`<section class="card noprint"><h2>This week's sessions</h2><p class="mute small">The full lesson, its exercise, and a note for you.</p>${sLinks(w.sessions,L,'data-l')}</section>`:''}
    ${next?`<section class="card"><h2>Their homework for week ${next.n}</h2>${list(next.before.map(b=>esc(b.t)+(b.s?` <strong>${names(b.s.map(i=>L.find(s=>s.id===i)?.title).filter(Boolean))}</strong>`:'')))}${next.bring?`<p style="margin:0"><strong>Bring:</strong> ${esc(next.bring)}</p>`:''}</section>`:''}
    <div class="row"><button class="alt" id="print">Print this week</button>${next?`<button data-g="${next.n}">Week ${next.n}</button>`:''}</div>`,'Back to all weeks');
    up(all);on('#ans',()=>pastorView(id));bind(()=>one(n),`Back to week ${n}`)};
  all()}
