/* patch: переименование районов в Итоги месяца */
(function(){
  function renameRaion(oldName, newName){
    oldName = String(oldName||"").trim();
    newName = String(newName||"").trim();
    if(!oldName || !newName || oldName === newName) return false;
    const list = ensureRaions(S);
    if(list.includes(newName)){
      toast("Такой район уже есть", "err");
      return false;
    }
    const idx = list.indexOf(oldName);
    if(idx >= 0) list[idx] = newName;
    else list.push(newName);

    const tr = ensureTripRates(S);
    if(tr[oldName] != null){ tr[newName] = tr[oldName]; delete tr[oldName]; }
    const lr = ensureLunchRates(S);
    if if(lr[oldName] != null){ lr[newName] = lr[oldName]; delete lr[oldName]; }

    // обновить все дни водителей
    const days = S.days || {};
    Object.keys(days).forEach(date=>{
      const day = days[date] || {};
      Object.keys(day).forEach(login=>{
        const r = day[login];
        if(r && r.raion === oldName) r.raion = newName;
      });
    });
    save(S);
    return true;
  }

  if(typeof renderMonthTotals === "function"){
    const _rmt = renderMonthTotals;
    renderMonthTotals = function(){
      _rmt.apply(this, arguments);
      const listBox = document.getElementById("c-trate-list");
      if(!listBox) return;
      listBox.querySelectorAll("[data-rdel]").forEach(delBtn=>{
        const rn = delBtn.dataset.rdel;
        const row = delBtn.parentElement;
        if(!row || row.querySelector("[data-rren]")) return;
        const ren = document.createElement("button");
        ren.type = "button";
        ren.className = "ghost";
        ren.dataset.rren = rn;
        ren.textContent = "имя";
        ren.style.cssText = "flex:0;padding:6px 10px";
        row.insertBefore(ren, delBtn);
        ren.onclick = async ()=>{
          const nn = await askText("Новое название района", rn);
          if(nn == null) return;
          const name = String(nn).trim();
          if(!name){ toast("Пустое имя", "err"); return; }
          if(renameRaion(rn, name)){
            toast("Район переименован", "ok");
            renderMonthTotals();
          }
        };
      });
    };
  }

  // также в скрытом списке сотрудников, если когда-то покажется
  if(typeof renderRaionAdmin === "function"){
    const _ra = renderRaionAdmin;
    renderRaionAdmin = function(){
      _ra.apply(this, arguments);
      const box = document.getElementById("c-raion-list");
      if(!box) return;
      box.querySelectorAll("[data-delr]").forEach(delBtn=>{
        const rn = delBtn.dataset.delr;
        const row = delBtn.parentElement;
        if(!row || row.querySelector("[data-rren]")) return;
        const ren = document.createElement("button");
        ren.type = "button";
        ren.className = "ghost";
        ren.dataset.rren = rn;
        ren.textContent = "имя";
        ren.style.marginLeft = "4px";
        row.insertBefore(ren, delBtn);
        ren.onclick = async ()=>{
          const nn = await askText("Новое название района", rn);
          if(nn == null) return;
          const name = String(nn).trim();
          if(!name){ toast("Пустое имя", "err"); return; }
          if(renameRaion(rn, name)){
            toast("Район переименован", "ok");
            renderRaionAdmin();
          }
        };
      });
    };
  }
})();
