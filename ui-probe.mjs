import { chromium } from 'playwright';
import fs from 'fs';
const OUT='/home/user/paperkit/audit-v20';
fs.mkdirSync(OUT,{recursive:true});
const SIZES=[{n:'360x640',w:360,h:640},{n:'393x873',w:393,h:873},{n:'412x915',w:412,h:915}];
const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const log=[];
for(const s of SIZES){
  const ctx=await b.newContext({viewport:{width:s.w,height:s.h},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,200));});
  await p.goto('http://localhost:5173/',{waitUntil:'load'});
  try{ await p.waitForSelector('.toolcard',{timeout:15000}); }catch{ log.push(`${s.n}: NO .toolcard`); }
  await p.waitForTimeout(1200);
  await p.screenshot({path:`${OUT}/home_${s.n}.png`});
  // measure topbar geometry
  const geo=await p.evaluate(()=>{
    const q=s=>document.querySelector(s);
    const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:+b.x.toFixed(1),y:+b.y.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),right:+b.right.toFixed(1)};};
    const bar=q('.topbar');
    return {vw:innerWidth, topbar:r(bar), brand:r(q('.topbar__brand')), nav:r(q('.topbar__nav')),
      actions:r(q('.topbar__actions')), search:r(q('.topbar__search')), bell:r(q('.topbar__bell')||q('[aria-label*="otification"]')),
      scrollW: bar?bar.scrollWidth:null, clientW: bar?bar.clientWidth:null,
      overflowX: document.documentElement.scrollWidth>innerWidth,
      classes:[...(bar?.classList||[])], bellHTML:(q('[aria-label*="otification"]')?.outerHTML||'').slice(0,300)};
  });
  log.push({size:s.n,...geo});
  // open notifications
  const bell=await p.$('[aria-label*="otification"]');
  if(bell){ await bell.click(); await p.waitForTimeout(700); await p.screenshot({path:`${OUT}/notif_${s.n}.png`});
    const ng=await p.evaluate(()=>{
      const cand=[...document.querySelectorAll('div,section,aside')].filter(e=>/notif/i.test(e.className||''));
      return cand.slice(0,6).map(e=>{const b=e.getBoundingClientRect();const cs=getComputedStyle(e);
        return {cls:e.className,x:+b.x.toFixed(1),y:+b.y.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),z:cs.zIndex,pos:cs.position,bg:cs.backgroundColor,ov:cs.overflow};});
    });
    log.push({size:s.n,notifPanels:ng});
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  } else log.push(`${s.n}: bell NOT FOUND`);
  // settings + sign out
  await p.goto('http://localhost:5173/#/settings'); await p.waitForTimeout(1200);
  await p.screenshot({path:`${OUT}/settings_${s.n}.png`,fullPage:s.n==='393x873'});
  const so=await p.evaluate(()=>{
    const el=[...document.querySelectorAll('button,a')].find(e=>/sign\s*out|log\s*out/i.test(e.textContent||''));
    if(!el) return null; const b=el.getBoundingClientRect(); const cs=getComputedStyle(el);
    const par=el.parentElement, pcs=getComputedStyle(par);
    return {text:el.textContent.trim(),cls:el.className,rect:{x:+b.x.toFixed(1),w:+b.width.toFixed(1),right:+b.right.toFixed(1)},
      border:cs.border,borderRight:cs.borderRight,outline:cs.outline,boxShadow:cs.boxShadow,overflow:cs.overflow,radius:cs.borderRadius,
      parent:{cls:par.className,border:pcs.border,overflow:pcs.overflow,radius:pcs.borderRadius,bg:pcs.backgroundColor}};
  });
  log.push({size:s.n,signOut:so});
  // Synthetic sign-out-style button: verifies the CSS fix without needing auth.
  const synth=await p.evaluate(()=>{
    const host=document.querySelector('.setrows'); if(!host) return null;
    const btn=document.createElement('button'); btn.className='setrow setrow--link';
    btn.innerHTML='<span class="setrow__icon"></span><span class="setrow__text"><strong>Sign out</strong></span>';
    host.appendChild(btn); const cs=getComputedStyle(btn); const b=btn.getBoundingClientRect();
    const out={borderTop:cs.borderTopWidth,borderRight:cs.borderRightWidth,borderBottom:cs.borderBottomWidth,borderLeft:cs.borderLeftWidth,
      borderTopColor:cs.borderTopColor,borderRightColor:cs.borderRightColor,bg:cs.backgroundColor,
      widthPct:+(b.width/host.getBoundingClientRect().width*100).toFixed(1)};
    btn.remove(); return out;
  });
  log.push({size:s.n,syntheticSignOutButton:synth});
  // dark mode
  await p.evaluate(()=>{document.documentElement.dataset.theme='dark';});
  await p.waitForTimeout(500);
  await p.screenshot({path:`${OUT}/settings_dark_${s.n}.png`});
  await p.goto('http://localhost:5173/'); await p.waitForTimeout(900);
  await p.screenshot({path:`${OUT}/home_dark_${s.n}.png`});
  log.push({size:s.n,errors:errs.slice(0,8)});
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${OUT}/ui-probe.json`,JSON.stringify(log,null,2));
console.log(JSON.stringify(log,null,2).slice(0,6000));
