
/*
 Simple Linear Programming Solver (minimize cost given constraints)
 Not a full GLPK; handles form: minimize sum(c[i]*x[i]) subject to
  sum(a_ij*x[i]) >= b_j  (converted) and sum(x[i]) == total
  x[i] >= 0 and optional upper bounds.
 Uses naive iterative improvement; good enough for modest ingredient counts.
*/
export function lpMinimizeCost(vars, constraints, total) {
  // vars: [{id,cost,lb,ub,CP,ME,...}]
  // constraints: {CP:{min:?,max:?}, ME:{min:?,max:?}}
  // total: total kg
  const n = vars.length;
  // start equal distribution
  let x = Array(n).fill(total/n);
  const maxIter = 5000;
  const lr = 0.1;
  function evalPenalty(x) {
    let sCP=0,sME=0,sCa=0,sP=0;
    let cost=0,wt=0;
    for (let i=0;i<n;i++){
      const v=vars[i];const xi=x[i];
      wt+=xi; cost+=v.cost*xi;
      sCP+=v.CP*xi/100;
      sME+=v.ME*xi/1000; // Kcal -> scaled; we just accumulate raw
      sCa+=v.Ca*xi/100;
      sP+=v.P*xi/100;
    }
    let pen=0;
    const c=constraints;
    // equality on total
    pen += Math.abs(wt-total)*1000;
    if(c.CP && c.CP.min!=null && (sCP/wt*100)<c.CP.min) pen += (c.CP.min - (sCP/wt*100))*1000;
    if(c.ME && c.ME.min!=null){
      // ME target in Kcal/kg
      const me = (sME/wt*1000); // Kcal/kg
      if(me < c.ME.min) pen += (c.ME.min-me)*2; // scale
    }
    return {pen,cost};
  }
  // simple random swap descent
  let best = x.slice(); let bestEval = evalPenalty(x); let bestScore = bestEval.pen + bestEval.cost/100;
  for(let it=0;it<maxIter;it++){
    const i = Math.floor(Math.random()*n);
    const j = Math.floor(Math.random()*n);
    if(i===j) continue;
    const delta = (Math.random()-0.5)*(total/n);
    const xi = Math.max(vars[i].lb||0, Math.min((vars[i].ub||total), x[i]+delta));
    const xj = Math.max(vars[j].lb||0, Math.min((vars[j].ub||total), x[j]-delta));
    const newx = x.slice(); newx[i]=xi; newx[j]=xj;
    const ev = evalPenalty(newx);
    const score = ev.pen + ev.cost/100;
    if(score < bestScore){
      x = newx; best = newx.slice(); bestEval=ev; bestScore=score;
    }
  }
  return {solution:best, eval:bestEval};
}
