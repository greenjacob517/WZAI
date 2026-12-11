/* ---------- 状态 ---------- */
const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
const state = { screen:"intro", i:0, answers:[], result:null, lock:false };
let analyzeTimer = null, scanTimer = null;

/* ---------- 工具 ---------- */
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function toast(msg){
  toastEl.textContent = msg;
  toastEl.classList.add("on");
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(()=>toastEl.classList.remove("on"), 2200);
}
const LETTERS = ["A","B","C","D"];

/* ---------- 首屏 ---------- */
function renderIntro(){
  const names = ARCH_LIST.map(k=>ARCH[k].name);
  const tick = names.map(n=>`<span>${n}<i>·</i></span>`).join("");
  app.innerHTML = `
    <div class="screen intro-wrap">
      <div class="brandbar">
        <span class="mark"><span class="dot"></span>LOVE TYPE</span>
        <span class="r">恋爱人格鉴定</span>
      </div>

      <div class="hero">
        <div class="halo"></div>
        <div class="ring r1"></div>
        <div class="ring r2"></div>
        <p class="kicker"><span class="ln"></span>14 道题 · 约 3 分钟</p>
        <h1>你爱一个人<br>是什么<span class="em">样子</span>？</h1>
        <p class="lede">关于暧昧、聊天、吃醋和吵架的 14 个瞬间。<br>我们会告诉你，你的爱属于<b>哪一种人格</b>。</p>

        <div class="steps">
          <div class="st"><span class="n">01</span><span class="t">14 个瞬间，凭第一反应选，别选「应该」的</span></div>
          <div class="st"><span class="n">02</span><span class="t">我们分析你的主动、表达、依恋和冲突方式</span></div>
          <div class="st"><span class="n">03</span><span class="t">得到一张可以保存、可以发出去的人格卡</span></div>
        </div>
      </div>

      <div class="intro-cta">
        <button class="btn" id="startBtn"><span>开始鉴定</span><span class="arrow">→</span></button>
        <p class="fine">8 种恋爱人格 · 结果仅供娱乐与自我观察</p>
      </div>

      <div class="ticker"><div class="ticker-track">${tick}${tick}</div></div>
    </div>`;

  document.getElementById("startBtn").addEventListener("click", ()=>{
    state.screen="quiz"; state.i=0; state.answers=[]; state.result=null;
    render();
  });
}

/* ---------- 答题 ---------- */
function renderQuiz(){
  const q = Q[state.i];
  const prev = state.answers[state.i];
  const pct = ((state.i) / Q.length) * 100;

  app.innerHTML = `
    <div class="screen">
      <div class="qhead">
        ${state.i>0 ? `<button class="back" id="backBtn"><span>←</span><span>上一题</span></button>` : `<span class="count" style="opacity:0">·</span>`}
        <span class="count"><b>${String(state.i+1).padStart(2,"0")}</b> / ${Q.length}</span>
      </div>
      <div class="progress"><i style="width:${pct}%"></i></div>

      <p class="qtag">${esc(q.tag)}</p>
      <h2 class="qtitle">${esc(q.q)}</h2>
      <p class="qhint">${esc(q.hint)}</p>

      ${q.chat ? `<div class="chatscene">
        <div class="who"><span class="ava"></span><span class="name">${esc(q.chat.name)}</span></div>
        <div><span class="msg">${esc(q.chat.msg)}</span></div>
      </div>` : ``}

      <div class="opts" id="opts">
        ${q.opts.map((o,k)=>`
          <button class="opt ${prev===k?"sel":""}" data-opt="${k}">
            <span class="idx">${LETTERS[k]}</span>
            <span class="txt">${esc(o.t)}</span>
          </button>`).join("")}
      </div>
    </div>`;

  const bar = app.querySelector(".progress i");
  requestAnimationFrame(()=>{ bar.style.width = ((state.i+1)/Q.length*100) + "%"; });

  if(state.i>0){
    document.getElementById("backBtn").addEventListener("click", ()=>{
      if(state.lock) return;
      state.i--; renderQuiz();
    });
  }

  app.querySelectorAll(".opt").forEach(btn=>{
    btn.addEventListener("click", ()=> chooseOpt(parseInt(btn.dataset.opt,10), btn));
  });
}

