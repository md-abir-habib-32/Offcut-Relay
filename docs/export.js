function serializeRelay(format,mode,state,matches){
 const scenario=mode==='scenario', json=format==='JSON'
 const enabled=state.lots.map((l,i)=>l.enabled!==false&&l.editedKg!==0?i:-1).filter(i=>i>=0)
 const fields=scenario?['kind','id','name','fabric','color','kg','ready','deadline','km']:['order','workshop','lot','source','fabric','color','kg','simulatedPickupLikelihood']
 const rows=scenario?[
 ...enabled.map(i=>{const l=state.lots[i];return ['lot',l.id,l.source,l.fabric,l.color,l.kg,l.ready,'','']}),
 ...state.orders.map(o=>['order',o.id,o.shop,o.fabric,o.color,o.kg,'',o.deadline,enabled.map(i=>o.km[i]).join('|')])
 ]:matches.map(({order:o,lot:l,score})=>[o.id,o.shop,l.id,l.source,o.fabric,o.color,o.kg,score.toFixed(3)])
 if(json)return JSON.stringify(scenario?state:{plan:rows.map(r=>Object.fromEntries(fields.map((f,i)=>[f,r[i]])))},null,2)
 if(format==='CSV'){
 const header=scenario?fields:['Order','Workshop','Lot','Source','Fabric','Color','Kg','Simulated pickup likelihood']
 return [header,...rows].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 }
 const escapeXml=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const tag=scenario?'scenario':'plan'
 return '<?xml version="1.0" encoding="UTF-8"?>\n<'+tag+'>\n'+rows.map(r=>'<row>'+fields.map((f,i)=>'<'+f+'>'+escapeXml(r[i])+'</'+f+'>').join('')+'</row>').join('\n')+'\n</'+tag+'>'
}
if(typeof module!=='undefined')module.exports=serializeRelay
