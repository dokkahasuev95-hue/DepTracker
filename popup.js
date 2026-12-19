(() => {
  const S=globalThis.DepTracker;
  const ui=globalThis.DepTrackerView.mount(document.querySelector("#popup"),true);
  // Only extension content scripts can receive this message. No need to read the tab URL.
  ui.run.onclick=async()=>{
    ui.run.disabled=true;
    try {
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      const answer=await chrome.tabs.sendMessage(tab.id,{type:"DEPtracker.open"},{frameId:0});
      if (!answer?.ok) throw new Error();
      window.close();
    } catch {
      ui.notice("Открой вкладку caser.new. Если она уже открыта, обнови страницу и попробуй снова.","warn");
    } finally {ui.run.disabled=false;}
  };
  chrome.storage.local.get([S.key,"depTrackerMask"]).then(saved=>{
    ui.mask(saved.depTrackerMask);
    if (S.valid(saved[S.key])) ui.draw(saved[S.key]);
  }).catch(()=>ui.notice("Не удалось прочитать сводку.","warn"))
    .finally(()=>{ui.run.disabled=false;});
})();
