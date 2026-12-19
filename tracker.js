/* Pure read-only accounting helpers. */
(() => {
  const clean = value => String(value ?? "").replace(/\s+/gu, " ").trim();
  function money(value) {
    const raw = clean(value).replace(/(?:₽|руб\.?|RUB|COINS?)$/iu, "").trim().replace(/^([+\-−]) /u,"$1");
    if (!/^[+\-−]?(?:\d+|\d{1,3}(?: \d{3})+|\d{1,3}(?:\.\d{3})+(?=,)|\d{1,3}(?:,\d{3})+(?=\.))(?:[.,]\d{1,2})?$/u.test(raw)) return null;
    const tail = raw.match(/[.,](\d{1,2})$/u);
    const whole = (tail ? raw.slice(0, -tail[0].length) : raw).replace(/[ .,]/gu, "").replace("−", "-");
    const result = Number(tail ? whole + "." + tail[1] : whole);
    return Number.isSafeInteger(Math.round(result * 100)) ? result : null;
  }
  const found = (cells, pattern) => cells.findIndex(cell => pattern.test(clean(cell.textContent)));
  const headings = table => [...table.querySelectorAll("thead tr:last-child th,thead tr:last-child td")];
  const balanceColumns = table => {
    const header = headings(table);
    return header.length === 5 && [/^id$/i,/^(?:дата и время|date(?: and time)?|date & time)$/iu,/^(?:метод|method)$/iu,/^(?:сумма|amount)$/iu,/^(?:статус|status)$/iu]
      .every((pattern,i)=>pattern.test(clean(header[i].textContent)));
  };
  function histories(doc) {
    const totals = new Map(), ids = new Set(), tables = new Set(), columns = new Map();
    let invalid = 0, firstDay = "", lastDay = "";
    const candidates = new Set(doc.querySelectorAll('tr[data-testid^="balance-history-row-"]'));
    for (const table of doc.querySelectorAll("table")) {
      if (balanceColumns(table) && visible(table))
        for (const row of table.querySelectorAll("tbody tr")) if (row.cells.length>=5) candidates.add(row);
    }
    for (const row of candidates) {
      if (!visible(row)) continue;
      const table = row.closest("table");
      if (!table) continue;
      tables.add(table);
      const cells = [...row.querySelectorAll("td")];
      if (!columns.has(table)) {
        const headers = headings(table);
        columns.set(table, {
          statusIndex: found(headers, /статус|status/iu),
          amountIndex: found(headers, /сумма|amount/iu),
          idIndex: found(headers, /^(?:id|номер|№|идентификатор|transaction id|payment id)(?: (?:операции|платежа))?$/iu)
        });
      }
      const {statusIndex,amountIndex,idIndex} = columns.get(table);
      const match = clean(cells[1]?.textContent).match(/^(\d{2})\.(\d{2})\.(\d{4})\b/u);
      if (match) {
        const day = match[3]+"-"+match[2]+"-"+match[1];
        if (!firstDay || day<firstDay) firstDay=day;
        if (day>lastDay) lastDay=day;
      }
      const id = clean(cells[idIndex]?.textContent).replace(/^#\s*/u,"") || row.getAttribute("data-testid")?.slice("balance-history-row-".length);
      ids.add(id);
      const status = clean(cells[statusIndex < 0 ? 4 : statusIndex]?.textContent).replace(/^[✔✓✗✕×]\s*/u,"");
      if (!status || !id) { invalid++; continue; }
      if (cells.some(cell => /^(?:вывод|вывод средств|снятие|возврат|бонус|withdrawal|refund|bonus)$/iu.test(clean(cell.textContent)))) continue;
      if (/^(?:отмен|ошиб|не зачислен|неуспеш|отклон|ист[её]к|просроч|ожида|в обработке|в процессе|создан|не оплачен|возвра|failed|cancel|pending|error|expired|rejected|refunded|unpaid|processing)/iu.test(status)) continue;
      if (!/^(?:зачислен[оа]?|успешно(?: зачислен[оа]?)?|выполнен[оа]?|оплачен[оа]?|paid|success(?:ful)?|succeeded|completed)[.!]?$/iu.test(status)) {
        invalid++; continue;
      }
      const amount = money(cells[amountIndex < 0 ? 3 : amountIndex]?.textContent);
      if (amount === null || amount <= 0 || (totals.has(id) && totals.get(id) !== amount)) invalid++;
      else totals.set(id, amount);
    }
    return {deposits: [...totals.values()].reduce((sum, amount) => sum + Math.round(amount*100), 0)/100, count: totals.size, entries: totals, ids, tables, invalid,firstDay,lastDay};
  }

  const visible = node => (!node.getClientRects || node.getClientRects().length > 0) && !node.closest('[hidden]') && (!node.checkVisibility || node.checkVisibility({visibilityProperty:true}));
  const disabled = node => node.disabled || node.matches(":disabled") || Boolean(node.closest('[aria-disabled=true],[data-disabled=true],[data-disabled=""],.disabled'));
  const control = "button[type=button],button:not([type]),a[href],[role=button]";
  const unique = arr => arr.length === 1 ? arr[0] : null;
  const scanLabel = node => [node.getAttribute("aria-label"),node.getAttribute("title"),node.textContent,
    node.getAttribute("data-testid")?.match(/(?:pagination|page)-(prev|previous|next)(?:-button)?$/iu)?.[1],
    node.querySelector("svg.lucide-chevron-right") ? "next" : "",
    node.querySelector("svg.lucide-chevron-left") ? "prev" : ""].map(clean);
  // The balance dialog on caser.new appends batches to the same table.
  // Never look for generic "more" buttons elsewhere on the site.
  const moreText = /^(?:загрузить ещ[её]|показать ещ[её]|load more|show more)$/iu;
  function balanceDialog(table) {
    const marked = table.querySelector('tr[data-testid^="balance-history-row-"]');
    if (!marked && !balanceColumns(table)) return null;
    let node = table.parentElement;
    for (let i=0; node && i<9 && !node.matches("html,body,main,#root,#__next"); i++,node=node.parentElement) {
      if (node.querySelectorAll("table").length!==1) break;
      const title=[...node.querySelectorAll('h1,h2,h3,h4,h5,header,div,span,p,strong,b,[role=heading]')]
        .some(n=>!table.contains(n) && n.childElementCount<5 && /^(?:история баланса|balance history)$/iu.test(clean(n.textContent)) && visible(n));
      const controls=[...node.querySelectorAll('button,[role=button],a,[data-testid*="load-more" i],div,span')]
        .filter(n=>!table.contains(n) && !n.contains(table) && n.childElementCount<5 && scanLabel(n).some(s=>moreText.test(s)) && visible(n));
      const matches=controls.filter(n=>!controls.some(parent=>parent!==n && parent.contains(n) && parent.matches('button,[role=button],a,[data-testid*="load-more" i]')))
        .filter(n=>n.matches('button,[role=button],a,[data-testid*="load-more" i]') || !controls.some(child=>child!==n && n.contains(child)));
      const more=unique(matches);
      if (more || title) {
        const loading = node.querySelector('[aria-busy=true],[role=progressbar],[data-loading=true]');
        const error = [...node.querySelectorAll('[role=alert],.error')].some(n=>!table.contains(n) && visible(n) && clean(n.textContent));
        if (title || (more && marked && more.matches('button,[role=button]'))) {
          return {more, blocked:!!(error || loading || (more && disabled(more)) || matches.length>1),
            canClick:!!(more && !more.closest('a,form,[href],[formaction],[inert]') && !disabled(more)
              && (more.matches('button,[role=button]') || (title && getComputedStyle(more).cursor==="pointer")))};
        }
      }
    }
    return null;
  }
  function pager(table) {
    if (!table) return null;
    const groups = '[data-testid*="pagination" i]:not(button):not(a),nav[aria-label*="pagination" i],nav[aria-label*="страниц" i],[role=navigation][aria-label*="pagination" i],[role=navigation][aria-label*="страниц" i],.pagination,[class*="pagination_" i],[data-slot="pagination"]';
    let scan = table.parentElement;
    for (let depth=0;scan && depth<4;depth++,scan=scan.parentElement) {
      if ([...scan.querySelectorAll("table")].filter(visible).length !== 1) return null;
      const all = [...scan.querySelectorAll(groups)].filter(x => visible(x) && !x.matches(control) && !table.contains(x) && x.querySelector(control));
      if (!all.length) continue;
      return unique(all.filter(x => !all.some(y => x !== y && x.contains(y))));
    }
    return null;
  }
  function pageState(doc) {
    const rows = histories(doc);
    if (!rows.ids.size || rows.tables.size !== 1) return null;
    const table = [...rows.tables][0], group = pager(table);
    if (table.closest('[aria-busy=true]') || group?.closest('[aria-busy=true]')) return null;
    const buttons = group ? [...group.querySelectorAll(control)].filter(visible) : [];
    const direction = pattern => unique(buttons.filter(node => scanLabel(node).some(label => pattern.test(label))));
    const prev = direction(/^(?:предыдущая(?: страница)?|на предыдущую страницу|назад|previous(?: page)?|go to previous page|prev|[‹«←])$/iu);
    const next = direction(/^(?:следующая(?: страница)?|на следующую страницу|впер[её]д|далее|next(?: page)?|go to next page|[›»→])$/iu);
    const readNum = node => {
      const match = clean(node?.textContent).match(/^\d+$/u);
      return match && Number(match[0]) > 0 ? Number(match[0]) : null;
    };
    const number = readNum(group?.querySelector("[aria-current=page],[aria-current=true],[data-state=active],[data-active=true],.active"));
    const label = group ? [group,...group.querySelectorAll('span,p,div')].map(n=>clean(n.textContent))
      .map(str=>str.match(/^(?:(?:страница|стр\.|page)\s*)?(\d+)\s*(?:из|of|\/)\s*(\d+)$/iu)).find(Boolean) : null;
    const index = number ?? (label ? Number(label[1]) : null);
    const max = label ? Number(label[2]) : null;
    const first = index !== null ? index === 1 : Boolean(prev && disabled(prev));
    const numberControl = n => Number.isInteger(n) && n > 0 ? unique(buttons.filter(b=>readNum(b)===n && !disabled(b))) : null;
    const forward = next && !disabled(next) ? next : numberControl(index === null ? null : index+1);
    const last = !forward && (max !== null ? index === max : Boolean(next && disabled(next)));
    if (max !== null && (index !== Number(label[1]) || index < 1 || index > max)) return null;
    const dialog = group ? null : balanceDialog(table);
    if (dialog?.blocked) return null;
    return {rows, group, index, max, first, last, next:forward, dialog, signature:JSON.stringify([...rows.ids].sort())};
  }
  // Restrict automated navigation to ordinary non-submit controls within the history pager.
  // Normal links are left to the user: a document navigation would end this in-memory scan.
  function canTurn(button) {
    return Boolean(button && button.isConnected && button.tagName === "BUTTON" && !disabled(button) && (!button.form || button.type === "button"));
  }
  function accumulator() {
    const entries = new Map(), signatures = new Set();
    let finish = false, cents = 0, expectedPages = null;
    return {
      add(state, automatic = false) {
        if (!state || finish || state.rows.invalid || signatures.has(state.signature)) return false;
        const page = signatures.size + 1;
        if (page === 1 ? !state.first : state.first) return false;
        if (state.index === null ? page > 1 && !automatic : state.index !== page) return false;
        if (state.max && expectedPages && state.max !== expectedPages) return false;
        const limit = expectedPages ?? state.max;
        if (limit && (page > limit || (state.last && page !== limit))) return false;
        for (const [id, value] of state.rows.entries) {
          if (entries.has(id) && entries.get(id) !== value) return false;
        }
        expectedPages = limit;
        signatures.add(state.signature);
        for (const [id, value] of state.rows.entries) {
          if (!entries.has(id)) cents += Math.round(value * 100);
          entries.set(id, value);
        }
        finish = state.last;
        return true;
      },
      result() {
        return {pages:signatures.size, count:entries.size, deposits:cents/100, max:expectedPages, complete:finish};
      }
    };
  }
  function metric(doc, ids) {
    for (const id of ids) {
      for (const node of doc.querySelectorAll('[data-testid="' + id + '"]')) {
        if (!visible(node)) continue;
        const value = money(node.textContent) ?? money(clean(node.textContent).replace(/^(?:Выведено|Баланс|Инвентарь)\s*:?\s*/iu, ""));
        if (value !== null && value >= 0) return value;
      }
    }
    return null;
  }
  const net = ({withdrawn,balance,items,deposits}) => [withdrawn,balance,items,deposits].every(Number.isFinite)
    ? Math.round((withdrawn+balance+items-deposits)*100)/100 : null;
  const amountFormat = new Intl.NumberFormat("ru-RU",{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:"always"});
  const format = (value) => Number.isFinite(value) ? amountFormat.format(value).replace("-", "−") : "—";
  const key = "depTrackerSnapshotV30";
  const valid = data => data && ["https://caser.new","https://www.caser.new"].includes(data.origin)
    && Number.isInteger(data.pages) && data.pages > 0 && Number.isFinite(data.deposits)
    && Number.isFinite(data.at) && Number.isInteger(data.count);
  globalThis.DepTracker = {money,histories,metric,net,format,pageState,canTurn,accumulator,key,valid};
})();
