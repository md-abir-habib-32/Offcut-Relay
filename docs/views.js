const paths={
Dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
Marketplace:'M3 10l2-6h14l2 6a3 3 0 0 1-6 1 3 3 0 0 1-6 0 3 3 0 0 1-6-1M5 13v8h14v-8M10 21v-5h4v5',
Orders:'M5 4h14v17H5zM9 3h6v3H9zM9 11h6M9 15h4',
Matches:'M10 3l2.5 7L20 12l-7.5 2L10 21l-2-7-6-2 6-2zM19 2v6m-3-3h6',
Map:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
Impact:'M3 21L15 9M6 18C0 6 15 6 21 3c0 13-4 19-15 15',
Profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0',
Inventory:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10',
Tools:'M10 3h4m-3 0v7L4 20h16l-7-10V3M8 15h8',
Clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
Check:'M3 12l6 6L21 5',Layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[k]||paths.Orders)+'"/></svg>'
const names={Matches:'AI matches',Map:'Pickup map',Impact:'Impact',Tools:'Advanced tools',Data:'Advanced data management',Needs:'My requirements',Inventory:'My inventory',Demand:'Workshop demand',Orders:'Handoffs'}
const statusName={Requested:'Pending',Accepted:'Accepted',Confirmed:'Pickup scheduled',Dispatched:'Pickup scheduled',Delivered:'Completed',Cancelled:'Cancelled'}
const badge=s=>'<span class="tag '+s+'">'+statusName[s]+'</span>'
const kg=rows=>rows.reduce((v,o)=>v+o.kg,0),num=n=>n.toLocaleString('en-US')
const stock=()=>data.posts.filter(p=>p.role==='Factory'&&!p.closed&&p.kg&&(!p.until||p.until>=data.day)&&!user(p.owner).blocked)
let period=28,routeA='',routeB='',zoom=1
function shell(tabs){
 const nav=k=>'<button data-a="tab" data-id="'+k+'" class="'+(tab===k?'on':'')+'">'+icon(k)+(names[k]||k)+'</button>'
 $('side').innerHTML='<b><svg width="33" height="33" viewBox="0 0 32 32"><path fill="#baf4cf" d="M0 9L16 1l16 8-16 8zM0 15l4-2 12 6 12-6 4 2-16 9zM0 22l4-2 12 6 12-6 4 2-16 9z"/></svg>Offcut Relay</b><small>WORKSPACE</small>'+tabs.filter(k=>!['Admin','Members','All orders','Tools','Data','Profile'].includes(k)).map(nav).join('')+(data.admin?'<small>ADMINISTRATION</small>'+['Admin','Members','All orders'].map(nav).join(''):'')+'<small>RESOURCES</small>'+nav('Tools')+nav('Data')+'<a href="./documentation.html">'+icon('Orders')+'Documentation</a>'+nav('Profile')+'<div class="foot">'+btn('Refresh data','refresh')+'</div>'
 $('context').innerHTML='Offcut Relay &nbsp; / &nbsp; '+(names[tab]||tab)
 if(preview)$('auth').innerHTML='<span class="chip">Demo data</span><select aria-label="Demo business" id="actor">'+data.users.map(u=>'<option value="'+u.id+'" '+(u.id===actor?'selected':'')+'>'+u.role+' · '+esc(u.name)+'</option>').join('')+'</select><a class="btn" target="_top" href="https://offcut-relay-bd.balmysun2048.chatgpt.site/signin-with-chatgpt?return_to=%2F">Live sign-in</a>'
 else $('auth').insertAdjacentHTML('afterbegin','<span>'+esc(me?.name||'Account')+' · '+(data.admin?'Admin':me?.role||'New member')+'</span>')
 return (preview&&location.search.includes('demo=1')?'<a href="./">Exit demo</a>':'')+'<div class="row title"><div><h1>'+(tab==='Dashboard'?'Dashboard':names[tab]||tab)+'</h1><p>'+(preview?'Demo workspace · Changes reset on reload.':esc(me?.name||'Complete your profile')+' · Live marketplace')+'</p></div>'+(tab==='Dashboard'&&me?btn(me.role==='Factory'?'+ List fabric':'+ New requirement','tab',me.role==='Factory'?'Inventory':'Needs'):'')+'</div>'
}
function statsView(list,impact){
const done=list.filter(o=>o.status==='Delivered'),total=kg(done),s=data.stats
const items=impact?[['Reused fabric',total,'Impact'],['Completed handoffs',done.length,'Check',1],['Estimated waste avoided',total,'Layers']]:[['Available fabric',s.available,'Inventory'],['Registered workshops',s.workshops,'Marketplace',1],['Successful matches',done.length,'Check',1],['Pending orders',list.filter(o=>o.status==='Requested').length,'Clock',1],['Unmatched fabric',s.unpaired,'Layers'],['Reused fabric',total,'Impact']]
let h='<section class="stats">'+items.map(([label,v,k,count],i)=>'<div class="metric"><i style="background:'+['#dbf5eb','#e4efff','#e7f6d8','#fff0d6','#eee9ff','#d8f4ed'][i]+';color:'+['#057956','#336ebc','#487b20','#bb700b','#7355bd','#007862'][i]+'">'+icon(k)+'</i><div><span>'+label+'</span><strong>'+num(v)+(count?'':' <sub>kg</sub>')+'</strong></div></div>').join('')+'</section>'
const groups=['cotton','denim','jersey'],colors=['#0a856e','#85c9b0','#eeb45e'],source=impact?done.map(o=>({...post(o.lot),kg:o.kg})):stock(),sum=kg(source),parts=groups.map(g=>kg(source.filter(p=>p.fabric===g))),angle=i=>100*parts.slice(0,i).reduce((a,b)=>a+b,0)/(sum||1)+'%'
h+='<div class="charts"><section class="panel"><div class="row"><h2>Fabric reused</h2><select id="period" aria-label="Chart period">'+[7,28,84].map(n=>'<option '+(period===n?'selected':'')+' value="'+n+'">Last '+n+' days</option>').join('')+'</select></div><p>Completed handoffs · kg</p><div class="scroll">'+chart(done)+'</div></section><section class="panel"><h2>Fabric mix</h2><p>'+(impact?'Completed handoffs':'Available inventory')+'</p><div class="mix"><div class="ring" style="background:'+(sum?'conic-gradient('+colors.map((c,i)=>c+' '+angle(i)+' '+angle(i+1)).join(',')+')':'#eef2f2')+'"><div><strong>'+num(sum)+'</strong>kg</div></div><div class="legend">'+groups.map((g,i)=>'<div><i class="dot" style="background:'+colors[i]+'"></i>'+g[0].toUpperCase()+g.slice(1)+' &nbsp; <b>'+parts[i]+' kg</b></div>').join('')+'</div></div></section></div>'
if(impact)return h.replace('Estimated waste avoided','Maximum waste avoided')+'<section class="panel"><h2>Estimated environmental impact</h2><p>We count completed kilograms as reused. Waste avoided is an upper bound assuming all of that fabric would otherwise have been discarded. Adjust the assumption below to explore a more conservative estimate.</p><label>Share otherwise discarded (%)<input id="share" type="range" min="0" max="100" value="100"></label><strong id="avoid" data-total="'+total+'">'+total+' kg × 100% = '+total+' kg</strong><p>Potential material diverted from disposal. No carbon or water savings are claimed. '+(data.admin?'All businesses.':'Your business only.')+'</p></section>'
return h+'<section class="panel"><div class="row"><h2>Recent handoffs</h2>'+btn('View all','tab',data.admin?'All orders':'Orders')+'</div><div class="scroll"><table><thead><tr><th>Fabric</th><th>Factory</th><th>Workshop</th><th>Quantity</th><th>Status</th></tr></thead><tbody>'+list.slice(0,5).map(o=>'<tr><td>'+post(o.lot).color+' '+post(o.lot).fabric+'</td><td>'+esc(user(o.seller).name)+'</td><td>'+esc(user(o.buyer).name)+'</td><td>'+o.kg+' kg</td><td>'+badge(o.status)+'</td></tr>').join('')+'</tbody></table></div>'+(list.length?'':'<p>No handoffs yet.</p>')+'</section><details><summary>How these figures are counted</summary>Available stock, active workshop registrations and stock without any eligible requirement cover the whole marketplace. Other figures cover '+(data.admin?'all orders':'your business')+'. Successful matches are completed handoffs. Older records without a completion date use their order date.</details>'
}
function chart(rows){
 const days=period/7,series=Array.from({length:7},(_,i)=>{const end=offset((i-6)*days),start=offset((i-7)*days);return [end,kg(rows.filter(o=>(o.completed||o.created)>start&&(o.completed||o.created)<=end))]})
 const top=Math.max(4,Math.ceil(Math.max(...series.map(s=>s[1]))/40)*40)
 const line=series.map(([,v],i)=>[43+i*73,172-150*v/top])
 return '<svg class="chart" viewBox="0 0 514 204" role="img" aria-label="Fabric reused per '+days+' days"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#26b28e" stop-opacity=".32"/><stop offset="1" stop-color="#26b28e" stop-opacity=".02"/></linearGradient></defs>'+[0,1,2,3,4].map(i=>'<path stroke="#dae6e3" stroke-dasharray="4 4" d="M43 '+(172-i*37.5)+'h438"/><text x="1" y="'+(176-i*37.5)+'" fill="#627675" font-size="13">'+i*top/4+'</text>').join('')+'<path d="M43 172 L'+line.join(' ')+' L481 172Z" fill="url(#fade)"/><polyline points="'+line.join(' ')+'" stroke="#06836a" fill="none" stroke-width="3"/>'+line.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" stroke="#07846b" stroke-width="2" fill="white"><title>'+series[i][1]+' kg</title></circle><text text-anchor="middle" x="'+x+'" y="197" font-size="13" fill="#536966">'+new Date(series[i][0]).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})+'</text>').join('')+'</svg>'
}
function visual(p){
 return p.photo?'<img alt="Fabric photo" src="'+(preview?images[p.id]:'/photo/'+p.id)+'">':'<div class="swatch" style="background-color:'+({navy:'#23385b',indigo:'#4a568d',gray:'#989fa4',white:'#efeee9'})[p.color]+'"><span>Color sample</span></div>'
}
function explanation(n,l){
 const x=data.insights[n.id+'_'+l.id]
 if(!x)return ''
 const pct=v=>Math.round(100*v)+'%'
 return '<p><b>'+pct(x.score)+' fit · '+(x.prob==null?'Pickup unknown':pct(x.prob)+' pickup estimate')+'</b></p><p>'+n.kg+' kg covered · matching color and fabric · ৳'+(n.price-l.price)+' under budget per kg. '+(x.km==null?'Add both locations to estimate distance.':x.km.toFixed(1)+' km direct distance.')+' Pickup by '+x.end+'.</p>'+btn('Request · ৳'+n.kg*l.price,'request',l.id,n.id)
}
const modelNote='<details><summary>How scores work · simulated pickup estimates</summary>Exact fabric and color, sufficient quantity, budget and overlapping dates are required. Fit = 60 base points + up to 15 for savings + 25 × pickup probability. Unknown locations use half the pickup points. Logistic regression uses synthetic examples, direct distance, 20 km/h travel and an assumed eight-hour pickup window. Estimates outside the training ranges of 1–26 km and 8–46 kg are extrapolations. The optimizer considers up to six lots and six needs together, otherwise results are ranked individually. Confirm pickup logistics directly.</details>'
function browse(){
 let items=stock().filter(p=>(p.fabric+' '+p.color+' '+user(p.owner).name+' '+user(p.owner).area).toLowerCase().includes($('search').value.trim().toLowerCase())&&(!$('fabric').value||p.fabric===$('fabric').value)&&(!$('color').value||p.color===$('color').value)&&p.kg>=+$('quantity').value&&(!$('when').value||p.date<=$('when').value&&(!p.until||p.until>=$('when').value)))
 $('results').innerHTML=grid(items.map(p=>'<article>'+visual(p)+'<h3>'+p.color+' '+p.fabric+' · '+p.kg+' kg</h3><p>'+company(p.owner)+'</p><b>৳'+p.price+'/kg</b><p>Ready '+p.date+'<br>Pickup by '+(p.until||'agreement')+'</p><details><summary>View details</summary><p>Lot '+p.id.slice(0,8)+' · '+(user(p.owner).verified?'Verified business':'Unverified business')+'</p>'+btn('Pickup map','route',p.owner,me.role==='Workshop'?me.id:'')+(me.role==='Workshop'?(data.matches.filter(m=>m[1]===p.id).map(([k])=>explanation(post(k),p)).join('')||'<p>No compatible requirement yet.</p>'+btn('Post requirement','tab','Needs')):'')+'</details></article>'),'No fabric fits these filters. Try another date or lower the quantity.')
}
function matchView(mine){
 return modelNote+(mine.map(n=>{
 const options=data.matches.filter(([k])=>k===n.id)
 return '<h2>'+n.kg+' kg · '+n.color+' '+n.fabric+' by '+n.date+'</h2>'+grid(options.map(([,k])=>{const l=post(k);return '<article>'+visual(l)+(data.insights[n.id+'_'+k].pick?'<span class="tag">Optimized choice</span>':'')+'<h3>'+company(l.owner)+'</h3><p>৳'+l.price+'/kg · '+l.kg+' kg ready '+l.date+'</p>'+explanation(n,l)+btn('Map','route',l.owner,me.id)+'</article>'}),'No exact match. '+(stock().filter(l=>l.fabric===n.fabric).slice(0,3).map(l=>'<p>'+company(l.owner)+' · '+l.color+' · '+l.kg+' kg · ৳'+l.price+'/kg · '+l.date+' to '+(l.until||'open')+'</p>').join('')||'Try another fabric or check back later.')+btn('Browse alternatives','tab','Marketplace'))
 }).join('')||btn('Add a requirement','tab','Needs'))
}
function routes(){
const available=data.users.filter(u=>!u.blocked&&point(u)),fs=available.filter(u=>u.role==='Factory'),ws=available.filter(u=>u.role==='Workshop')
if(!fs.length||!ws.length)return '<article>Add a business pickup location in Profile. A route needs one mapped factory and one mapped workshop.</article>'
const a=fs.find(u=>u.id===routeA)||fs.find(u=>u===me)||fs[0],b=ws.find(u=>u.id===routeB)||ws.find(u=>u===me)||ws[0]
routeA=a.id;routeB=b.id
const picker=(arr,v)=>'<label>'+v.role+'<select id="'+v.role+'">'+arr.map(u=>'<option value="'+u.id+'" '+(u===v?'selected':'')+'>'+company(u.id)+'</option>').join('')+'</select></label>'
const A=point(a),B=point(b),scale=zoom*Math.min(490/(Math.abs(A[1]-B[1])+.04),270/(Math.abs(A[0]-B[0])+.04))
const xy=u=>[360+(point(u)[1]-(A[1]+B[1])/2)*scale*.915,190-(point(u)[0]-(A[0]+B[0])/2)*scale]
return '<section class="panel"><div class="grid">'+picker(fs,a)+picker(ws,b)+'</div><div class="row"><strong>'+distance(A,B).toFixed(1)+' km direct</strong><div>'+btn('Zoom out','zoom','0.7')+btn('Fit','zoom','1')+btn('Zoom in','zoom','1.4')+'</div></div><svg class="map" viewBox="0 0 720 380"><defs><pattern id="lines" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" stroke="#c6dcd1" fill="none"/></pattern></defs><rect width="720" height="380" fill="url(#lines)"/><text x="15" y="23">N ↑</text><path d="M'+xy(b)+'L'+xy(a)+'" stroke="#0c725d" stroke-width="4" stroke-dasharray="8 6"/>'+[...available.filter(u=>u!==a&&u!==b),a,b].map(u=>{
const [x,y]=xy(u),sel=u===a||u===b
return '<g data-a="pin" data-id="'+u.id+'" transform="translate('+x+' '+y+')"><circle r="'+(sel?10:5)+'" fill="'+(u.role==='Factory'?'#078067':'#3859af')+'" stroke="white" stroke-width="2"/><title>'+company(u.id)+'</title>'+(sel?'<text text-anchor="middle" y="'+(u===a?-18:28)+'">'+esc(u.area)+'</text>':'')+'</g>'}).join('')+'</svg><p>Green · factory &nbsp; Blue · workshop. This coordinate map shows a straight line between business pins or approximate area centers. Choose a marker or business to change endpoints.</p><br><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin='+B+'&destination='+A+'&travelmode=driving">Open driving route in Google Maps</a></section>'
}
function progress(o){
return badge(o.status)+'<p>Order '+o.id.slice(0,8)+' · Pickup '+(o.pickup||'to arrange')+(o.status==='Dispatched'?' · Dispatched':'')+'</p>'+(o.status==='Cancelled'?'':'<div class="progress">'+['Pending','Accepted','Scheduled','Completed'].map((v,i)=>'<span class="'+(i<=['Requested','Accepted','Confirmed','Delivered'].indexOf(o.status==='Dispatched'?'Confirmed':o.status)?'done':'')+'">'+v+'</span>').join('')+'</div>')
}
