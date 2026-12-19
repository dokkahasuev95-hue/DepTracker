/* Shared popup and panel. Only static markup and our own SVG paths go into the template.
   Values from the page and extension storage are written as text. */
(() => {
  const S = globalThis.DepTracker;
  const paths = {
    eye:'<path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    blind:'<path d="m3 3 18 18M9 5.4A10 10 0 0 1 12 5c6.3 0 10 7 10 7a21 21 0 0 1-3.1 3.9m-3 2.3A10 10 0 0 1 12 19C5.7 19 2 12 2 12a20 20 0 0 1 4-4.9M10 10a3 3 0 0 0 4 4"/>',
    minus:'<path d="M5 12h14"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
    box:'<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10m-4.5-17L16 9.6"/>',
    wallet:'<path d="M20 9V7H5a2 2 0 0 1-.4-4H17v4M3 5v13c0 1.2.8 2 2 2h15v-4"/><path d="M21 11h-5a2.5 2.5 0 0 0 0 5h5Z"/>',
    pencil:'<path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1ZM14 6l4 4"/>',
    sync:'<path d="M20 10a8 8 0 0 0-13.6-4L4 9m0 0V4m0 5h5M4 14a8 8 0 0 0 13.6 4l2.4-3m0 0v5m0-5h-5"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>',
    scan:'<path d="M4 9V6c0-1 .9-2 2-2h3m6 0h3a2 2 0 0 1 2 2v3M4 15v3a2 2 0 0 0 2 2h3m6 0h3a2 2 0 0 0 2-2v-3M2 12h20"/>'
  };
  const icon = (id, size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`;
  const logo = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#ffce55"/><path d="M15 13h18a19 19 0 0 1 0 38H15V28h10v13h8a9 9 0 0 0 0-18H15Z" fill="#17181c"/><path d="M30 28h4a4 4 0 0 1 0 8h-4z" fill="#17181c"/></svg>`;
  const contours = `<svg class="contours" viewBox="0 0 210 160" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".85">${Array.from({length:28},(_,i)=>
    `<path d="M${25+i*5} -15 C${116+i*3} ${13+i},${24+i*5} ${68+i},${114+i*4} ${78+i*3} S${154+i*6} 180,245 186"/>`).join("")}</svg>`;
  const illustration = `<svg class="receipt" viewBox="0 0 112 108" aria-hidden="true">
    <g transform="rotate(13 64 54)"><rect x="39" y="18" width="58" height="76" rx="10" fill="#343a45" stroke="#525762"/><path stroke="#717682" stroke-width="3" stroke-linecap="round" d="M53 33h28M53 43h19M53 54h24"/></g>
    <g transform="rotate(-10 48 53)"><rect x="14" y="13" width="60" height="79" rx="10" fill="#ffcf59" stroke="#ffe0a2"/><path stroke="#62471c" stroke-width="4" stroke-linecap="round" d="M28 29h32M28 40h16"/><path fill="#372f22" d="M28 61h7v15h-7zm12-9h7v24h-7zm12 5h7v19h-7z"/></g>
    <circle cx="81" cy="80" r="16" stroke="#ffd679" stroke-width="2" fill="#23252b"/><path d="m74 80 5 5 9-10" fill="none" stroke="#ffd679" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/></svg>`;
  const css = `
    :host{all:initial;display:block;color-scheme:dark;direction:ltr}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .app{--text:#f4f4f6;--sub:#b1b5c1;--quiet:#9b9faa;--stroke:#343740;--gold:#ffce55;--blue:#99baff;
      width:100%;position:relative;font:14px/1.43 "Segoe UI Variable Text","Segoe UI",Arial,sans-serif;
      color:var(--text);font-variant-numeric:tabular-nums;letter-spacing:normal;text-align:left;color-scheme:dark}
    .panel{border-radius:23px;background:#17191ffb;box-shadow:0 16px 54px #05060a70,0 4px 12px #0002;border:1px solid #41434b;
      max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#555963 transparent}
    .popup{background:#17191f;max-height:592px;overflow:auto;scrollbar-width:thin}
    .panel,.popup{padding:17px 18px 15px}
    header,.line,.group,.stats,.tool,.btn,.mini,footer,summary,.legend,.notice{display:flex;align-items:center}
    header{gap:10px;user-select:none;margin-bottom:16px}
    .panel header{cursor:grab;touch-action:none}
    .panel header:active{cursor:grabbing}
    .logo{width:37px;height:37px;flex-shrink:0}
    .brand{margin-right:auto;line-height:1.15}
    .brand b{font-size:18px;font-weight:730;letter-spacing:-.7px}
    .brand span{display:block;color:var(--sub);font-size:12px;margin-top:3px;letter-spacing:.15px}
    .group{gap:3px}
    button,input{appearance:none;display:block;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit}
    button{cursor:pointer;transition:background .16s ease,color .16s ease,transform .15s ease}
    button:disabled{opacity:.55;cursor:default}
    button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
    button:active:not(:disabled){transform:scale(.975)}
    .tool{width:31px;height:31px;flex-shrink:0;justify-content:center;color:var(--sub);border-radius:9px}
    .tool:hover,.tool[aria-expanded=true]{color:white;background:#ffffff10}
    .privacy[aria-pressed=true]{color:var(--gold)}
    .sep{height:16px;width:1px;background:var(--stroke);margin:0 4px}
    .hero,.intro{isolation:isolate;position:relative;overflow:hidden;border:1px solid #383b43;border-radius:17px;
      background:radial-gradient(ellipse at 108% 0%,#483c2680,transparent 58%),linear-gradient(112deg,#282b33,#202228)}
    .hero{padding:14px 16px 16px}
    .contours{position:absolute;z-index:-1;top:-18px;right:-43px;width:222px;color:#ffcf6847;pointer-events:none;mask-image:linear-gradient(110deg,transparent 12%,#000 85%)}
    .intro{padding:18px 17px}
    .intro .receipt{display:block;width:94px;margin:-6px 0 10px -5px}
    h2{margin:0 0 7px;font-size:21px;font-weight:680;line-height:1.17;letter-spacing:-.6px}
    .intro p{font-size:13px;color:#c4c7d0;margin:0;max-width:275px;line-height:1.55}
    .legend{font-size:13px;font-weight:520;gap:6px;color:#c6c9d2}
    .legend .tool{width:21px;height:21px;position:relative;top:1px}
    .total{display:block;font-size:33px;font-weight:680;line-height:1.18;letter-spacing:-1.1px;margin:5px 0 3px;overflow-wrap:anywhere}
    .total.small{font-size:26px}
    .unit{font-size:13px;font-weight:650;letter-spacing:.45px;color:#c6c9d2;white-space:nowrap;margin-left:8px}
    .range{font-size:12px;color:#bdc1ce;display:flex;align-items:center;gap:6px;margin:9px 0 0 2px;padding:8px 0 1px;border-top:1px solid var(--stroke)}
    .range span{margin-left:auto;font-weight:540}
    .total[data-sign=minus]{color:#ff9790}.total[data-sign=plus]{color:#83e5bb}
    .caption{color:var(--sub);font-size:12px;margin-top:6px}
    .hint{font-size:12px;color:#e2e4ec;margin-top:9px;line-height:1.55;max-width:96%}
    .compare{padding:17px 2px 15px}
    .stats{justify-content:space-between;align-items:flex-start;gap:12px}
    .stats>div{min-width:0;max-width:50%}
    .stats>div:last-child{text-align:right}
    .stats>div:last-child .legend{justify-content:flex-end}
    .dot{display:block;width:8px;height:8px;flex-shrink:0;background:var(--gold);border-radius:50%}
    .out{background:var(--blue)}
    .stats strong{font-size:17px;display:block;margin-top:3px;font-weight:650;letter-spacing:-.35px;overflow-wrap:anywhere}
    .bar{display:flex;gap:3px;margin-top:12px;height:6px}
    .bar i{display:block;border-radius:2px;min-width:3px}.bar i:first-child{background:var(--gold)}
    .lines{border-top:1px solid var(--stroke);padding-top:7px}
    .line{min-height:36px;gap:9px;font-size:13px;color:#c6c9d2;padding:0 2px}
    .line>svg,.line .tool{color:#aeb3c0}
    .line strong{margin-left:auto;color:var(--text);font-size:14px;font-weight:620;overflow-wrap:anywhere;text-align:right}
    .line .tool{width:25px;height:25px;margin-left:-6px}
    .line .tool:hover{color:var(--gold)}
    .manual{padding:10px 12px 12px;margin:6px 0 3px;border-radius:12px;background:#23262e;font-size:12px}
    .manual input{padding:8px 10px;min-width:0;width:100%;background:#15171e;border-radius:8px;border:1px solid #434855;font-size:14px}
    .manual .group{gap:7px;margin:7px 0}
    .manual button{padding:10px;color:var(--gold);font-weight:620;background:#ffce5514;border-radius:8px}
    .manual small{color:var(--sub);font-size:11.5px}
    .manual .error{color:#ffa89f;margin:6px 0 0}
    .notice{font-size:12px;color:var(--sub);line-height:1.5;gap:7px;margin-top:11px;overflow-wrap:anywhere}
    .notice:empty{display:none}
    .notice[data-tone=warn]{color:#ffda90}.notice[data-tone=ok]{color:#8ce2bf}
    .btn{width:100%;min-height:44px;background:var(--gold);justify-content:center;
      color:#211d14;border-radius:12px;gap:9px;margin-top:15px;font-weight:670;font-size:14px}
    .btn:hover:not(:disabled){background:#ffdb7f}
    .secondary{background:#2b2e37;color:var(--text);margin-top:8px}
    .secondary:hover:not(:disabled){background:#373a42}
    footer{margin:13px 1px 0;justify-content:space-between;color:var(--quiet);font-size:11.5px;line-height:16px}
    footer span{display:flex;align-items:center;gap:5px}
    .progress{height:5px;background:#393d47;border-radius:8px;margin-top:12px;overflow:hidden}
    .progress i{display:block;height:100%;background:var(--gold);border-radius:8px;transition:width .25s ease}
    .progress.wait i{width:35%;animation:sweep 1.5s ease-in-out infinite alternate}
    @keyframes sweep{from{transform:translateX(-20%)}to{transform:translateX(205%)}}
    .mini{border-radius:40px;padding:7px 15px 7px 7px;gap:10px;font-weight:650;font-size:14px;background:#1a1d23;
      border:1px solid #45474f;box-shadow:0 8px 28px #0004;max-width:100%;overflow-wrap:anywhere}
    .mini .logo{width:30px;height:30px;border-radius:50%;overflow:hidden}
    .mini:hover{background:#252830}
    @media (max-width:345px){.panel{padding:13px 12px}.brand b{font-size:16px}.sep{display:none}.group{gap:0}.stats strong{font-size:15px}.total{font-size:27px}.hero{padding:12px}.line{gap:6px}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  `;
  const tool = (id,label,glyph,size) => `<button type="button" class="tool ${id}" title="${label}" aria-label="${label}">${icon(glyph,size)}</button>`;
  const clock = new Intl.DateTimeFormat("ru-RU",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"});
  function mount(host, popup=false) {
    const shadow = host.attachShadow({mode:"closed"});
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    shadow.adoptedStyleSheets = [sheet];
    shadow.innerHTML = `<div class="app" lang="ru">
      <section class="${popup?"popup":"panel"}" aria-label="DepTracker">
        <header>${logo}<div class="brand"><b>DepTracker</b><span>caser.new</span></div>
          <div class="group">${tool("privacy","Скрыть суммы","eye",19)}
            ${popup?"":`<i class="sep"></i>${tool("minimize","Свернуть панель","minus")}${tool("close","Закрыть панель","close")}`}
          </div>
        </header>
        <div class="intro">${contours}${illustration}
          <h2>Сводка за всё время</h2>
          <p>${popup?"В профиле на caser.new нажми «История баланса», затем открой панель DepTracker.":"Открой «Историю баланса» в профиле. DepTracker загрузит все операции и учтёт только зачисленные пополнения."}</p>
        </div>
        <div class="report" hidden>
          <div class="hero">${contours}
            <div class="legend"><span>Итог за всё время</span>${tool("explain","Как считается итог","info",15)}</div>
            <strong class="total"></strong><div class="caption"></div>
            <div class="hint" hidden>Выведено + баланс + стоимость инвентаря − пополнения. Все суммы указаны в COINS по данным Caser. Если данных не хватает, итог останется пустым.</div>
          </div>
          <div class="compare">
            <div class="stats">
              <div><div class="legend"><i class="dot"></i>Пополнено</div><strong data-field="deposits"></strong></div>
              <div><div class="legend"><i class="dot out"></i>Выведено</div><strong data-field="withdrawn"></strong></div>
            </div>
            <div class="bar" aria-hidden="true"><i></i><i class="out"></i></div>
          </div>
          <div class="lines">
            <div class="line">${icon("wallet",17)}Баланс<strong data-field="balance"></strong></div>
            <div class="line">${icon("box",17)}<span class="itemsLabel">Инвентарь</span>${popup?"":tool("edit","Оценить инвентарь","pencil",14)}<strong data-field="items"></strong></div>
            <div class="range" hidden>${icon("clock",15)}Период<span></span></div>
          </div>
        </div>
        ${popup?"":`<form class="manual" hidden>
          <label for="amount">Стоимость инвентаря в COINS</label>
          <div class="group"><input id="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" maxlength="24"><button type="submit">Сохранить</button></div>
          <small>Если сайт не показывает стоимость, возьму эту сумму. Чтобы сбросить её, сохрани пустое поле.</small>
          <p class="error" role="alert" hidden></p>
        </form>`}
        <div class="notice" role="status" aria-live="polite"></div>
        <div class="progress" hidden><i></i></div>
        <button type="button" class="btn run" disabled></button>
        <button type="button" class="btn secondary cancel" hidden>${icon("stop",16)}Остановить сбор</button>
        <footer><span>${icon("lock",13)}Только на этом устройстве</span><span class="time"></span></footer>
      </section>
      <button class="mini" type="button" title="Развернуть DepTracker" hidden>${logo}<span></span></button>
    </div>`;
    const q = sel => shadow.querySelector(sel);
    const run = q(".run"), privacy = q(".privacy"), explain = q(".explain");
    let hidden = false, current = null, progress = null;
    const setButton = (glyph, name) => {run.innerHTML = icon(glyph,17);run.append(document.createTextNode(name));};
    const notice = (message="",tone="") => {q(".notice").textContent=message;q(".notice").dataset.tone=tone;};
    const money = n => !Number.isFinite(n) ? "—" : hidden ? "••••" : S.format(n);
    const mini = () => {q(".mini span").textContent = progress ? (progress.operations?"Операций · "+progress.operations:"Страниц · "+progress.pages) : "DepTracker";};
    function draw(data=current) {
      current = data;
      q(".intro").hidden = !!data;
      q(".report").hidden = !data;
      privacy.hidden = !data;
      const label = hidden ? "Показать суммы" : "Скрыть суммы";
      privacy.title=label; privacy.setAttribute("aria-label",label); privacy.setAttribute("aria-pressed",String(hidden));
      privacy.innerHTML=icon(hidden?"blind":"eye",19);
      q(".time").textContent = data ? clock.format(data.at) : "v"+chrome.runtime.getManifest().version;
      q(".time").title = data ? "Время подсчёта" : "Версия расширения";
      if (!progress) {
        if (popup) setButton("arrow","Открыть панель");
        else if (data) setButton("sync","Обновить сводку");
        else setButton("scan","Посчитать всю историю");
      }
      mini();
      if (!data) return;
      const net=S.net(data), total=q(".total");
      total.textContent = (net>0 && !hidden?"+":"")+money(net);
      total.dataset.sign = hidden || net===null ? "" : net<0 ? "minus" : net>0 ? "plus":"";
      total.classList.toggle("small",total.textContent.length>12);
      const unit=document.createElement("span");
      unit.className="unit";
      unit.textContent="COINS";
      total.append(unit);
      const shortDay=d=>d.split("-").reverse().join(".");
      q(".range").hidden=!(data.firstDay && data.lastDay);
      if (!q(".range").hidden) q(".range span").textContent=shortDay(data.firstDay)+(data.firstDay!==data.lastDay?" — "+shortDay(data.lastDay):"");
      const n = data.count, plural = n%100>=11 && n%100<=14 ? "пополнений" : n%10===1?"пополнение":n%10>=2 && n%10<=4?"пополнения":"пополнений";
      const missing = [["withdrawn","выводы"],["balance","баланс"],["items","инвентарь"]].filter(([key])=>!Number.isFinite(data[key])).map(([,name])=>name);
      q(".caption").textContent = missing.length ? "Нет данных · "+missing.join(", ") : n+" "+plural+(data.operations?"  ·  Операций всего "+data.operations:"  ·  "+data.pages+" стр.");
      for (const key of ["deposits","withdrawn","balance","items"]) q('[data-field="'+key+'"]').textContent = money(data[key]);
      q(".itemsLabel").textContent=data.manual && !hidden?"Инвентарь (вручную)":"Инвентарь";
      const bar=q(".bar");
      bar.hidden = hidden || !Number.isFinite(data.withdrawn) || data.deposits + data.withdrawn === 0;
      [data.deposits,data.withdrawn].forEach((value,i)=>{
        const segment=bar.children[i];segment.hidden = !value || hidden;
        segment.style.flexGrow=hidden?"0":String(value||0);
      });
    }
    function busy(result,manual=false) {
      progress=result;
      q(".cancel").hidden = !result;
      run.disabled = !!result && !manual;
      q(".progress").hidden = !result;
      if (!popup) {
        q(".edit").disabled=!!result;
        if (result) q(".manual").hidden=true;
      }
      if (!result) { draw();return; }
      q(".progress").classList.toggle("wait",!manual && !result.max);
      q(".progress i").style.width = result.max ? (100*result.pages/result.max)+"%" : manual?"100%":"";
      setButton(manual?"list":"sync",manual?"Добавить открытую страницу":"Считаю историю…");
      mini();
    }
    function toggle(button, target, shown) {
      target.hidden = !shown;
      button.setAttribute("aria-expanded",String(shown));
    }
    explain.setAttribute("aria-expanded","false");
    explain.onclick=()=>toggle(explain,q(".hint"),q(".hint").hidden);
    function mask(state) {
      hidden=!!state;
      if (hidden && !popup) {toggle(q(".edit"),q(".manual"),false);q("input").value="";}
      draw();
    }
    privacy.onclick=async()=>{
      mask(!hidden);
      try {await chrome.storage.local.set({depTrackerMask:hidden});}
      catch {notice("Не удалось сохранить настройку видимости.","warn");}
    };
    if (!popup) {
      q(".edit").setAttribute("aria-expanded","false");
      q(".edit").onclick=()=>{
        if (hidden) {notice("Включи показ сумм, чтобы изменить оценку.","warn");return;}
        toggle(q(".edit"),q(".manual"),q(".manual").hidden);
        if (!q(".manual").hidden) q("input").focus();
      };
    }
    draw();
    return {q,run,notice,draw,busy,mask,get hidden(){return hidden;},get data(){return current;},
      get manualInput(){return q("input");},root:shadow};
  }
  globalThis.DepTrackerView = {mount};
})();