function chooseOpt(k, btn){
  if(state.lock) return;
  state.lock = true;
  state.answers[state.i] = k;

  const all = app.querySelectorAll(".opt");
  all.forEach(b=>{ if(b!==btn) b.classList.add("dim"); });
  btn.classList.add("sel");

  setTimeout(()=>{
    state.lock = false;
    if(state.i < Q.length-1){
      state.i++;
      renderQuiz();
      window.scrollTo({top:0, behavior:"instant"});
    }else{
      renderAnalyzing();
    }
  }, 320);
}

/* ---------- 分析中 ---------- */
function renderAnalyzing(){
  state.screen = "analyzing";
  app.innerHTML = `
    <div class="screen analyzing">
      <div class="orbit">
        <div class="o"></div>
        <div class="o o2"></div>
        <div class="core"></div>
      </div>
      <p class="st">正在生成你的恋爱人格</p>
      <p class="sm">14 / 14 · 已完成</p>
      <div class="scan" id="scan"><span>读取你的心动频率…</span></div>
    </div>`;

  const lines = [
    "读取你的心动频率…",
    "校准吃醋阈值…",
    "分析冲突时的第一反应…",
    "匹配 8 种人格模型…",
    "生成档案…"
  ];
  let idx = 0;
  const scan = document.getElementById("scan");
  scanTimer = setInterval(()=>{
    idx = (idx+1) % lines.length;
    if(scan) scan.innerHTML = `<span>${lines[idx]}</span>`;
  }, 480);

  analyzeTimer = setTimeout(()=>{
    clearInterval(scanTimer);
    state.result = computeResult();
    state.screen = "result";
    render();
    window.scrollTo({top:0, behavior:"instant"});
  }, 2250);
}

/* ---------- 计分 ---------- */
const TAG_TOTAL = {};
ARCH_LIST.forEach(k=> TAG_TOTAL[k] = 0);
Q.forEach(q=> q.opts.forEach(o=>{
  Object.keys(o.tag||{}).forEach(k=>{ TAG_TOTAL[k] += o.tag[k]; });
}));

function computeResult(){
  const axes = [0,0,0,0];
  const scores = {};
  ARCH_LIST.forEach(k=> scores[k]=0);

  state.answers.forEach((ai, qi)=>{
    const o = Q[qi] && Q[qi].opts[ai];
    if(!o) return;
    o.a.forEach((v,d)=> axes[d] += v);
    Object.keys(o.tag||{}).forEach(k=>{ scores[k] = (scores[k]||0) + o.tag[k]; });
  });

  const n = state.answers.length || 1;
  const personal = axes.map(v=> v/n);

  let best = ARCH_LIST[0], bestScore = -1e9;
  ARCH_LIST.forEach(k=>{
    const t = ARCH[k].bars;
    let d2 = 0;
    for(let i=0;i<4;i++) d2 += Math.pow(personal[i]-t[i], 2);
    const dist = Math.sqrt(d2);
    const sim = Math.max(0, 1 - dist/150);
    // 归一化：每种人格的标签总量不同，先换算成「命中率」再比较
    const hit = scores[k] / Math.max(1, TAG_TOTAL[k] / 4);
    const s = hit * 10 + sim * 8;
    if(s > bestScore){ bestScore = s; best = k; }
  });

  const displayBars = personal.map((v,i)=> Math.round(v*0.62 + ARCH[best].bars[i]*0.38));

  return { key:best, bars:displayBars };
}

