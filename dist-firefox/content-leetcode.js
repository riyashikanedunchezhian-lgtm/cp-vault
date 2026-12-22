"use strict";(()=>{function h(o){try{let r=new URL(o.trim());r.search="",r.hash="";let t=r.pathname.replace(/\/+$/,"");if(r.hostname.includes("leetcode.com")){let l=t.match(/^(\/problems\/[^/]+)/i);l&&(t=l[1])}return`${r.origin}${t}`}catch{return o.trim().replace(/[?#].*$/,"").replace(/\/+$/,"")}}function y(o){try{let r=new URL(o.trim()),t=r.hostname.toLowerCase(),l=r.pathname;if(t.includes("leetcode.com")){let e=l.match(/\/problems\/([^/]+)/i);if(e)return{platform:"leetcode",platformProblemId:e[1].toLowerCase()}}if(t.includes("codeforces.com")){let e=l.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i);if(e)return{platform:"codeforces",platformProblemId:`${e[1]}${e[2].toUpperCase()}`,contestId:e[1]};let c=l.match(/\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/i);if(c)return{platform:"codeforces",platformProblemId:`${c[1]}${c[2].toUpperCase()}`,contestId:c[1]}}return null}catch{return null}}function v(o,r){let t=y(r);if(!t||t.platform!=="leetcode")return null;let l=h(r),e="",c=['[data-cy="question-title"]',"div.text-title-large a","div.text-title-large",'a[href^="/problems/"]',"h1"];for(let n of c){let i=o.querySelector(n)?.textContent?.trim();if(i&&i.length>1&&i.length<160&&!/^problems$/i.test(i)){e=i.replace(/^\d+\.\s*/,"").trim();break}}if(!e&&o.title){let n=o.title.replace(/\s*-\s*LeetCode.*$/i,"").replace(/^\d+\.\s*/,"").trim();n&&(e=n)}e||(e=t.platformProblemId.split("-").map(n=>n.charAt(0).toUpperCase()+n.slice(1)).join(" "));let p="Unrated",f=o.querySelectorAll('[diff], div[class*="difficulty"], span[class*="text-difficulty"], div[class*="text-olive"], div[class*="text-yellow"], div[class*="text-pink"]');for(let n of Array.from(f)){let a=(n.textContent||"").trim();if(/^(Easy|Medium|Hard)$/i.test(a)){p=a.charAt(0).toUpperCase()+a.slice(1).toLowerCase();break}}if(p==="Unrated"){let n=o.querySelectorAll("div, span");for(let a of Array.from(n).slice(0,300)){if(a.children.length>0)continue;let i=(a.textContent||"").trim();if(/^(Easy|Medium|Hard)$/.test(i)){p=i;break}}}let u=new Set,m=o.querySelectorAll('a[href^="/tag/"]');for(let n of Array.from(m)){let a=n.textContent?.trim();a&&a.length<=40&&u.add(a)}return{platform:"leetcode",platformProblemId:t.platformProblemId,title:e,url:l,difficulty:p,tags:Array.from(u)}}var C="cp-vault-shadow-host";function k(o){if(document.getElementById(C))return;let r=document.createElement("div");r.id=C,r.style.cssText="position:fixed;bottom:20px;right:20px;z-index:2147483640;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;",document.body.appendChild(r);let t=r.attachShadow({mode:"open"});t.innerHTML=`
    <style>
      .wrap { display:flex; align-items:center; gap:6px; background:#10131A; border:1px solid #262B36; border-radius:9999px; padding:5px 6px 5px 10px; box-shadow:0 8px 28px rgba(0,0,0,0.45); color:#F1F5F9; font-size:12px; transition:all 150ms ease; }
      .wrap:hover { border-color:#8B5CF6; }
      .dot { width:8px; height:8px; border-radius:9999px; background:#8B5CF6; flex-shrink:0; }
      .dot.saved { background:#10B981; }
      button { border:none; background:transparent; color:#F1F5F9; font-size:12px; font-weight:500; cursor:pointer; padding:4px 8px; border-radius:9999px; transition:background 150ms ease; font-family:inherit; }
      button:hover { background:#1A1F2C; }
      button.primary { background:#8B5CF6; color:#fff; }
      button.primary:hover { background:#7C3AED; }
      button.saved { background:rgba(16,185,129,0.16); color:#34D399; }
      .drawer { position:absolute; bottom:44px; right:0; width:268px; background:#151923; border:1px solid #262B36; border-radius:12px; padding:12px; box-shadow:0 16px 40px rgba(0,0,0,0.55); display:none; flex-direction:column; gap:8px; }
      .drawer.open { display:flex; }
      .title { font-size:12px; font-weight:600; color:#F1F5F9; }
      textarea { width:100%; box-sizing:border-box; min-height:76px; background:#0B0D12; border:1px solid #262B36; border-radius:8px; color:#F1F5F9; font-size:12px; padding:8px; resize:vertical; font-family:inherit; }
      textarea:focus { outline:none; border-color:#8B5CF6; }
      .row { display:flex; justify-content:space-between; align-items:center; gap:6px; }
      .status { font-size:11px; color:#94A3B8; }
    </style>
    <div class="drawer" id="drawer">
      <div class="title">Quick Intuition Note</div>
      <textarea id="note-input" placeholder="Key observation, pattern, or edge case..."></textarea>
      <div class="row">
        <span class="status" id="note-status">Saves to CP Vault</span>
        <button class="primary" id="save-note-btn">Save</button>
      </div>
    </div>
    <div class="wrap">
      <span class="dot" id="dot"></span>
      <button id="toggle-btn" class="primary">Save to Vault</button>
      <button id="note-btn" title="Quick Note">Note</button>
      <button id="open-btn" title="Open Dashboard">\u2197</button>
    </div>
  `;let l=t.getElementById("dot"),e=t.getElementById("toggle-btn"),c=t.getElementById("note-btn"),p=t.getElementById("open-btn"),f=t.getElementById("drawer"),u=t.getElementById("note-input"),m=t.getElementById("note-status"),n=t.getElementById("save-note-btn"),a=!1,i=s=>{a=s,s?(l.classList.add("saved"),e.textContent="Bookmarked \u2713",e.className="saved"):(l.classList.remove("saved"),e.textContent="Save to Vault",e.className="primary")},g=()=>{let s=o();!s||!chrome?.runtime?.sendMessage||chrome.runtime.sendMessage({type:"CHECK_BOOKMARK",payload:s},d=>{chrome.runtime.lastError||d&&typeof d.bookmarked=="boolean"&&i(d.bookmarked)})};e.addEventListener("click",()=>{let s=o();s&&chrome.runtime.sendMessage({type:"TOGGLE_BOOKMARK",payload:s},d=>{chrome.runtime.lastError||d&&typeof d.bookmarked=="boolean"&&i(d.bookmarked)})}),c.addEventListener("click",()=>{f.classList.toggle("open")}),n.addEventListener("click",()=>{let s=o(),d=u.value.trim();!s||!d||(m.textContent="Saving...",chrome.runtime.sendMessage({type:"SAVE_QUICK_NOTE",payload:{metadata:s,note:d}},b=>{if(chrome.runtime.lastError||!b?.ok){m.textContent="Could not save";return}i(!0),m.textContent="Saved \u2713",setTimeout(()=>{m.textContent="Saves to CP Vault",f.classList.remove("open"),u.value=""},800)}))}),p.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"OPEN_DASHBOARD"})}),g();let x=location.href;new MutationObserver(()=>{location.href!==x&&(x=location.href,setTimeout(g,800))}).observe(document.body,{childList:!0,subtree:!0}),chrome.runtime.onMessage.addListener((s,d,b)=>(s?.type==="EXTRACT_METADATA"&&b({metadata:o()}),!1))}function E(){k(()=>v(document,window.location.href))}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",E):setTimeout(E,600);})();
