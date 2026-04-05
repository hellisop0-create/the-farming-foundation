
import {lpMinimizeCost} from './lp-solver.js';

let ING=[],POULTRY={},RUM={};

async function loadData(){
  ING = await (await fetch('./assets/data/ingredients.json')).json();
  POULTRY = await (await fetch('./assets/data/poultry_targets.json')).json();
  RUM = await (await fetch('./assets/data/ruminant_targets.json')).json();
  buildIngredientTable();
}
document.addEventListener('DOMContentLoaded',loadData);

const state={
  batchKg:1000,
  mode:'poultry', // poultry|ruminant
  poultryType:'layer',
  poultryPhase:'0-6',
  poultryProd:'production_low',
  rumType:'maintenance',
  ingredientInputs:{}
};

function buildIngredientTable(){
  const tbody=document.querySelector('#ingredient-body');
  if(!tbody)return;
  tbody.innerHTML='';
  ING.forEach(feed=>{
    const tr=document.createElement('tr');
    tr.dataset.id=feed.id;
    const cbTd=document.createElement('td');
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=false;
    cb.addEventListener('change',()=>{
      if(!cb.checked){qtyI.value='';priceI.value='';}
      recalc();
    });
    cbTd.appendChild(cb);tr.appendChild(cbTd);
    const nameTd=document.createElement('td');nameTd.textContent=feed.name;nameTd.classList.add('name');tr.appendChild(nameTd);
    const qtyTd=document.createElement('td');
    const qtyI=document.createElement('input');qtyI.type='number';qtyI.min='0';qtyI.step='any';qtyI.placeholder='0';
    qtyI.addEventListener('input',recalc);qtyTd.appendChild(qtyI);tr.appendChild(qtyTd);
    const priceTd=document.createElement('td');
    const priceI=document.createElement('input');priceI.type='number';priceI.min='0';priceI.step='any';priceI.placeholder='0';
    priceI.addEventListener('input',recalc);priceTd.appendChild(priceI);tr.appendChild(priceTd);
    // show composition summary
    const dmTd=document.createElement('td');dmTd.textContent=(feed.DM_asfed*100).toFixed(1);tr.appendChild(dmTd);
    const cpTd=document.createElement('td');cpTd.textContent=feed.CP.toFixed(1);tr.appendChild(cpTd);
    const meTd=document.createElement('td'); // convert TDN approx to ME if ME absent
    // We'll approximate ME Kcal/kg: TDN% * 44 (rough) OR map to species; use NEm / NEl? We'll store from dataset or compute
    const MEkcal = feed.ME_kcal || feed.TDN*44; // fallback
    meTd.textContent=MEkcal.toFixed(0);tr.appendChild(meTd);
    const caTd=document.createElement('td');caTd.textContent=feed.Ca.toFixed(2);tr.appendChild(caTd);
    const pTd=document.createElement('td');pTd.textContent=feed.P.toFixed(2);tr.appendChild(pTd);
    tbody.appendChild(tr);
  });
  setupBatchSelector();
  setupAnimalMode();
  recalc();
}

function setupBatchSelector(){
  const sel=document.querySelector('#batch-size');
  if(!sel)return;
  sel.addEventListener('change',()=>{
    state.batchKg=parseFloat(sel.value)||1000;
    recalc();
  });
}

function setupAnimalMode(){
  const mBtns=document.querySelectorAll('[data-mode]');
  mBtns.forEach(b=>b.addEventListener('click',()=>{
    state.mode=b.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    document.querySelector('#poultry-panel').classList.toggle('hidden',state.mode!=='poultry');
    document.querySelector('#ruminant-panel').classList.toggle('hidden',state.mode!=='ruminant');
    recalc();
  }));
  // Poultry selectors
  const pType=document.querySelector('#poultry-type');
  if(pType)pType.addEventListener('change',()=>{state.poultryType=pType.value;updatePoultryPhaseOpts();recalc();});
  const pAge=document.querySelector('#poultry-age');
  if(pAge)pAge.addEventListener('change',()=>{state.poultryPhase=pAge.value;recalc();});
  const pProd=document.querySelector('#poultry-prod');
  if(pProd)pProd.addEventListener('change',()=>{state.poultryProd=pProd.value;recalc();});
  updatePoultryPhaseOpts();
  // Ruminant selectors
  const rType=document.querySelector('#rum-type');
  if(rType)rType.addEventListener('change',()=>{state.rumType=rType.value;recalc();});
}

