// The follow-up emails to couples and their facilitators. One file writes them for both places: the function that sends them
// (netlify/functions/marriage-church-mails.js) and the preview in the church dashboard, so what a church sees is what goes out.
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.churchMail=make()})(typeof self==='undefined'?this:self,()=>{
const SITE='https://followingjesus.com',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// Our wording. A church can replace it. The next steps under it are always worked out for each couple.
const WORDS={
  welcome:"We're so glad you're here, and we look forward to walking with you. Here is what happens next.",
  matched:"We're excited to introduce the people who will walk with you. Say hello, and find a time to meet.",
  reminder:"It's been a little while, and we're cheering you on. Here is an easy way back in."};
const NAMES={welcome:'Welcome',matched:'Meet your facilitators',reminder:'Reminder'};
const REMIND={
  pay:()=>['Your course is ready when you are','One of you pays once, and the whole course opens for you both.'],
  assessment:()=>['Your assessment is waiting','It takes about 15 minutes. If you already started, you pick up where you left off.'],
  invite:()=>['Invite your partner to join you','Send them your private link, so you go through this together. You can find it in your course.'],
  session:()=>['Ready for your next session?','Choose a time this week, and pick up where you left off together.'],
  meeting:a=>['Is your next meeting planned?',`Look over your homework, then message ${list(a.leads||[])||'your facilitator'} and agree on a time.`],
  list:a=>['Is your next session planned?',`If you have already met, mark that session done. If not, message ${list(a.leads||[])||'your facilitator'} and agree on a time.`]};
// a is one row from mg_church_mails_due.
function write(a){
  const where=a.campus?`${a.church}, ${a.campus}`:a.church,course=a.plan||`the ${a.track==='engaged'?'Pre-Marriage':'Marriage'} course`,leads=a.leads||[],L=list(leads);
  let subject,intro=(a.text||WORDS[a.kind]).split(/\n+/).map(x=>x.trim()).filter(Boolean),steps=[],after=[],button='Open your course',url=SITE+'/marriage#start';
  if(a.leader){
    const pair=list(a.couple||[])||'A couple',mates=leads.filter(n=>n!==a.name),two=(a.couple||[]).length===2;
    subject=`You're walking with ${pair}`;button='Open your dashboard';url=SITE+'/marriagedashboard';
    intro=[`${where} asked you${mates.length?` and ${list(mates)}`:''} to walk with ${pair} through ${course}.`];
    steps=[`We've told ${two?'them':pair} about you and asked ${two?'them':'the couple'} to approve you.`,a.plan?'Once they both approve you, you can message each other and mark off each session.':'Once they both approve you, you can message each other and see their results.','Say hello in the chat, and agree on your first meeting.'];
  }else if(a.kind==='welcome'){
    subject=`Welcome to ${a.track==='engaged'?'pre-marriage':'the marriage course'} at ${a.church}`;
    if(a.partner===false)steps.push('Send your partner your private link, so you join the same course. You can find it in your course.');
    if(!a.plan){
      if(a.step==='pay')steps.push('One of you pays once, and the whole course opens for you both.');
      if(a.step===null&&a.who_pays==='church')steps.push(`${a.church} is paying for your course. It opens as soon as they have paid.`);
      if(a.step!=='session')steps.push('You each take the assessment on your own. It takes about 15 minutes.');
    }
    steps.push(L?`${L} will walk with you. Open your course to approve them and say hello.`:`${a.church} will choose someone to walk with you. We'll email you when they do.`);
    if(a.books==='buy')steps.push({say:`Buy ${a.plan?'your books':'the book, 12 Marriage Safeguards,'} and have ${a.plan?'them':'it'} with you before your first session.`,link:a.book_url,name:'Where to buy'});
    if(a.books==='church')steps.push(`${a.church} provides your books. Ask them how to get yours before your first session.`);
    if(a.books==='none'&&!a.plan)steps.push('Everything you need is online, so there is no book to buy.');
    if(a.plan)steps.push(`Go through ${a.plan} together, and mark each session done as you finish it.`);
  }else if(a.kind==='matched'){
    subject=`Meet ${L}`;
    steps=[`${L} will walk with you through ${course}.`,`Open your course and approve ${leads.length>1?'them':L}. You both need to do this.`,'Say hello in your group chat, and agree on your first meeting.'];
    if(!a.plan)after.push(`${leads.length>1?'They':L} can see your answers only after you both approve.`);
  }else{
    const r=(REMIND[a.step==='session'&&a.unit==='meeting'?'meeting':a.step]||REMIND.session)(a);subject=r[0];after.push(r[1]);
  }
  subject=subject.replace(/[\r\n]+/g,' ');
  const why=a.leader?`You get this because you're on the marriage team at ${a.church}.`:`You get this because you connected your course with ${where}.`,stop=a.kind==='reminder'?`${SITE}/marriage-reminders?id=${encodeURIComponent(a.id)}`:null,p='margin:0 0 16px';
  return{subject,stop,
    text:[`Hi ${a.name},`,...intro,...steps.map((s,i)=>`${i+1}. ${s.say?`${s.say} ${s.name}: ${s.link}`:s}`),...after,`${button}: ${url}`,why,stop&&`Stop these reminders: ${stop}`].filter(Boolean).join('\n\n'),
    html:`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head><body style="margin:0;background:#eeefea;color:#2b2622"><div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;max-width:520px;margin:0 auto;padding:28px 20px">
<p style="font-size:22px;line-height:1.3;margin:0 0 20px;font-family:Georgia,serif">${esc(a.church)}</p>
<div style="background:#fff;border:1px solid #d8d3cb;border-radius:6px;padding:24px"><p style="${p}">Hi ${esc(a.name)},</p>${intro.map(x=>`<p style="${p}">${esc(x)}</p>`).join('')}
${steps.length?`<ol style="margin:0 0 16px;padding-left:22px">${steps.map(s=>`<li style="margin:0 0 8px">${s.say?`${esc(s.say)} <a href="${esc(s.link)}" style="color:#c04126">${s.name}</a>`:esc(s)}</li>`).join('')}</ol>`:''}${after.map(x=>`<p style="${p}">${esc(x)}</p>`).join('')}
<p style="margin:24px 0 0"><a href="${url}" style="background:#c04126;color:#fff;padding:12px 24px;text-decoration:none;border-radius:30px;display:inline-block;font-weight:bold">${button}</a></p></div>
<p style="color:#66564d;font-size:14px;margin:18px 0 0">${esc(why)}${stop?` <a href="${esc(stop)}" style="color:#66564d">Stop these reminders</a>`:''}</p><p style="color:#66564d;font-size:14px;margin:8px 0 0">Sent by Marriage Safeguards for ${esc(a.church)}.</p></div></body></html>`};
}
return{write,WORDS,NAMES};
});
