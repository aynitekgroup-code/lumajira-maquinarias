(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PulseModel=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const names=['Motor trifásico','Compresor industrial','Máquina inyectora','Bomba hidráulica','Faja transportadora'];
  const colors={produciendo:'#9be96e',espera:'#e8c55f',detenida:'#e5786f',anomalia:'#e5a160',desconectada:'#627169',desconocida:'#414d46'};
  const labels={produciendo:'Produciendo',espera:'En espera',detenida:'Detenida',anomalia:'Anomalía eléctrica',desconectada:'Desconectada',desconocida:'Sin clasificar'};
  const reasons=['Falta de materia prima','Falla mecánica','Falla eléctrica','Cambio de molde','Mantenimiento programado','Espera del operador','Limpieza','Otros'];
  function rand(seed){let x=seed>>>0;return()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296;};}
  function createDemo(now=Date.now()){
    const machines=names.map((name,i)=>({id:`demo-${i}`,name})); const events=[];const random=rand(456812);
    const start=new Date(now);start.setHours(0,0,0,0);start.setDate(start.getDate()-29);
    machines.forEach((m,mi)=>{for(let d=0;d<30;d++){const day=new Date(start);day.setDate(day.getDate()+d);let t=day.getTime(); const end=new Date(day);end.setDate(end.getDate()+1);const endMs=end.getTime();let n=0;
      while(t<endMs){const hour=new Date(t).getHours();let state=hour<6||hour>=22?'desconocida':random()<.08?'detenida':random()<.15?'espera':random()<.025?'anomalia':'produciendo';const mins=state==='produciendo'?35+Math.floor(random()*45):state==='desconocida'?60:8+Math.floor(random()*18);const boundary=new Date(t);boundary.setHours(hour<6?6:hour<22?22:24,0,0,0);const to=Math.min(t+mins*60000,endMs,boundary.getTime());if(to<=t)break;const reason=state==='detenida'?reasons[Math.floor(random()*reasons.length)]:'';events.push({id:`${m.id}-${d}-${n++}`,machineId:m.id,start:t,end:to,state,amps:state==='produciendo'?7+mi*1.4+random()*2:state==='espera'?2+random():state==='anomalia'?13+random()*3:0,reason,reviewed:state==='detenida',planned:reason==='Mantenimiento programado'||reason==='Cambio de molde'||reason==='Limpieza'});t=to;}
    }});return {machines,events};
  }
  function period(now,range,start,end){const d=new Date(now);d.setHours(0,0,0,0);let from=d.getTime(),to=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime();if(range==='week')from-=6*86400000;if(range==='month')from-=29*86400000;if(range==='custom'&&start&&end){from=new Date(start+'T00:00:00').getTime();const e=new Date(end+'T00:00:00');e.setDate(e.getDate()+1);to=e.getTime();}return {from,to};}
  function stats(events,from,to,margin=0,recoverable=0.5){let work=0,wait=0,down=0,unknown=0,loss=0,stops=0;events.forEach(e=>{const h=Math.max(0,Math.min(e.end,to)-Math.max(e.start,from))/3600000;if(!h)return;if(e.state==='produciendo')work+=h;else if(e.state==='espera')wait+=h;else if(e.state==='detenida'){down+=h;stops++;if(e.reviewed&&!e.planned)loss+=h*margin;}else unknown+=h;});const scheduled=work+wait+down;return{work,wait,down,unknown,stops,scheduled,utilization:scheduled?work/scheduled*100:null,loss,recovery:loss*recoverable};}
  function validSample(d){return d&&Number.isFinite(d.rms_a_unverified)&&d.rms_a_unverified>=0&&d.adc_rail_warning===false&&Number.isSafeInteger(d.missed_samples)&&d.missed_samples===0&&d.calibrated===true;}
  function suggestThresholds(groups) {
    const summary = {};
    for (const name of ['off','idle','run']) {
      const samples = groups[name];
      if (!Array.isArray(samples) || samples.length < 20 || samples.some(x => !Number.isFinite(x) || x < 0))
        return {available:false, reason:'Se requieren al menos 20 muestras válidas por estado.'};
      const sorted = [...samples].sort((a,b)=>a-b);
      summary[name] = {low:sorted[Math.floor((sorted.length-1)*0.1)], high:sorted[Math.ceil((sorted.length-1)*0.9)]};
    }
    if (summary.off.high >= summary.idle.low || summary.idle.high >= summary.run.low)
      return {available:false, reason:'Las distribuciones se solapan; no se puede distinguir con seguridad.',summary};
    return {available:true,offIdle:(summary.off.high+summary.idle.low)/2,idleRun:(summary.idle.high+summary.run.low)/2,summary};
  }
  function pareto(events, from, to, margin) {
    const groups = new Map();
    events.forEach(e=>{
      if(e.state!=='detenida'||!e.reviewed||e.planned)return;
      const ms=Math.max(0,Math.min(e.end,to)-Math.max(e.start,from));
      if(!ms)return;
      const reason=e.reason||'Sin motivo';
      groups.set(reason,(groups.get(reason)||0)+ms/3600000*margin);
    });
    return [...groups].map(([reason,loss])=>({reason,loss})).sort((a,b)=>b.loss-a.loss);
  }
  return {names,colors,labels,reasons,createDemo,period,stats,validSample,suggestThresholds,pareto};
});