function updatePoultryPhaseOpts(){
  const pAge=document.querySelector('#poultry-age'); if(!pAge) return;
  pAge.innerHTML='';
  if(state.poultryType==='layer'){
    Object.keys(POULTRY.layer).forEach(k=>{
      const opt=document.createElement('option');opt.value=k;opt.textContent=k; pAge.appendChild(opt);
    });
  }else{
    Object.keys(POULTRY.broiler).forEach(k=>{
      const opt=document.createElement('option');opt.value=k;opt.textContent=k; pAge.appendChild(opt);
    });
  }
}

function currentTargets(){
  if(state.mode==='poultry'){
    if(state.poultryType==='layer'){
      const t=POULTRY.layer[state.poultryPhase]||{CP:16,ME:2800};
      return {CP:t.CP,ME:t.ME};
    }else{
      const t=POULTRY.broiler[state.poultryPhase]||{CP:22,ME:3000};
      return {CP:t.CP,ME:t.ME};
    }
  }else{
    const t=RUM[state.rumType]||{CP:12,NEL:1.45};
    // convert NEL -> MEkcal/kg approx (1 Mcal NEL ≈ 1.6 Mcal ME? We'll rough 1Mcal=1000kcal; Ruminant energy diff; fudge factor 1.6)
    return {CP:t.CP,ME:t.NEL*1600};
  }
}

function recalc(){
  const tbody=document.querySelector('#ingredient-body'); if(!tbody)return;
  const rows=tbody.querySelectorAll('tr');
  let totalKg=0,totalCost=0,totals={DM:0,CP:0,ME:0,Ca:0,P:0};
  rows.forEach(row=>{
    const id=row.dataset.id;
    const feed=ING.find(f=>f.id===id);
    const cb=row.querySelector('input[type=checkbox]');
    const qtyI=row.querySelector('input[type=number]');
    const priceI=row.querySelectorAll('input[type=number]')[1] || null; // careful order
    let qty=parseFloat(qtyI.value)||0;
    let price=parseFloat(priceI?.value)||0;
    if(!cb.checked) qty=0;
    totalKg+=qty;
    totalCost+=qty*price;
    const DMkg=qty*feed.DM_asfed;
    totals.DM+=DMkg;
    totals.CP+=DMkg*feed.CP/100;
    const MEkcal=(feed.ME_kcal||feed.TDN*44); // per kg DM
    totals.ME+=DMkg*MEkcal;
    totals.Ca+=DMkg*feed.Ca/100;
    totals.P+=DMkg*feed.P/100;
  });
  // Weighted comps DM basis
  const DMpct=(totals.DM/Math.max(totalKg,1))*100;
  const CPpct=(totals.CP/Math.max(totals.DM,1))*100;
  const MEkg = totals.ME/Math.max(totals.DM,1); // Kcal/kg DM
  const Capct=(totals.Ca/Math.max(totals.DM,1))*100;
  const Ppct=(totals.P/Math.max(totals.DM,1))*100;
  // update cards
  setCard('card-batch-wt',totalKg.toFixed(1));
  setCard('card-dm',DMpct.toFixed(1));
  setCard('card-cp',CPpct.toFixed(1));
  setCard('card-me',MEkg.toFixed(0));
  setCard('card-ca',Capct.toFixed(2));
  setCard('card-p',Ppct.toFixed(2));
  setCard('card-cost',totalCost.toFixed(2));
  // Show targets
  const targ=currentTargets();
  document.querySelector('#target-cp').textContent=targ.CP.toFixed(1);
  document.querySelector('#target-me').textContent=targ.ME.toFixed(0);
}

function setCard(id,val){
  const el=document.getElementById(id); if(el) el.textContent=val;
}

