"use strict";(()=>{function h(r){try{let o=new URL(r.trim());o.search="",o.hash="";let t=o.pathname.replace(/\/+$/,"");if(o.hostname.includes("leetcode.com")){let a=t.match(/^(\/problems\/[^/]+)/i);a&&(t=a[1])}return`${o.origin}${t}`}catch{return r.trim().replace(/[?#].*$/,"").replace(/\/+$/,"")}}function y(r){try{let o=new URL(r.trim()),t=o.hostname.toLowerCase(),a=o.pathname;if(t.includes("leetcode.com")){let e=a.match(/\/problems\/([^/]+)/i);if(e)return{platform:"leetcode",platformProblemId:e[1].toLowerCase()}}if(t.includes("codeforces.com")){let e=a.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/i);if(e)return{platform:"codeforces",platformProblemId:`${e[1]}${e[2].toUpperCase()}`,contestId:e[1]};let i=a.match(/\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/i);if(i)return{platform:"codeforces",platformProblemId:`${i[1]}${i[2].toUpperCase()}`,contestId:i[1]}}return null}catch{return null}}function v(r,o){let t=y(o);if(!t||t.platform!=="codeforces")return null;let a=h(o),e="",i=r.querySelector(".problem-statement .header .title");i?.textContent?.trim()&&(e=i.textContent.trim().replace(/^[A-Z0-9]+\.\s*/,"").trim()),!e&&r.title&&(e=r.title.replace(/^Problem\s*-\s*[A-Z0-9]+\s*-\s*/i,"").replace(/\s*-\s*Codeforces.*$/i,"").trim()),e||(e=t.platformProblemId);let f,c=r.querySelector('#sidebar .rtable a[href*="/contest/"], #sidebar .rtable a[href*="/gym/"]');c?.textContent?.trim()&&(f=c.textContent.trim());let m=new Set,d,g=r.querySelectorAll(".tag-box");for(let p of Array.from(g)){let l=(p.textContent||"").trim();if(!l)continue;let u=l.match(/^\*(\d{3,4})$/);u?d=Number(u[1]):m.add(l)}let b="Unrated";return typeof d=="number"&&(b=String(d)),{platform:"codeforces",platformProblemId:t.platformProblemId,title:e,url:a,difficulty:b,rating:d,tags:Array.from(m),contestName:f,contestId:t.contestId}}var C="cp-vault-shadow-host";function k(r){if(document.getElementById(C))return;let o=document.createElement("div");o.id=C,o.style.cssText="position:fixed;bottom:20px;right:20px;z-index:2147483640;font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;",document.body.appendChild(o);let t=o.attachShadow({mode:"open"});t.innerHTML=`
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
  `;let a=t.getElementById("dot"),e=t.getElementById("toggle-btn"),i=t.getElementById("note-btn"),f=t.getElementById("open-btn"),c=t.getElementById("drawer"),m=t.getElementById("note-input"),d=t.getElementById("note-status"),g=t.getElementById("save-note-btn"),b=!1,p=n=>{b=n,n?(a.classList.add("saved"),e.textContent="Bookmarked \u2713",e.className="saved"):(a.classList.remove("saved"),e.textContent="Save to Vault",e.className="primary")},l=()=>{let n=r();!n||!chrome?.runtime?.sendMessage||chrome.runtime.sendMessage({type:"CHECK_BOOKMARK",payload:n},s=>{chrome.runtime.lastError||s&&typeof s.bookmarked=="boolean"&&p(s.bookmarked)})};e.addEventListener("click",()=>{let n=r();n&&chrome.runtime.sendMessage({type:"TOGGLE_BOOKMARK",payload:n},s=>{chrome.runtime.lastError||s&&typeof s.bookmarked=="boolean"&&p(s.bookmarked)})}),i.addEventListener("click",()=>{c.classList.toggle("open")}),g.addEventListener("click",()=>{let n=r(),s=m.value.trim();!n||!s||(d.textContent="Saving...",chrome.runtime.sendMessage({type:"SAVE_QUICK_NOTE",payload:{metadata:n,note:s}},x=>{if(chrome.runtime.lastError||!x?.ok){d.textContent="Could not save";return}p(!0),d.textContent="Saved \u2713",setTimeout(()=>{d.textContent="Saves to CP Vault",c.classList.remove("open"),m.value=""},800)}))}),f.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"OPEN_DASHBOARD"})}),l();let u=location.href;new MutationObserver(()=>{location.href!==u&&(u=location.href,setTimeout(l,800))}).observe(document.body,{childList:!0,subtree:!0}),chrome.runtime.onMessage.addListener((n,s,x)=>(n?.type==="EXTRACT_METADATA"&&x({metadata:r()}),!1))}function w(){k(()=>v(document,window.location.href))}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",w):w();})();
