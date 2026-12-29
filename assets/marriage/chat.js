// The group chat, used by marriage.html and marriage-dashboard.html. Both pages define $, on, show, esc, rpc and fail.
function groupChat({title,couple,back,backText,cls=''}){
  const args=couple?{p_couple:couple}:{};let last='';
  const time=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  show(`<button class="link" id="cback">${backText}</button><h1>${title}</h1><p>Everyone named above shares this chat. Use it to say hello and agree on a time to meet. Church admins can't read it.</p>
  <ul class="chat" id="chat" tabindex="0" role="log" aria-label="Messages"><li class="none">Loading</li></ul>
  <form class="chatbox" id="say"><label>Your message<textarea name="body" rows="2" maxlength="2000" required></textarea></label><button type="submit">Send</button></form>
  <p class="mute small">Both partners see everything here. ${couple?"If you think one of them isn't safe, talk with that person alone, away from this chat.":'If something isn\'t safe to say in front of your partner, <a href="https://www.thehotline.org/" rel="noreferrer">get private help</a> or call 800-799-7233.'}</p>`,cls);
  const box=$('#chat');
  const draw=async()=>{
    const m=await rpc('mg_church_chat',args);if(!box.isConnected)return;
    const key=m.map(x=>x.id).join();if(key===last&&last)return;
    const low=!last||box.scrollHeight-box.scrollTop-box.clientHeight<80;last=key;
    box.innerHTML=m.length?m.map(x=>`<li class="${x.mine?'me':''}"><p class="who">${x.mine?'You':esc(x.name)}, ${time(x.at)}</p><p class="say">${esc(x.body)}</p></li>`).join(''):'<li class="none">No messages yet. Say hello and suggest a day to meet.</li>';
    if(low)box.scrollTop=box.scrollHeight;
  };
  draw().catch(fail);
  // Look for new messages while the chat is open and on screen.
  const t=setInterval(()=>{if(!box.isConnected)return clearInterval(t);if(!document.hidden)draw().catch(()=>{})},10000);
  on('#cback',back);
  on('#say',async f=>{await rpc('mg_church_say',{p_body:f.body.value,...args});f.body.value='';box.scrollTop=box.scrollHeight;await draw()},'submit');
}
const names=a=>a.length<2?esc(a[0]||''):a.slice(0,-1).map(esc).join(', ')+' and '+esc(a[a.length-1]);
const unreadPill=n=>n>0?`<span class="new">${n} new</span>`:'';
