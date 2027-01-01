/* 365 phone app: sign-in window, invite links, sharing, updates without a new store release */
(function(){'use strict';
var C=window.Capacitor;if(!C||!C.isNativePlatform())return;
var reg=window.capacitorExports.registerPlugin,App=reg('App'),Browser=reg('Browser'),Share=reg('Share'),Up=reg('CapacitorUpdater');
C.Plugins=C.Plugins||{};['LocalNotifications'].forEach(function(n){if(!C.Plugins[n])C.Plugins[n]=reg(n)});
/* 1.1 added messages. Anything older keeps working without them. */
if(C.isPluginAvailable('FirebaseMessaging')){C.Plugins.FirebaseMessaging=C.Plugins.FirebaseMessaging||reg('FirebaseMessaging');window.V365.native=2}
var SITE='https://followingjesus.com/365',SCHEME='com.followingjesus.days365:',last='';
window.D365={back:SITE+'?app=1',
  open:function(u){return Browser.open({url:u,presentationStyle:'popover'})},
  share:function(o){return Share.share({text:o.text,url:o.url,dialogTitle:o.title||'Invite friends'})}};
/* Apple's or Google's own rating box (iPhone 1.1 build 3 and later) */
if(C.isPluginAvailable('InAppReview')){var Rev=reg('InAppReview');window.D365.review=function(){return Rev.requestReview()}}
/* Verse pictures through the phone's own share window. Needs the Filesystem plugin (not in 1.0 or 1.1).
   Without it iPhones use the web share and Android shares the words. */
if(C.isPluginAvailable('Filesystem')){var FS=reg('Filesystem');window.D365.picture=async function(b64,name){var f=await FS.writeFile({path:name,data:b64,directory:'CACHE'});return Share.share({files:[f.uri],dialogTitle:'Share this verse'})}}
function took(u){var x;try{x=new URL(u)}catch(e){return}
  if(x.protocol!==SCHEME&&!(x.protocol==='https:'&&x.host==='followingjesus.com'&&/^\/365\/?$/.test(x.pathname)))return;
  var q=x.searchParams;
  if(q.get('code')||q.get('error')){if(u===last)return;last=u;Browser.close().catch(function(){});when(function(){window.FJ365.back(q.get('code'))})}
  else if(q.get('join'))when(function(){window.FJ365.link(u)})}
function when(f){window.FJ365?f():window.addEventListener('load',function(){setTimeout(f,0)},{once:true})}
App.addListener('appUrlOpen',function(e){took(e.url)});
App.getLaunchUrl().then(function(e){var s='';try{s=sessionStorage.getItem('launch')}catch(x){}if(e&&e.url&&s!==e.url){try{sessionStorage.setItem('launch',e.url)}catch(x){}took(e.url)}}).catch(function(){});
if(C.getPlatform()==='android')App.addListener('backButton',function(){var d=document.querySelector('dialog[open]');if(d){if(!(window.FJ365&&window.FJ365.back1&&window.FJ365.back1()))d.close()}else if(window.FJ365&&window.FJ365.tourEnd&&window.FJ365.tourEnd())return;else if(/^#\/(?!today$)/.test(location.hash))history.back();else App.minimizeApp()});
/* iPhone has only one bar setting and ignores which bar is named, so a style for the bottom one would overwrite the clock's */
/* the clock and battery at the top (and Android's bar at the bottom) turn white over dark and dark over light */
if(C.isPluginAvailable('SystemBars')){var Bars=reg('SystemBars'),was={},bt=null;
  var dark=function(y){var e=document.elementFromPoint(innerWidth/2,y);for(;e;e=e.parentElement){var m=/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(getComputedStyle(e).backgroundColor);if(m&&(m[4]===undefined||+m[4]>.5))return +m[1]*.3+ +m[2]*.59+ +m[3]*.11<128}return false};
  /* older Android phones keep the page out from under the bars, where the strip behind them is always black */
  var strip=function(){if(C.getPlatform()!=='android')return false;var p=document.createElement('div');p.style.cssText='position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top)';document.documentElement.appendChild(p);var h=p.offsetHeight;p.remove();return h===0};
  var paint=function(){bt=null;var k=strip();(C.getPlatform()==='android'?[['StatusBar',3],['NavigationBar',innerHeight-3]]:[['StatusBar',3]]).forEach(function(b){var s=k||dark(b[1])?'DARK':'LIGHT';if(was[b[0]]!==s){was[b[0]]=s;Bars.setStyle({style:s,bar:b[0]}).catch(function(){})}})};
  var soon=function(){if(!bt)bt=setTimeout(paint,80)};
  window.addEventListener('load',function(){new MutationObserver(soon).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class']});soon()});
  window.addEventListener('scroll',soon,{passive:true});window.addEventListener('hashchange',soon);App.addListener('resume',function(){was={};soon()})}
/* updates: checked when the app opens or comes back; used the next time it starts */
var busy=false;
async function check(){if(busy)return;busy=true;try{var r=await fetch('https://followingjesus.com/365-app/update.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;var u=await r.json(),bad='';try{bad=localStorage.getItem('fj_365_badupdate')||''}catch(e){}
  if(!(u.v>window.V365.v)||u.native>window.V365.native||String(u.v)===bad)return;var nx=await Up.getNextBundle().catch(function(){return null});if(nx&&nx.version===String(u.v))return;
  var b=await Up.download({url:u.url,version:String(u.v),checksum:u.sum});await Up.next({id:b.id})}catch(e){console.log('update check',e&&e.message)}finally{busy=false}}
Up.getFailedUpdate().then(function(f){if(f&&f.bundle&&f.bundle.version)try{localStorage.setItem('fj_365_badupdate',f.bundle.version)}catch(e){}}).catch(function(){});
window.addEventListener('load',function(){var n=0,t=setInterval(function(){if(window.FJ365&&document.querySelector('#app h1')){clearInterval(t);Up.notifyAppReady().catch(function(){});setTimeout(check,4000)}else if(++n>40)clearInterval(t)},200)});
App.addListener('resume',check);
})();
