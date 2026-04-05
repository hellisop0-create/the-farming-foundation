
let DATA={};
document.addEventListener('DOMContentLoaded',async()=>{
  DATA = await (await fetch('./assets/data/diseases.json')).json();
  buildSpecies();
});

function buildSpecies(){
  const cont=document.querySelector('#disease-species'); if(!cont)return;
  cont.innerHTML='';
  Object.keys(DATA).forEach(sp=>{
    const card=document.createElement('div');card.className='disease-species-card';card.textContent=sp.charAt(0).toUpperCase()+sp.slice(1);
    card.addEventListener('click',()=>selectSpecies(sp));
    cont.appendChild(card);
  });
}

function selectSpecies(sp){
  const symptomsC=document.querySelector('#disease-symptoms');if(!symptomsC)return;
  symptomsC.innerHTML='';
  const allSyms=[...new Set(DATA[sp].flatMap(d=>d.symptoms))].sort();
  allSyms.forEach(sy=>{
    const lab=document.createElement('label');
    const cb=document.createElement('input');cb.type='checkbox';cb.value=sy;
    lab.appendChild(cb);lab.appendChild(document.createTextNode(' '+sy));
    symptomsC.appendChild(lab);
  });
  document.getElementById('disease-run').onclick=()=>runDiagnosis(sp);
}

function runDiagnosis(sp){
  const syms=Array.from(document.querySelectorAll('#disease-symptoms input:checked')).map(i=>i.value);
  const list=DATA[sp];
  const scored=list.map(d=>{
    const match=d.symptoms.filter(s=>syms.includes(s)).length;
    const score=match/d.symptoms.length;
    return {...d,score};
  }).sort((a,b)=>b.score-a.score);
  const resC=document.querySelector('#disease-results');resC.innerHTML='';
  scored.slice(0,5).forEach(d=>{
    const card=document.createElement('div');card.className='disease-result-card';
    card.innerHTML=`<h4>${d.name} (match ${(d.score*100).toFixed(0)}%)</h4>
    <p><strong>Symptoms:</strong> ${d.symptoms.join(', ')}</p>
    <p><strong>Prevention:</strong> ${d.prevention}</p>
    <p><strong>Vaccination:</strong> ${d.vaccination}</p>
    <p><strong>Treatment:</strong> ${d.treatment}</p>`;
    resC.appendChild(card);
  });
}
