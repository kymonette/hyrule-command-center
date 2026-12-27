/* Hyrule Command Center — annual Chronicle and safe rollover */
(function(){
  'use strict';
  const currentYear=()=>new Date().getFullYear();
  const inYear=(v,y)=>String(v||'').slice(0,10).startsWith(String(y));
  const escY=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const daysFor=y=>Object.entries(db.daily||{}).filter(([k])=>inYear(k,y)).map(([date,data])=>({date,data:data||{}}));
  function summary(y){
    const days=daysFor(y),h=db.hyrule||{},habits=Array.isArray(db.habits)?db.habits:[],books=Array.isArray(db.books)?db.books:[],symptoms=Array.isArray(h.symptoms)?h.symptoms:[],work=Object.entries(db.workDays||{}).filter(([k])=>inYear(k,y));
    const tasks=days.reduce((n,x)=>n+(Array.isArray(x.data.todo)?x.data.todo.filter(t=>t&&t.done).length:0),0);
    const habitCompletions=habits.reduce((n,x)=>n+(Array.isArray(x.done)?x.done.filter(d=>inYear(d,y)).length:0),0);
    const finished=books.filter(b=>b.status==='Finished'&&inYear(b.finishedDate||b.date,y)).length;
    const symptomsThisYear=symptoms.filter(x=>inYear(x.date,y));
    const pto=(db.stevenPto||[]).filter(x=>inYear(x.date,y));
    const orbEvents=(h.orbEvents||[]).filter(x=>inYear(x.date||x.createdAt,y));
    const projects=(h.projects||[]).filter(x=>inYear(x.completedAt||x.doneAt,y));
    const income=(db.income||[]).filter(x=>inYear(x.date,y)).reduce((n,x)=>n+(+x.amount||0),0);
    const expenses=(db.expenses||[]).filter(x=>inYear(x.date,y)).reduce((n,x)=>n+(+x.amount||0),0);
    return {year:y,dailyRecords:days.length,questsCompleted:tasks,habitCompletions,booksFinished:finished,workDays:work.length,paidPto:pto.filter(x=>x.type==='Paid').reduce((n,x)=>n+(+x.hours||0),0),unpaidLeave:pto.filter(x=>x.type==='Unpaid').reduce((n,x)=>n+(+x.hours||0),0),symptomEntries:symptomsThisYear.length,heartPieces:orbEvents.reduce((n,x)=>n+(+x.amount||0),0),mainQuestsCompleted:projects.length,income,expenses,net:income-expenses,createdAt:new Date().toISOString()};
  }
  function archive(y){
    db.yearlyReports??={};
    if(!db.yearlyReports[y]){db.yearlyReports[y]=summary(y);db.yearlyReports[y].archived=true;db.yearlyReports[y].createdAt=new Date().toISOString();}
    db.yearlyMeta??={};db.yearlyMeta.activeYear=currentYear();db.yearlyMeta.lastRollover=currentYear()+'-01-01';
    save();return db.yearlyReports[y];
  }
  function rollover(){
    const now=currentYear(),meta=db.yearlyMeta||(db.yearlyMeta={});db.yearlyReports??={};
    if(!meta.activeYear){const previous=summary(now-1);const hasPrior=Object.entries(previous).some(([k,v])=>k!=='year'&&k!=='createdAt'&&typeof v==='number'&&v!==0);if(new Date().getMonth()===0&&hasPrior)archive(now-1);meta.activeYear=now;save();}
    if(now>+meta.activeYear){for(let y=+meta.activeYear;y<now;y++)archive(y);meta.activeYear=now;meta.lastRollover=now+'-01-01';save();}
  }
  let selected=currentYear();
  function report(y){
    rollover();
    const saved=db.yearlyReports?.[y],data=saved||summary(y),isCurrent=y===currentYear();
    const cards=[['HEART PIECES EARNED',data.heartPieces,'◇'],['MAIN QUESTS COMPLETED',data.mainQuestsCompleted,'🗺️'],['DAILY QUESTS COMPLETED',data.questsCompleted,'☑'],['HABIT CHECK-INS',data.habitCompletions,'✦'],['BOOKS FINISHED',data.booksFinished,'▤'],['DAYS TRACKED',data.dailyRecords,'▦'],['WORKDAYS LOGGED',data.workDays,'⚒'],['WELLNESS JOURNAL ENTRIES',data.symptomEntries,'✚']];
    return '<div class="eyebrow">HYRULE ARCHIVES · THE HERO’S ANNUAL CHRONICLE</div><section class="panel s12" style="border-color:#c8a85b;background:radial-gradient(ellipse at 10% 0%,#d7b85a22,transparent 55%),linear-gradient(145deg,#183a3a,#102631)"><div class="row between"><div><h2>HERO’S CHRONICLE</h2><p class="muted">'+y+' · '+(saved?'ARCHIVED RECORD':'LIVE PREVIEW')+'</p></div><div class="row"><button class="btn" onclick="window.hyruleYearMove(-1)">‹</button><b class="big">'+y+'</b><button class="btn" onclick="window.hyruleYearMove(1)">›</button></div></div><p>A record of the quests, habits, adventures, and progress you logged throughout the year.</p><div class="grid">'+cards.map(c=>'<section class="panel s3"><div class="muted">'+c[0]+'</div><div class="big">'+Number(c[1]||0).toLocaleString()+'</div><div class="muted">'+c[2]+'</div></section>').join('')+'</div><div class="grid" style="margin-top:12px"><section class="panel s6"><h3>WORK & TIME AWAY</h3><div class="stat"><span>Paid PTO used</span><b>'+(+data.paidPto||0).toFixed(2)+' hrs</b></div><div class="stat"><span>Unpaid leave</span><b>'+(+data.unpaidLeave||0).toFixed(2)+' hrs</b></div><p class="muted">Occurrence allowance remains a rolling 12-month calculation and is not reset by the calendar year.</p></section><section class="panel s6"><h3>LOOT & LEDGER</h3><div class="stat"><span>Income recorded</span><b>$'+(+data.income||0).toFixed(2)+'</b></div><div class="stat"><span>Expenses recorded</span><b>$'+(+data.expenses||0).toFixed(2)+'</b></div><div class="stat"><span>Net recorded</span><b>$'+(+data.net||0).toFixed(2)+'</b></div></section></div><p class="muted">This report is '+(saved?'a frozen historical snapshot.':'a live preview; it will be finalized on the first visit after January 1.')+'</p>'+(isCurrent&&!saved?'<button class="btn gold" onclick="window.hyruleArchiveYear('+y+')">Save year-end snapshot</button>':'')+'</section><section class="panel s12"><h3>CHRONICLE ARCHIVE</h3>'+(Object.keys(db.yearlyReports||{}).sort().reverse().map(k=>'<button class="btn" onclick="window.hyruleYearSelect('+Number(k)+')">'+k+' · Archived</button>').join(' ')||'<p class="muted">No annual snapshots yet. The previous year is archived automatically after January 1.</p>')+'</section><p class="muted">Historical daily, wellness, reading, work, and financial records are preserved. The rolling occurrence allowance is never reset here.</p>';
  }
  window.hyruleYearSelect=y=>{selected=+y;window.render()};
  window.hyruleYearMove=n=>{selected=Math.min(currentYear(),Math.max(2000,selected+n));window.render()};
  window.hyruleArchiveYear=y=>{archive(+y);selected=+y;window.render()};
  const oldRender=window.render;
  window.render=function(){if(page==='yearbook'){document.getElementById('view').innerHTML=report(selected);document.getElementById('view').className='';return;}oldRender();if(page==='home'){const view=document.getElementById('view');if(view&&!view.querySelector('[data-id="yearbook"]')){const grid=view.querySelector('.modulegrid');if(grid){const tile=document.createElement('button');tile.className='module hyrule-module';tile.dataset.id='yearbook';tile.innerHTML='<i>📜</i><b>HERO’S CHRONICLE</b><small>ANNUAL REVIEW</small>';tile.onclick=()=>window.go('yearbook');grid.appendChild(tile);}}}};
  const oldGo=window.go;
  window.go=function(target){if(target==='yearbook'){page='yearbook';selected=(new Date().getMonth()===0&&db.yearlyReports?.[currentYear()-1])?currentYear()-1:currentYear();document.getElementById('title').textContent='HERO’S CHRONICLE';window.render();return;}return oldGo(target);};
  rollover();
  if(page==='home')window.render();
})();