/* ---------- 结果页 ---------- */
function renderResult(){
  const r = state.result;
  const a = ARCH[r.key];

  const barHTML = r.bars.map((v,i)=>`
    <div class="bar">
      <div class="row"><span class="nm">${DIMS[i].k}</span><span class="vl">${v}</span></div>
      <div class="track"><div class="fill" data-w="${v}"></div></div>
      <div class="sub">${DIMS[i].sub}</div>
    </div>`).join("");

  const dexHTML = ARCH_LIST.map(k=>{
    const x = ARCH[k];
    return `<div class="dex-it ${k===r.key?"now":""}"><b>${x.name}</b><span>${x.tagline.replace(/。$/,"")}</span></div>`;
  }).join("");

  app.innerHTML = `
    <div class="screen" style="--accent:${a.accent}; --accent-soft:${hexA(a.accent,.10)}">
      <div class="brandbar">
        <span class="mark"><span class="dot"></span>LOVE TYPE</span>
        <span class="r">${a.num} / 08</span>
      </div>

      <div class="res-top">
        <p class="res-label">Your Love Personality</p>
        <h1 class="res-name">${a.name}</h1>
        <p class="res-en">${a.en}</p>
        <p class="res-tag">「${a.tagline}」</p>
        <div class="res-meta">
          <span class="m">稀有度 <b>${a.rarity}</b></span>
          <span class="sep"></span>
          <span class="m">${a.type}</span>
        </div>
        <div class="kws">${a.kws.map(k=>`<span class="kw">${k}</span>`).join("")}</div>
      </div>

      <div class="sect">
        <div class="sect-h"><span class="n">01</span><h3 class="t">恋爱数据</h3><span class="en">Data</span></div>
        <div class="card">${barHTML}</div>
      </div>

      <div class="sect">
        <div class="sect-h"><span class="n">02</span><h3 class="t">人格解析</h3><span class="en">Profile</span></div>
        <div class="card"><p class="desc">${a.desc}</p></div>
      </div>

      <div class="sect">
        <div class="sect-h"><span class="n">03</span><h3 class="t">你的恋爱日常</h3><span class="en">Daily</span></div>
        <div class="daily">
          ${a.daily.map(d=>`<div class="it"><span class="ic">${d[0]}</span><span class="tx">${d[1]}</span></div>`).join("")}
        </div>
      </div>

      <div class="sect">
        <div class="sect-h"><span class="n">04</span><h3 class="t">朋友眼中的你</h3><span class="en">Others Say</span></div>
        <div class="say">
          <p>「${a.friends}」</p>
          <span class="by">— 认识你三年的人</span>
        </div>
      </div>

      <div class="sect">
        <div class="duo">
          <div class="box"><div class="bt">你的高光</div><div class="bx">${a.good}</div></div>
          <div class="box warn"><div class="bt">你的雷区</div><div class="bx">${a.bad}</div></div>
        </div>
      </div>

      <div class="sect">
        <div class="sect-h"><span class="n">05</span><h3 class="t">谁和你最配</h3><span class="en">Match</span></div>
        <div class="card">
          <div class="match">
            <div class="side">
              <div class="lb">最佳拍档</div>
              <div class="nm">${a.match}<small>${a.matchNote}</small></div>
            </div>
            <div class="vs">×</div>
            <div class="side r">
              <div class="lb">相爱相杀</div>
              <div class="nm">${a.clash}<small>${a.clashNote}</small></div>
            </div>
          </div>
        </div>
      </div>

      <div class="quote">
        <p>${a.quote}</p>
        <span class="by">— ${a.name}人格 · 恋爱语录</span>
      </div>

      <div class="actions">
        <button class="btn" id="saveBtn"><span>保存我的人格卡</span><span class="arrow">↓</span></button>
        <div class="row2">
          <button class="btn btn-ghost" id="copyBtn"><span>复制分享文案</span></button>
          <button class="btn btn-ghost" id="againBtn"><span>重新测一次</span></button>
        </div>
      </div>

      <div class="dex" id="dex">
        <div class="dex-h" id="dexToggle">
          <span class="t">其余 7 种恋爱人格</span><span class="tg">+</span>
        </div>
        <div class="dex-list">${dexHTML}</div>
      </div>

      <p class="foot">人格不是判决，只是你爱人的一种姿势。<br>LOVE TYPE · 恋爱人格鉴定</p>
    </div>`;

  // 进度条动画
  requestAnimationFrame(()=>{
    setTimeout(()=>{
      app.querySelectorAll(".fill").forEach(el=>{ el.style.width = el.dataset.w + "%"; });
    }, 180);
  });

  document.getElementById("dexToggle").addEventListener("click", ()=>{
    document.getElementById("dex").classList.toggle("open");
  });
  document.getElementById("saveBtn").addEventListener("click", saveCard);
  document.getElementById("copyBtn").addEventListener("click", copyCaption);
  document.getElementById("againBtn").addEventListener("click", ()=>{
    state.screen="intro"; state.i=0; state.answers=[]; state.result=null;
    render(); window.scrollTo({top:0,behavior:"instant"});
  });
}

