(() => {
  if (!["https://caser.new","https://www.caser.new"].includes(location.origin)) return;
  const S=globalThis.DepTracker;
  const fields={
    balance:["header-coin-balance-desktop","header-coin-balance-mobile","profile-balance","balance"],
    withdrawn:["profile-withdrawn-total"],
    items:["header-inventory-balance-desktop","header-inventory-balance-mobile","profile-inventory-total"]
  };
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  let panel=null;
  function show(compact=false) {
    if (panel?.host.isConnected) {panel.expand();return;}
    panel?.dispose();
    const host=document.createElement("aside");
    host.id="deptracker-panel";
    host.style.cssText="all:initial!important;position:fixed!important;inset:auto 16px 16px auto!important;z-index:2147483647!important;display:block!important;isolation:isolate!important";
    const ui=globalThis.DepTrackerView.mount(host);
    const {q,run,notice}=ui;
    const shell=q(".panel"), mini=q(".mini"), header=q("header"), form=q(".manual"), input=q("input");
    let session=null, drag=null, anchor=null, writing=false, manual=null;
    const place=(right,bottom)=>{
      const x=Math.max(12,Math.min(right,innerWidth-host.offsetWidth-12));
      const y=Math.max(12,Math.min(bottom,innerHeight-host.offsetHeight-12));
      host.style.setProperty("right",x+"px","important");
      host.style.setProperty("bottom",y+"px","important");
    };
    function fit(){place(anchor?.right??16,anchor?.bottom??16);}
    function collapse(value) {
      host.style.setProperty("width",value?"max-content":"min(384px, calc(100vw - 24px))","important");
      host.style.setProperty("max-width","calc(100vw - 24px)","important");
      shell.hidden=value;mini.hidden=!value;
      fit();
    }
    function dispose(){
      session=null;
      resize.disconnect();
      window.removeEventListener("resize",fit);
      chrome.storage.onChanged.removeListener(onStorage);
      host.remove();
      if (panel?.host===host) panel=null;
    }
    function setManual(value) {
      manual=Number.isFinite(value) && value>=0 ? value : null;
      input.value=ui.hidden || manual===null ? "" : String(manual).replace(".",",");
    }
    function onStorage(changes,area){
      if (area!=="local" || !host.isConnected) return;
      if (changes.depTrackerMask) {
        ui.mask(changes.depTrackerMask.newValue);
        setManual(manual);
      }
      if (changes.manualItems) setManual(changes.manualItems.newValue);
      if (changes[S.key] && !session) {
        const next=changes[S.key].newValue;
        ui.draw(S.valid(next)?next:null);
      }
    }
    const resize=new ResizeObserver(fit);
    panel={host,expand:()=>collapse(false),dispose};
    document.documentElement.append(host);
    collapse(compact);
    resize.observe(host);
    window.addEventListener("resize",fit);
    chrome.storage.onChanged.addListener(onStorage);
    q(".close").onclick=dispose;
    q(".minimize").onclick=()=>{collapse(true);mini.focus();};
    mini.onclick=()=>{collapse(false);q(".minimize").focus();};
    header.onpointerdown=e=>{
      if (e.button!==0 || e.target.closest("button")) return;
      const rect=host.getBoundingClientRect();
      drag={x:e.clientX,y:e.clientY,right:innerWidth-rect.right,bottom:innerHeight-rect.bottom};
      header.setPointerCapture(e.pointerId);
    };
    header.onpointermove=e=>{
      if (!drag || !header.hasPointerCapture(e.pointerId)) return;
      place(drag.right+drag.x-e.clientX,drag.bottom+drag.y-e.clientY);
      anchor={right:parseFloat(host.style.right),bottom:parseFloat(host.style.bottom)};
    };
    header.onlostpointercapture=()=>{drag=null;};
    ui.root.addEventListener("keydown",event=>{
      event.stopPropagation();
      if (event.key==="Escape") {
        if (!form.hidden) {q(".edit").click();q(".edit").focus();}
        else collapse(!shell.hidden);
      }
    });
    chrome.storage.local.get([S.key,"manualItems","depTrackerMask"]).then(data=>{
      if (!host.isConnected) return;
      ui.mask(data.depTrackerMask);
      setManual(data.manualItems);
      if (S.valid(data[S.key])) ui.draw(data[S.key]);
    }).catch(()=>notice("Не удалось прочитать локальную сводку.","warn"))
      .finally(()=>{run.disabled=false;});

    q(".edit").addEventListener("click",()=>{
      setManual(manual);
      q(".error").hidden=true;
    });
    form.onsubmit=async event=>{
      event.preventDefault();
      if (session || writing) return;
      const raw=input.value.trim(), value=raw ? S.money(raw) : null;
      if (raw && (value===null || value<0)) {
        q(".error").textContent="Укажи сумму в COINS, например 1 500,50.";
        q(".error").hidden=false;
        return;
      }
      writing=run.disabled=q(".manual button").disabled=true;
      try {
        const stored=await chrome.storage.local.get(S.key);
        const snapshot=stored[S.key];
        const patch={};
        if (value!==null) patch.manualItems=value;
        if (S.valid(snapshot) && (snapshot.manual || snapshot.items===null)) {
          const updated={...snapshot,items:value,manual:value!==null};
          updated.net=S.net(updated);
          patch[S.key]=updated;
        }
        if (value===null) await chrome.storage.local.remove("manualItems");
        if (Object.keys(patch).length) await chrome.storage.local.set(patch);
        setManual(value);
        if (patch[S.key]) ui.draw(patch[S.key]);
        form.hidden=true;
        q(".edit").setAttribute("aria-expanded","false");
        notice(value===null?"Оценка сброшена.":patch[S.key]?"Оценка учтена.":"Оценка сохранена. Сейчас используется стоимость с сайта.","ok");
      } catch {notice("Не удалось сохранить оценку.","warn");}
      finally {writing=run.disabled=q(".manual button").disabled=false;}
    };

    // A session owns all in-memory rows until a verified last page.
    function active(job) {return session===job && host.isConnected && job.path===location.pathname;}
    function end(job,message,tone="warn") {
      if (job!==session) return;
      session=null;
      ui.busy(null);
      notice(message,tone);
    }
    q(".cancel").onclick=()=>{if (session && !writing) end(session,"Сбор остановлен. Сводка не изменилась.","");};
    async function stablePage(job,before) {
      const deadline=Date.now()+(before?15000:3500);
      let previous=null, since=0;
      while (active(job) && Date.now()<deadline) {
        const page=S.pageState(document);
        if (page && (!before || page.signature!==before.signature)) {
          const fingerprint=JSON.stringify([page.signature,page.index,page.max,page.first,page.last,!!page.dialog,!!page.dialog?.more,page.rows.invalid,[...page.rows.entries]]);
          if (previous!==fingerprint) since=Date.now();
          const delay=page.dialog && !page.dialog.more ? 1100 : 225;
          if (previous===fingerprint && Date.now()-since>=delay && !page.rows.invalid) return page;
          previous=fingerprint;
        } else previous=null;
        await wait(260);
      }
      return null;
    }
    function pause(job,message) {
      job.waiting=true;
      const result=job.batch.result();
      ui.busy(result,true);
      notice("Учтено страниц · "+result.pages+". "+message,"warn");
    }
    async function commit(job,result) {
      const saved=await chrome.storage.local.get("manualItems");
      if (!active(job)) return;
      const data={origin:location.origin,at:Date.now(),count:result.count,pages:result.pages,deposits:result.deposits};
      if (result.operations) data.operations=result.operations;
      if (result.firstDay && result.lastDay) {data.firstDay=result.firstDay;data.lastDay=result.lastDay;}
      for (const [field,ids] of Object.entries(fields)) data[field]=S.metric(document,ids) ?? job.initial[field];
      data.manual=data.items===null && Number.isFinite(saved.manualItems) && saved.manualItems>=0;
      if (data.manual) data.items=saved.manualItems;
      data.net=S.net(data);
      writing=true;
      q(".cancel").disabled=true;
      try {
        await chrome.storage.local.set({[S.key]:data});
        if (!active(job)) return;
        ui.draw(data);
        end(job,data.net===null?"Зачисленных пополнений · "+data.count:"","ok");
      } finally {writing=false;q(".cancel").disabled=false;}
    }
    async function readDialog(job,page) {
      let batches=0;
      while (active(job)) {
        if (!page?.dialog || page.rows.invalid) {
          end(job,"Загрузка прервалась. Проверь «Историю баланса» и повтори подсчёт. Предыдущий итог сохранён.");
          return;
        }
        const {rows,dialog}=page;
        const result={pages:++batches,count:rows.count,deposits:rows.deposits,operations:rows.ids.size,firstDay:rows.firstDay,lastDay:rows.lastDay};
        ui.busy(result);
        notice("Прочитано операций · "+result.operations+"   /   Зачислено · "+result.count);
        if (!dialog.more) {
          await commit(job,result);
          return;
        }
        if (!dialog.canClick || !dialog.more.isConnected || batches>=500) {
          end(job,"Открой следующую часть истории кнопкой «Загрузить ещё» и повтори подсчёт. Сводка не изменена.");
          return;
        }
        dialog.more.click();
        const next=await stablePage(job,page);
        if (!active(job)) return;
        if (!next || next.rows.ids.size<=rows.ids.size || [...rows.ids].some(id=>!next.rows.ids.has(id))
          || [...rows.entries].some(([id,amount])=>next.rows.entries.get(id)!==amount)) {
          end(job,"Не удалось проверить продолжение истории. Дождись загрузки и повтори подсчёт. Сводка не изменена.");
          return;
        }
        page=next;
      }
    }
    async function scan(job) {
      const continuing=job.waiting;
      job.waiting=false;
      ui.busy(job.batch.result());
      notice("Проверяю таблицу пополнений…");
      let page=await stablePage(job,null);
      if (page?.dialog && !continuing && active(job)) {
        await readDialog(job,page);
        return;
      }
      let automatic=false;
      while (active(job)) {
        if (!page) {
          if (S.pageState(document)?.rows.invalid) return end(job,"Не удалось распознать часть платежей. Сводка не изменилась.");
          if (job.batch.result().pages) return pause(job,"Проверь, что открыта следующая страница истории.");
          return end(job,"В профиле нажми «История баланса». Дождись загрузки таблицы и повтори подсчёт.");
        }
        if (!continuing && !job.batch.result().pages && !page.first) {
          if (page.index===null && !page.group) {
            return end(job,"Зачисленных пополнений на экране · "+page.rows.count+". Границы истории не видны, сводка не сохранена.");
          }
          return end(job,"Начни с первой страницы истории пополнений без фильтров по датам.");
        }
        if (!job.batch.add(page,automatic)) {
          if (job.batch.result().pages) return pause(job,"Нужна страница № "+(job.batch.result().pages+1)+" без пропусков и повторов.");
          return end(job,"Проверь первую страницу истории и попробуй снова.");
        }
        const result=job.batch.result();
        ui.busy(result);
        notice("Обработано страниц · "+result.pages+(result.max?" из "+result.max:"")+"   /   Зачислено · "+result.count);
        if (result.complete) {await commit(job,result);return;}
        if (!S.canTurn(page.next) || result.pages%300===0)
          return pause(job,"Открой страницу № "+(result.pages+1)+" в этой вкладке и добавь её.");
        page.next.click();
        page=await stablePage(job,page);
        automatic=true;
      }
    }
    run.onclick=async()=>{
      if (writing || (session && !session.waiting)) return;
      if (!session) {
        const initial={};
        for (const [field,ids] of Object.entries(fields)) initial[field]=S.metric(document,ids);
        session={path:location.pathname,batch:S.accumulator(),initial,waiting:false};
      }
      const job=session;
      try {await scan(job);}
      catch {end(job,"Не удалось завершить подсчёт. Проверь историю и повтори попытку.");}
      finally {if (job===session && !active(job)) end(job,"Страница изменилась. Сводка не обновлена.");}
    };
  }
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if (sender.id!==chrome.runtime.id || message?.type!=="DEPtracker.open") return;
    show();respond({ok:true});
  });
  // Offer a shortcut when the history appears. Do not start a scan or show
  // the saved amount merely because the user opened the dialog.
  let wasVisible=false, timer;
  const detect=()=>{
    timer=null;
    if (!chrome.runtime?.id) {observer.disconnect();return;}
    const visible=!![...document.querySelectorAll('tr[data-testid^="balance-history-row-"],table thead')]
      .find(node=>node.getClientRects().length && (node.tagName==="TR" ||
        /id.*(?:дата и время|date).*(?:метод|method).*(?:сумма|amount).*(?:статус|status)/iu.test(node.textContent.replace(/\s+/gu," "))));
    if (visible && !wasVisible && !panel?.host.isConnected) show(true);
    wasVisible=visible;
  };
  const observer=new MutationObserver(changes=>{
    if (timer || !changes.some(change=>[...change.addedNodes,...change.removedNodes]
      .some(node=>node.nodeType===1 && (node.matches("table,thead,tr,tbody") || node.querySelector("table,thead,tr,tbody"))))) return;
    timer=setTimeout(detect,240);
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  detect();
})();
