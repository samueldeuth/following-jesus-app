// The quizzes inside the sessions. Each person answers alone, then the two see their answers side by side. Nothing is scored.
// Private to the couple unless a person chooses to let their pastor or leader see their own answers, one quiz at a time.
// Uses rpc, on, esc and me from marriage.html. Saved answers are numbers, so add new choices at the end and don't reorder.
// Each question: [question, choices, tip when they differ, 'who' or 'note']. A pair in [ ] is [engaged, married] wording.
// 'who': choice 1 is me, choice 2 is my partner, so "me" and "my partner" match. 'note': differences are normal, never flagged.
const QZ={
wired:{at:13,title:"How you're wired",intro:'Choose what fits you best. There are no wrong answers.',both:1,q:[
['When I need energy',['I want to be around people','I want time alone'],'Plan some time together with others and some quiet time each week.'],
['When we have a decision',['I decide quickly','I need time to think'],'Agree on a day to decide, so one of you has time and the other has an answer.'],
['When something bothers me',['I want to talk right away','I need space first'],'Take a break if you need one, and name the time you will come back to it.'],
['With plans',['I like a schedule','I like to stay flexible'],'Plan the things that matter most and leave some days open.'],
['With money',['I would rather save it','I would rather enjoy it'],'Give saving and fun each a place in the budget.'],
['When I want something',['I say it directly','I hint and hope you notice'],'Ask plainly, and ask each other what the hint meant.'],
['At home',['I want things tidy','I am fine with some mess'],'Choose the rooms that need to stay neat and relax about the rest.'],
['When I am stressed',['I want help fixing it','I want someone to listen'],'Ask, "Do you want help or do you want me to listen?"']]},
faith:{at:1,title:'Faith at home',intro:'Following Jesus together looks a little different for every couple. Choose what you hope for.',q:[
['I would love for us to pray together',['Every day','A few times a week','Once a week','When something big comes up','I am not sure how to start'],'Start with the smaller number, and make it something you both keep.'],
['When we read the Bible, I would like us to',['Read together','Read on our own and talk about it','Some of each','I am not sure yet'],'Try one way for two weeks, then trade.'],
['On an average week, church means',['Sunday together, almost every week','Sunday and serving or a group','A couple of times a month','We still need to talk about it'],'Decide before Saturday night, so it is a plan and not a debate.'],
['Praying out loud with you feels',['Easy','A little awkward','Hard for me'],'Whoever finds it easier can go first and keep it short.','note'],
['Right now, my own walk with God is',['Growing','Steady','Dry','Something I want to talk about'],'Ask, "How can I pray for you this week?" and then do it.','note']]},
talk:{at:3,title:'How we talk and disagree',intro:'Think about what you really do, not what you wish you did.',q:[
['Growing up, my family handled conflict by',['Talking it out','Getting loud','Going quiet','Pretending it was fine'],'Tell each other one story from home that explains it.','note'],
['When we disagree, I usually',['Push to settle it now','Go quiet','Try to fix it','Give in to keep the peace'],'Name what you each do, so you can catch it early and start over kindly.','note'],
['The best time to bring up something hard is',['Right when it happens','Later the same day','At a set time each week','I would rather not bring it up'],'Agree on one time that works for both of you, and protect it.'],
['When I am upset, I most need you to',['Listen first','Give me some space','Hold me','Help me solve it','Pray with me'],'Your needs can be different. Write down each other\'s answer and use it this week.','note'],
['I feel heard by you',['Almost always','Most of the time','Sometimes','Not very often'],'Ask, "What do I do that helps you feel heard?" Then just listen.']]},
home:{at:4,title:'Who does what at home',intro:['Answer for the home you picture after the wedding.','Answer for the way you would like it to be.'],q:[
['Most of the cooking',[],'Talk about what each of you enjoys, what you are good at, and what neither of you wants.','who'],
['Most of the cleaning and laundry',[],'Split it by task, not by day, and check in after a month.','who'],
['Paying the bills and watching the budget',[],'One of you can do it, but both of you should be able to see it.','who'],
['Repairs, the car and the yard',[],'Agree on what you do yourselves and what you pay for.','who'],
['With young children at home, I picture',['Both of us working','{a} home and {b} working','{b} home and {a} working','Deciding when we get there','This does not apply to us'],'Talk about the why behind each answer before you talk about the budget.','swap'],
['When we face a big decision, we',['Pray and wait until we agree','Talk, then trust the one who knows it best','Talk, then one of us usually decides','Have not talked about this'],'Pick one real decision and try making it together this week.']]},
family:{at:14,title:'Family and holidays',intro:'Honor your parents, and build your own home. Choose what you expect.',q:[
['I expect to see our parents',['Every week or more','About once a month','A few times a year','Not very often'],'Each of you say what a good visit looks like, and how long is too long.'],
['For the big holidays, I picture us',['With {as} family','With {bs} family','Taking turns','Starting our own traditions','Not sure yet'],'Plan the next two holidays now, and tell both families together.','swap'],
['When a parent disagrees with our decision, we should',['Decide together and hold to it','Listen, then decide together','Usually follow their advice','Not sure'],'Let each person speak with their own parents, and speak as "we."'],
['Our disagreements should stay',['Between the two of us','With us and one couple we trust','Open to close family too','We have not talked about it'],'Choose the one or two people you will both feel good about calling.'],
['If a parent needed care one day, I would want them',['To live with us','Close by, with our help','In good care, with regular visits','Not sure yet'],'You don\'t need a plan today. Tell each other what matters most to you about it.']]},
fun:{at:7,title:'What fun looks like',intro:'Having fun is intentional. Find out what sounds like fun to each of you.',q:[
['A great date night is',['Dinner and a long talk','Something active outside','A movie or a show','Trying something new','A quiet night at home'],'Take turns planning. This week, do one from the other person\'s list.','note'],
['I would love a date',['Every week','Every other week','Once a month','Whenever we can'],'Put the next one on the calendar before you close this page.'],
['On a day off, I want to',['Rest','Get things done','See friends or family','Go somewhere'],'Plan one part of the day for each of you.','note'],
['The best vacation is',['A beach and a book','A city to explore','Camping or the mountains','Visiting people we love'],'Trade off years, or plan a trip with a day of each.','note'],
['Phones during our time together',['Put away','Fine for a quick look','I have not thought about it'],'Try one phone-free hour a day this week and see what changes.']]},
sorry:{at:11,title:'How we make things right',intro:'Everyone gives and hears an apology a little differently. Choose what is true for you.',q:[
['An apology means the most to me when you',['Come to me soon','Listen before you explain','Mean it, even if the words are simple','Do something to make it better','Pray with me about it'],'Write down each other\'s answer. The next time you say sorry, start there.','note'],
['After an argument, I am ready to be close again',['Right away','In an hour or two','The next day','It takes me a while'],'Being slower isn\'t the same as holding a grudge. Say, "I\'m coming back to you."','note'],
['The hardest part for me is',['Saying sorry first','Believing the apology','Letting go of what happened','Trusting it won\'t happen again'],'Ask how you can make that part easier, and pray for each other about it.','note'],
['When something is forgiven, I',['Leave it there','Sometimes think about it again','Sometimes bring it up again'],'Agree on what you will say when an old hurt comes back to mind.'],
['Between us right now, there is',['Nothing left to clear up','Something small to talk about','Something I need help talking about'],'Set a time this week. If it feels too big for the two of you, ask a pastor or counselor to sit with you.']]},
money:{at:12,title:'Money, children and the future',intro:'Money goes better with a plan. Choose what is closest to your view today.',q:[
['Our bank accounts should be',['All together','Mostly together, with some of our own','Mostly separate','Not sure yet'],'Talk about what each choice says about trust and freedom to you.'],
['We should talk first before either of us spends more than',['$50','$100','$250','$500','No set amount'],'Start with the lower number for three months, then look again.'],
['When it comes to tithing and giving, I am',['Committed to it','Wanting to grow in it','Not sure','Not planning to'],'Read 2 Corinthians 9:6-8 together and pick a place to start.'],
[['We have shared our full income, savings and debt','We both know our full income, savings and debt'],['All of it','Some of it','Not yet'],'Set a time this week to put all of it on one page.'],
[['I would like to have children','I would like to have more children, or start our family'],['Yes, soon','Yes, in a few years','No, or no more','Not sure','This does not apply to us'],'Share your hopes and your fears. Give this one plenty of time.'],
['Ten years from now, I most hope we are known for',['How we love Jesus','How we love our family','How we serve other people','Our work or calling','An open, welcoming home'],'You may both be right. Write one sentence that includes both.','note']]}};
const quizOf=id=>Object.keys(QZ).find(k=>QZ[k].at===id);
const forUs=x=>Array.isArray(x)?x[isEng()?0:1]:x;
// The words for one answer. a is the person who answered, or empty while they are choosing, and b is their partner.
const quizOpts=(z,q,a,b)=>q[3]==='who'?[a||'Me',b,'Shared evenly','Whoever has time','Not sure yet']:q[3]==='swap'?q[1].map(o=>o.replace('{as}',()=>a?a+"'s":'my').replace('{bs}',()=>b+"'s").replace('{b}',()=>b).replace('{a}',(_,at)=>a||(at?'me':'Me'))):z.both?[...q[1],'A bit of both']:q[1];
const quizWords=(z,q,v,a,b)=>quizOpts(z,q,a,b)[v-1];
// 'who' and 'swap' answers mean the opposite person for each of them, so they are compared by what they say.
const quizSame=(z,q,m,t)=>['who','swap'].includes(q[3])?quizWords(z,q,m,'A','B')===quizWords(z,q,t,'B','A'):m===t;
const quizUnsure=(z,q,v)=>/not sure|have not talked|haven't talked|not yet|still need to talk|deciding when/i.test(quizWords(z,q,v,'A','B')||'');
const quizTitle=(z,q)=>Array.isArray(q[0])?forUs(q[0]):q[0];