function hexA(hex, alpha){
  const h = hex.replace("#","");
  const r = parseInt(h.substring(0,2),16), g = parseInt(h.substring(2,4),16), b = parseInt(h.substring(4,6),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/* ---------- 分享文案 ---------- */
function copyCaption(){
  const a = ARCH[state.result.key];
  const txt = `我的恋爱人格是「${a.name}」——${a.tagline}\n${a.kws.join(" / ")}｜稀有度 ${a.rarity}\n\n你是哪一种？#恋爱人格测试 #恋爱人格鉴定`;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(()=>toast("文案已复制，去发小红书吧")).catch(()=>fallbackCopy(txt));
  }else{
    fallbackCopy(txt);
  }
}
function fallbackCopy(txt){
  const ta = document.createElement("textarea");
  ta.value = txt; ta.style.position="fixed"; ta.style.opacity="0";
  document.body.appendChild(ta); ta.select();
  try{ document.execCommand("copy"); toast("文案已复制"); }
  catch(e){ toast("复制失败，请长按选择"); }
  document.body.removeChild(ta);
}

/* ---------- 人格卡（Canvas 1080×1440） ---------- */
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function drawSpaced(ctx, text, x, y, spacing){
  const chars = text.split("");
  let total = 0;
  chars.forEach(c=> total += ctx.measureText(c).width + spacing);
  total -= spacing;
  let cx = x - total/2;
  chars.forEach(c=>{
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + spacing;
  });
}
function wrapLines(ctx, text, maxWidth){
  const lines = []; let line = "";
  for(const ch of text){
    if(ch === "\n"){ lines.push(line); line=""; continue; }
    const test = line + ch;
    if(ctx.measureText(test).width > maxWidth && line){
      lines.push(line); line = ch;
    }else{ line = test; }
  }
  if(line) lines.push(line);
  return lines;
}

async function buildCard(){
  const a = ARCH[state.result.key];
  const r = state.result;
  const cv = document.getElementById("cardCanvas");
  const W = 1080, H = 1440;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");

  try{ if(document.fonts && document.fonts.ready) await document.fonts.ready; }catch(e){}

  // 背景
  const bg = ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,"#FCF7F2");
  bg.addColorStop(.5,"#F8EEEA");
  bg.addColorStop(1,"#F2E2E4");
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);

  // 光斑
  const g1 = ctx.createRadialGradient(940,150,10,940,150,470);
  g1.addColorStop(0, hexA(a.accent,.30));
  g1.addColorStop(1, hexA(a.accent,0));
  ctx.fillStyle = g1; ctx.fillRect(0,0,W,H);

  const g2 = ctx.createRadialGradient(110,1300,10,110,1300,460);
  g2.addColorStop(0,"rgba(200,170,220,.34)");
  g2.addColorStop(1,"rgba(200,170,220,0)");
  ctx.fillStyle = g2; ctx.fillRect(0,0,W,H);

  // 内框
  ctx.strokeStyle = "rgba(36,28,38,.13)";
  ctx.lineWidth = 1.5;
  roundRect(ctx,52,52,W-104,H-104,34); ctx.stroke();

  ctx.textAlign = "center";

  // 顶部标识
  ctx.fillStyle = a.accent;
  ctx.font = '500 22px "Noto Sans SC", sans-serif';
  drawSpaced(ctx, "LOVE PERSONALITY", W/2, 132, 6);

  ctx.fillStyle = "rgba(90,80,92,.55)";
  ctx.font = '300 26px "Noto Sans SC", sans-serif';
  drawSpaced(ctx, "我 的 恋 爱 人 格", W/2, 214, 3);

  // 人格名
  ctx.fillStyle = "#241C26";
  ctx.font = '900 128px "Noto Serif SC", "Songti SC", serif';
  drawSpaced(ctx, a.name.split("").join(""), W/2, 356, 8);

  // 下划线
  const lw = 240;
  const lg = ctx.createLinearGradient(W/2-lw/2,0,W/2+lw/2,0);
  lg.addColorStop(0,hexA(a.accent,0));
  lg.addColorStop(.5,hexA(a.accent,.7));
  lg.addColorStop(1,hexA(a.accent,0));
  ctx.fillStyle = lg; ctx.fillRect(W/2-lw/2, 396, lw, 2);

  // 英文名
  ctx.fillStyle = "rgba(90,80,92,.6)";
  ctx.font = '300 22px "Noto Sans SC", sans-serif';
  drawSpaced(ctx, a.en.toUpperCase(), W/2, 448, 7);

  // 稀有度
  ctx.fillStyle = "rgba(36,28,38,.6)";
  ctx.font = '400 24px "Noto Sans SC", sans-serif';
  ctx.fillText(`稀有度 ${a.rarity}  ·  ${a.type}`, W/2, 500);

  // 标语
  ctx.fillStyle = "#3A2F3C";
  ctx.font = '500 42px "Noto Serif SC", serif';
  const tagLines = wrapLines(ctx, a.tagline, 760);
  tagLines.slice(0,2).forEach((ln,i)=> ctx.fillText(ln, W/2, 590 + i*64));

  // 数据条
  const barTop = 700, barGap = 88, bx = 140, bw = 800 - 0;
  const labels = DIMS.map(d=>d.k);
  labels.forEach((lb,i)=>{
    const y = barTop + i*barGap;
    const v = r.bars[i];
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(36,28,38,.72)";
    ctx.font = '400 24px "Noto Sans SC", sans-serif';
    ctx.fillText(lb, bx, y);
    ctx.textAlign = "right";
    ctx.fillStyle = a.accent;
    ctx.font = '500 24px "Noto Serif SC", serif';
    ctx.fillText(v, bx+bw, y);

    ctx.fillStyle = "rgba(36,28,38,.09)";
    roundRect(ctx, bx, y+18, bw, 8, 4); ctx.fill();

    const fg = ctx.createLinearGradient(bx,0,bx+bw,0);
    fg.addColorStop(0, hexA(a.accent,.45));
    fg.addColorStop(1, a.accent);
    ctx.fillStyle = fg;
    roundRect(ctx, bx, y+18, Math.max(8,bw*v/100), 8, 4); ctx.fill();
  });

  // 语录
  ctx.textAlign = "center";
  ctx.fillStyle = "#241C26";
  ctx.font = '500 40px "Noto Serif SC", serif';
  const qLines = wrapLines(ctx, "「" + a.quote + "」", 780);
  const qStart = 1090 - (qLines.length-1)*30;
  qLines.forEach((ln,i)=> ctx.fillText(ln, W/2, qStart + i*62));

  // 关键词
  ctx.fillStyle = "rgba(90,80,92,.55)";
  ctx.font = '300 22px "Noto Sans SC", sans-serif';
  drawSpaced(ctx, a.kws.join("  ·  "), W/2, 1238, 2);

  // 页脚
  ctx.strokeStyle = "rgba(36,28,38,.1)";
  ctx.beginPath(); ctx.moveTo(W/2-40, 1288); ctx.lineTo(W/2+40, 1288); ctx.stroke();

  ctx.fillStyle = "rgba(90,80,92,.5)";
  ctx.font = '300 20px "Noto Sans SC", sans-serif';
  drawSpaced(ctx, "LOVE TYPE · 恋爱人格鉴定", W/2, 1338, 3);

  // 下载
  return cv;
}

async function saveCard(){
  const cv = await buildCard();
  cardUrl = cv.toDataURL("image/png");
  document.getElementById("cardImg").src = cardUrl;
  document.getElementById("cardModal").classList.add("on");
  document.body.style.overflow = "hidden";
}

function closeCardModal(){
  document.getElementById("cardModal").classList.remove("on");
  document.body.style.overflow = "";
}

/* ---------- 路由 ---------- */
function render(){
  if(state.screen === "intro") renderIntro();
  else if(state.screen === "quiz") renderQuiz();
  else if(state.screen === "result") renderResult();
  else if(state.screen === "analyzing") renderAnalyzing();
}

/* ---------- 人格卡弹层 ---------- */
let cardUrl = "";
document.getElementById("cmClose").addEventListener("click", closeCardModal);
document.getElementById("cardModal").addEventListener("click", e=>{
  if(e.target && e.target.id === "cardModal") closeCardModal();
});
document.getElementById("cmSave").addEventListener("click", ()=>{
  if(!cardUrl) return;
  const a = ARCH[state.result.key];
  const link = document.createElement("a");
  link.href = cardUrl;
  link.download = `恋爱人格_${a.name}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast("已保存 · 也可以长按卡片");
});

render();