// Auto formulation based on selected feeds distributing to meet CP and ME targets at min cost
window.autoFormulate=()=>{
  const targ=currentTargets();
  const total=parseFloat(document.querySelector('#batch-size').value)||state.batchKg;
  const tbody=document.querySelector('#ingredient-body');
  const rows=tbody.querySelectorAll('tr');
  const vars=[];
  rows.forEach(row=>{
    const cb=row.querySelector('input[type=checkbox]');
    if(!cb.checked) return;
    const id=row.dataset.id;
    const feed=ING.find(f=>f.id===id);
    const priceI=row.querySelectorAll('input[type=number]')[1] || null;
    const cost=parseFloat(priceI?.value)||0;
    // approximate ME_kcal from TDN if missing
    const MEkcal=(feed.ME_kcal||feed.TDN*44);
    vars.push({id,cost,lb:0,ub:total,CP:feed.CP,ME:MEkcal,Ca:feed.Ca,P:feed.P});
  });
  if(vars.length===0){alert('Select at least one ingredient and enter prices.');return;}
  const cons={CP:{min:targ.CP},ME:{min:targ.ME}};
  const sol=lpMinimizeCost(vars,cons,total);
  // apply solution
  const qtyMap={}; vars.forEach((v,i)=>qtyMap[v.id]=sol.solution[i]);
  rows.forEach(row=>{
    const id=row.dataset.id;
    const qtyI=row.querySelector('input[type=number]');
    if(qtyMap[id]!=null){qtyI.value=qtyMap[id].toFixed(1);}
  });
  recalc();
};

// Cost constrained formulation: user enters max cost/kg; we'll scale via auto then check cost else reduce expensive ingredients
window.costFormulate=()=>{
  const maxCost=parseFloat(prompt('Enter maximum cost per kg finished feed (same currency as prices):','0'));
  if(!(maxCost>0))return;
  autoFormulate();
  // adjust iteratively
  const tbody=document.querySelector('#ingredient-body');
  const rows=tbody.querySelectorAll('tr');
  let totalKg=0,totalCost=0;
  rows.forEach(r=>{
    const cb=r.querySelector('input[type=checkbox]');
    if(!cb.checked)return;
    const qtyI=r.querySelectorAll('input[type=number]')[0];
    const priceI=r.querySelectorAll('input[type=number]')[1];
    const qty=parseFloat(qtyI.value)||0;
    const price=parseFloat(priceI.value)||0;
    totalKg+=qty;totalCost+=qty*price;
  });
  let costPerKg=totalCost/Math.max(totalKg,1);
  if(costPerKg<=maxCost){recalc();return;}
  // reduce most expensive ingredient gradually
  for(let iter=0;iter<100 && costPerKg>maxCost;iter++){
    // find expensive ingredient
    let maxI=null,maxPrice=0;
    rows.forEach(r=>{
      const cb=r.querySelector('input[type=checkbox]');if(!cb.checked)return;
      const price=parseFloat(r.querySelectorAll('input[type=number]')[1].value)||0;
      if(price>maxPrice){maxPrice=price;maxI=r;}
    });
    if(!maxI)break;
    const qtyI=maxI.querySelectorAll('input[type=number]')[0];
    let qty=parseFloat(qtyI.value)||0;
    if(qty<=0)break;
    qty = qty*0.9; qtyI.value=qty.toFixed(1);
    recalc();
    // recompute cost
    totalKg=0;totalCost=0;
    rows.forEach(r=>{
      const cb=r.querySelector('input[type=checkbox]');if(!cb.checked)return;
      const qty=parseFloat(r.querySelectorAll('input[type=number]')[0].value)||0;
      const price=parseFloat(r.querySelectorAll('input[type=number]')[1].value)||0;
      totalKg+=qty;totalCost+=qty*price;
    });
    costPerKg=totalCost/Math.max(totalKg,1);
  }
  recalc();
};

// Clear all entries
window.clearFormulation=()=>{
  const tbody=document.querySelector('#ingredient-body');
  tbody.querySelectorAll('tr').forEach(row=>{
    row.querySelector('input[type=checkbox]').checked=false;
    row.querySelectorAll('input[type=number]').forEach(i=>i.value='');
  });
  recalc();
};