async function quiz(k,edit){
  const el=$('#quiz-'+k),z=QZ[k];if(!el)return;const c=me.couple,pn=esc(c.partner_name),d=await rpc('mg_quiz',{p_quiz:k}),m=d.mine,t=d.theirs,you=esc(c.name),
    L=c.pastors.filter(p=>p.approved),who=L.length?names(L.map(p=>p.name)):'',head=`<p class="gold">Quick quiz</p><h2>${z.title}</h2>`;
  if(!m||edit){
    el.innerHTML=`${head}<p>${forUs(z.intro)} Answer on your own. You and ${pn} see each other's answers once you have both finished. There is no score.</p>${m?'':'<button class="alt" data-open>Take the quiz</button>'}<form ${m?'':'hidden'}>${z.q.map((q,i)=>`<label>${named(quizTitle(z,q))}<select name="q${i}" required><option value="">Choose one</option>${quizOpts(z,q,'',c.partner_name).map((o,v)=>`<option value="${v+1}" ${m&&m[i]===v+1?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}<button type="submit">Save my answers</button></form>`;
    on(`#quiz-${k} [data-open]`,async b=>{b.hidden=true;const f=el.querySelector('form');f.hidden=false;f.querySelector('select').focus()});
    return on(`#quiz-${k} form`,async f=>{await rpc('mg_quiz_save',{p_quiz:k,p_picks:z.q.map((_,i)=>+f['q'+i].value)});await quiz(k)},'submit')}
  const talk=(q,i)=>q[3]!=='note'&&(!quizSame(z,q,m[i],t[i])||quizUnsure(z,q,m[i])||quizUnsure(z,q,t[i])),tip=(q,i)=>t&&(talk(q,i)||!quizSame(z,q,m[i],t[i]));
  el.innerHTML=`${head}${t?`<p>${z.q.some(talk)?'Talk about where you differ. Your differences can help you.':z.q.some((q,i)=>!quizSame(z,q,m[i],t[i]))?'You agree on the big things. Enjoy learning how you are different.':'You matched on every one. Ask each other why you chose what you did.'}</p>${z.q.map((q,i)=>`<div class="step" style="display:block"><strong>${named(quizTitle(z,q))}</strong><br><span>${you}: ${esc(quizWords(z,q,m[i],c.name,c.partner_name))}</span><br><span>${pn}: ${esc(quizWords(z,q,t[i],c.partner_name,c.name))}</span>${tip(q,i)?`<p class="tipline">Try this: ${esc(q[2])}</p>`:''}</div>`).join('')}`:`<p>Your answers are saved. When ${pn} finishes, you will see them side by side here.</p>`}
  <div class="row"><button class="alt" data-edit>Change my answers</button>${t?'':'<button class="alt" data-check>Check again</button>'}</div>
  <div class="qshare"><p class="small">${d.shared?`<strong>${who||'A pastor or leader you both approve'} can see your answers to this quiz.</strong> They can't see ${pn}'s unless ${pn} shares them too.`:`<strong>Only the two of you can see this.</strong> ${who?`You can let ${who} see your answers to this quiz.`:'If you invite a pastor or leader, you can choose to let them see your answers to this quiz.'} ${pn} decides about their own.`}</p>${d.shared||who?`<button class="link small" data-share-quiz="${d.shared?'':1}">${d.shared?'Stop sharing my answers':`Share my answers with ${who}`}</button>`:''}</div>`;
  on(`#quiz-${k} [data-edit]`,()=>quiz(k,true));on(`#quiz-${k} [data-check]`,()=>quiz(k));
  on(`#quiz-${k} [data-share-quiz]`,async b=>{await rpc('mg_quiz_share',{p_quiz:k,p_on:!!b.dataset.shareQuiz});await quiz(k)});
}
const quizSlot=id=>{const k=quizOf(id);return k?`<section class="card" id="quiz-${k}"></section>`:''};
const bindQuizzes=()=>Object.keys(QZ).forEach(k=>quiz(k).catch(fail));

// Before the statements: a few facts. After them: what matters most and what they hope for.
const FACTS={engaged:[['years','How long have you been together?',['Less than 6 months','6 months to a year','1 to 3 years','More than 3 years']],['before','Has either of you been married before?',['No','Yes, me','Yes, my fiancé(e)','Yes, both of us']],['kids','Does either of you have children?',['No','Yes, together','Yes, from before we met','Yes, both']],['home','Are you living together now?',['No','Yes']]],
married:[['years','How long have you been married?',['Less than 3 years','3 to 7 years','8 to 15 years','More than 15 years']],['kids','Do you have children at home?',['No','Yes, ours together','Yes, from an earlier relationship','Yes, both']]]};
function aboutYou(next){
  const F=FACTS[me.couple.track],a=me.couple.about?.facts||{},pn=esc(me.couple.partner_name);
  show(`<h1>${isEng()?'Your <span style="white-space:nowrap">pre-marriage</span> assessment':'Your marriage check-up'}</h1><p>${isEng()?`This helps you and ${pn} get ready for your pre-marriage class. It also helps the pastor or leader walking with you know you both before you meet.`:'This shows where the two of you are today: how you are communicating, where you are strong, and where it hurts.'}</p>
  <section class="card tip"><h2>Who sees what</h2><ul class="wl"><li>${pn} never sees how you answered the statements. When you have both finished, you see results together.</li><li>A few statements are marked private. They stay out of those results.</li><li>If you both approve a pastor or leader, they can see all your answers, including the private ones.</li></ul></section>
  <form id="f" class="card"><h2>First, a few facts</h2>${F.map(([k,t,o])=>`<label>${named(t)}<select name="${k}" required><option value="">Choose one</option>${o.map((x,i)=>`<option value="${i+1}" ${a[k]===i+1?'selected':''}>${named(x)}</option>`).join('')}</select></label>`).join('')}<button type="submit" class="wide">Continue</button></form><button class="link" id="back">Home</button>`);
  on('#back',home);on('#f',async f=>{const v=Object.fromEntries(F.map(([k])=>[k,+f[k].value]));await rpc('mg_save_about',{p_facts:v});me.couple.about={...me.couple.about,facts:v};await next()},'submit');
}
const GN=["Trusting God's Word",'Committing to Growth','Healthy & Honest Communication','Serving Each Other','Being in Community','Dealing with the Past','Having Fun & Connecting','Thinking & Speaking Life','Planning for Purity','Having Great Sex','Forgiving…Again','Growing Your Vision & Finances'];
function lastWords(back,next){
  const a=me.couple.about||{},pn=esc(me.couple.partner_name);
  show(`<h1>Two last questions</h1><p><strong>${pn} will see these two answers</strong> with your results.</p><form id="f" class="card"><label>Which one matters most to you right now?<select name="s" required><option value="">Choose one</option>${GN.map((g,i)=>`<option value="${i+1}" ${a.focus===i+1?'selected':''}>${esc(g)}</option>`).join('')}</select></label><label>${isEng()?'What do you most hope for as you get ready for marriage?':'What would you love to be different a year from now?'} <span class="mute">(optional)</span><textarea name="h" rows="4" maxlength="500">${esc(a.hope||'')}</textarea></label><button type="submit" class="wide">Continue</button></form><button class="link" id="back">Back</button>`);
  on('#back',back);on('#f',async f=>{const v={focus:+f.s.value,hope:f.h.value.trim()};await rpc('mg_save_about',{p_focus:v.focus,p_hope:v.hope});me.couple.about={...a,...v};next()},'submit');
}

// The part of the shared results that isn't one of the 12 safeguards. Shows topics, never answers.
function moreResults(x){
  const T=x.topics,A=x.about.filter(a=>a.focus||a.hope),todo=T.filter(t=>t.level!=='strong').sort((a,b)=>(a.level==='talk')-(b.level==='talk')),good=T.filter(t=>t.level==='strong');
  return{top:A.length?`<section class="card"><h2>What matters most to each of you</h2>${A.map(a=>`<div class="step" style="display:block"><strong>${esc(a.name)}</strong>${a.focus?`<br>${esc(a.focus)}`:''}${a.hope?`<br><span class="mute">“${esc(a.hope)}”</span>`:''}</div>`).join('')}</section>`:'',
  end:`${T.length?`<h2 style="margin-top:28px">More to talk about</h2><section class="card">${todo.map(t=>`<div class="step" style="display:block"><div class="row" style="justify-content:space-between"><strong>${esc(t.topic)}</strong><span class="pill ${t.level}">${LV[t.level]}</span></div><p style="margin:8px 0 0">${esc(t.talk)}</p></div>`).join('')}${good.length?`<p style="margin:${todo.length?'16px':0} 0 0"><strong>Strong together:</strong> ${good.map(t=>esc(t.topic)).join(', ')}.</p>`:''}</section>`:''}
  <section class="card tip"><h2>About the private statements</h2><p style="margin:0">Every couple gets this note. A few statements were private, and those answers are not in these results. If one of yours is weighing on you, talk with a pastor or counselor you trust, on your own first. <button class="link" data-help>Private help</button></p></section>`}}

// The leader's page to read before the first meeting.
function leaderSummary(d,by){
  const N=d.partners.map(esc),F=FACTS[d.track]||[],G=d.about||[],lv=k=>d.levels.filter(l=>l.level===k).map(l=>esc(l.name)),all=Object.values(by).flatMap(Object.values);
  const alone=N.map((n,i)=>[n,all.filter(q=>q.private).filter(q=>{const v=q.v.find(x=>x.i===i);return v&&v.s<=2}).map(q=>q.bodies[0])]).filter(x=>x[1].length);
  const apart=all.filter(q=>!q.private&&q.v.length===2&&Math.abs(q.v[0].s-q.v[1].s)>=3);
  const row=(t,x)=>`<div class="step" style="display:block"><strong>${t}</strong><br>${x}</div>`,both=f=>{const v=[f(G[0]||{},0),f(G[1]||{},1)];return v[0]===v[1]&&v[0]?`Both: ${v[0]}`:v.map((x,i)=>`${N[i]}: ${x||'No answer'}`).join('<br>')};
  const swap=(k,x,i)=>k==='before'?x.replace('Yes, me','Yes, '+N[i]).replace('Yes, my fiancé(e)','Yes, '+N[1-i]):x;
  return `<section class="card"><h2>Before you meet</h2>${G.some(g=>g.focus||g.facts)?F.map(([k,t,o])=>row(esc(t),both((g,i)=>g.facts?.[k]?swap(k,o[g.facts[k]-1],i):''))).join('')+row('What matters most right now',both(g=>esc(g.focus)))+(G.some(g=>g.hope)?row(d.track==='engaged'?'What they hope for':'What they would love to be different a year from now',G.map((g,i)=>g.hope?`${N[i]}: “${esc(g.hope)}”`:'').filter(Boolean).join('<br>')):''):''}
  ${row('Start with these strengths',lv('strong').join(', ')||'None show as strong yet. Look for one kind thing to say about how they answered.')}${row('Talk about these first',lv('build').concat(lv('talk')).slice(0,4).join(', ')||'Nothing stands out. Ask what they want to grow in most.')}
  ${apart.length?row('Where they see it very differently',`<ul class="wl">${apart.map(q=>`<li>${esc(q.bodies[0])}</li>`).join('')}</ul>`):''}</section>
  ${alone.length?`<section class="card tip"><h2>One-to-one only</h2><p>Never bring these up, or hint at them, with both in the room. Talk with the person who answered, alone, first.</p>${alone.map(([n,q])=>row(n,`<ul class="wl">${q.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`)).join('')}</section>`:''}`}
// Only the quizzes a person chose to share. Says whose is missing, not why.
function leaderQuizzes(d){
  const N=d.partners,K=Object.keys(QZ).filter(k=>d.quizzes?.some(z=>z.quiz===k));if(!K.length)return '';
  return `<h2 style="margin-top:28px">Quizzes they shared with you</h2>${K.map(k=>{const z=QZ[k],a=N.map((_,i)=>d.quizzes.find(x=>x.quiz===k&&x.who===i)?.picks);
    return `<section class="card"><h2>${z.title}</h2>${a.some(x=>!x)?`<p class="mute small">You can see ${esc(N[a[0]?0:1])}'s answers only. Sharing is up to each person, so please don't press for the rest.</p>`:''}${z.q.map((q,j)=>`<div class="step" style="display:block"><strong>${esc(Array.isArray(q[0])?q[0][d.track==='engaged'?0:1]:q[0])}</strong>${a.map((p,i)=>p?`<br>${esc(N[i])}: ${esc(quizWords(z,q,p[j],N[i],N[1-i]))}`:'').join('')}</div>`).join('')}</section>`}).join('')}`}
