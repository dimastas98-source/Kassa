/* patch: несколько «Прочее» с комментариями; в итоге и описи — одна сумма r.other */
(function(){
  function ensureOthers(r){
    if(!r.others || !Array.isArray(r.others)) r.others = [];
    return r.others;
  }
  function othersSum(r){
    return ensureOthers(r).reduce((s,x)=>s+n(x.sum),0);
  }
  function syncOther(r){
    const list = ensureOthers(r);
    if(list.length){
      r.other = othersSum(r);
    }
    // если списка нет — оставляем r.other как есть (старые данные)
    return r.other;
  }
  window.othersSum = othersSum;
  window.syncOther = syncOther;

  // переопределяем expSum чтобы всегда учитывать актуальный other
  if(typeof expSum === "function"){
    const _exp = expSum;
    expSum = function(r){
      if(r && r.others && r.others.length){
        const o = othersSum(r);
        return n(r.park)+n(r.lunch)+n(r.fuel)+o+n(r.adv);
      }
      return _exp(r);
    };
  }

  function renderOthersBox(anchorId, getRec, afterSave){
    const anchor = document.getElementById(anchorId);
    if(!anchor) return;
    const r = getRec();
    if(!r) return;

    // миграция: если есть other без списка — одна запись
    if((!r.others || !r.others.length) && n(r.other)){
      r.others = [{ sum: n(r.other), note: "" }];
    }

    const list = ensureOthers(r);
    const boxId = anchorId + "-others-box";
    let box = document.getElementById(boxId);
    if(!box){
      box = document.createElement("div");
      box.id = boxId;
      box.style.marginTop = "6px";
      if(anchor.parentNode){
        if(anchor.nextSibling) anchor.parentNode.insertBefore(box, anchor.nextSibling);
        else anchor.parentNode.appendChild(box);
      }
    }

    // поле «Прочее» — только итог (только чтение если есть список)
    if(list.length){
      anchor.value = othersSum(r) || "";
      anchor.readOnly = true;
      anchor.style.opacity = "0.85";
    } else {
      anchor.readOnly = false;
      anchor.style.opacity = "";
    }

    const rows = list.map((x,i)=>`
      <div class="row" style="justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--line);gap:6px">
        <span style="flex:1">${x.note?x.note:"—"}</span>
        <b>${fmt(x.sum)}</b>
        <button type="button" class="ghost" data-othdel="${i}" style="flex:0;padding:4px 8px">×</button>
      </div>`).join("");

    box.innerHTML = `
      <div style="margin-top:2px">
        ${rows}
        <div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">
          <input id="${boxId}-sum" inputmode="numeric" placeholder="сумма" style="flex:1;min-width:90px">
          <input id="${boxId}-note" placeholder="коммент" style="flex:2;min-width:120px">
          <button type="button" class="ghost" id="${boxId}-add" style="flex:0">+</button>
        </div>
      </div>`;

    box.querySelectorAll("[data-othdel]").forEach(btn=>{
      btn.onclick = ()=>{
        const idx = Number(btn.dataset.othdel);
        const rr = getRec();
        ensureOthers(rr).splice(idx,1);
        syncOther(rr);
        if(!ensureOthers(rr).length) rr.other = 0;
        rr.updatedAt = Date.now();
        save(S);
        if(typeof afterSave === "function") afterSave();
      };
    });

    const add = document.getElementById(boxId+"-add");
    if(add) add.onclick = ()=>{
      const sumEl = document.getElementById(boxId+"-sum");
      const noteEl = document.getElementById(boxId+"-note");
      const sum = n(sumEl && sumEl.value);
      if(!sum){ toast("Укажите сумму", "err"); return; }
      const rr = getRec();
      ensureOthers(rr).push({
        sum,
        note: (noteEl && noteEl.value || "").trim()
      });
      syncOther(rr);
      rr.updatedAt = Date.now();
      save(S);
      toast("Добавлено", "ok");
      if(typeof afterSave === "function") afterSave();
    };
  }

  // кассир: день
  if(typeof renderDay === "function"){
    const _rd = renderDay;
    renderDay = function(){
      _rd.apply(this, arguments);
      try{
        const r = typeof recCash === "function" ? recCash() : null;
        if(r) syncOther(r);
      }catch(e){}
      renderOthersBox("c-other", function(){ return recCash(); }, function(){ renderDay(); });
    };
  }

  // водитель: форма
  if(typeof renderDriver === "function"){
    const _drv = renderDriver;
    renderDriver = function(){
      _drv.apply(this, arguments);
      try{
        const r = typeof rec === "function" ? rec() : null;
        if(r) syncOther(r);
      }catch(e){}
      renderOthersBox("d-other", function(){ return rec(); }, function(){
        if(typeof paintTotals === "function") paintTotals();
        renderDriver();
      });
    };
  }

  // при сохранении кассиром — синхронизировать other из списка
  if(typeof grabCashDay === "function"){
    const _g = grabCashDay;
    grabCashDay = function(){
      _g.apply(this, arguments);
      try{
        const r = recCash();
        if(r && r.others && r.others.length){
          r.other = othersSum(r);
        }
      }catch(e){}
    };
  }
  if(typeof persistDriver === "function"){
    const _p = persistDriver;
    persistDriver = function(){
      _p.apply(this, arguments);
      try{
        const r = rec();
        if(r && r.others && r.others.length){
          r.other = othersSum(r);
          // не затирать список значением из инпута
          save(S);
        }
      }catch(e){}
    };
  }
})();
