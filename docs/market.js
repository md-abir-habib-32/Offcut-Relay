const $=id=>document.getElementById(id),app=$('app'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let data,me,tab='',role=new URLSearchParams(location.search).get('role')==='Workshop'?'Workshop':'Factory',busy=false
const user=id=>data.users.find(u=>u.id===id),post=id=>data.posts.find(p=>p.id===id),company=id=>esc(user(id).name)+(user(id).verified?' ✓':'')+' · '+esc(user(id).area)
function error(e){$('msg').textContent=e.message}
async function load(body,to){
 if(busy)return
 busy=true;$('msg').textContent=''
 try{
const res=preview?await simulate(body):await fetch('/api',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 const d=await res.json();if(d.error)throw Error(d.error)
 if(d.guest||(!preview&&location.search.includes('demo=1'))){preview=true;busy=false;return load()}
 data=d;me=d.me&&user(d.me);if(to!==undefined)tab=to;render()
 if(body){window.scrollTo(0,0);$('msg').textContent='Saved';setTimeout(()=>{if($('msg').textContent==='Saved')$('msg').textContent=''},2200)}
 }catch(e){error(e)}finally{busy=false}
}
const btn=(text,action,id='',need='')=>'<button data-a="'+action+'" data-id="'+id+'" data-need="'+need+'">'+text+'</button>'
const input=(key,label,v='',type='text',extra='')=>'<label>'+label+'<input required maxlength="80" name="'+key+'" type="'+type+'" value="'+esc(v)+'" '+extra+'></label>'
const select=(name,items)=>'<label>'+name+'<select name="'+name.toLowerCase()+'">'+items.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'
const grid=(arr,empty)=>arr.length?'<div class="grid">'+arr.join('')+'</div>':'<article>'+empty+'</article>'
function profile(){
return '<form id="profile"><h2>'+(me?'Edit profile':'Register your business')+'</h2>'+(me?'':btn('Factory','role','Factory')+btn('Workshop','role','Workshop'))+'<div class="grid">'+input('name',(me?.role||role)+' name',me?.name)+input('area','Area / district',me?.area)+input('contact','Business phone or email',me?.contact)+'<label>Pickup latitude (optional)<input name="lat" type="number" step="any" value="'+(me?.coords?.[0]??'')+'"></label><label>Pickup longitude (optional)<input name="lng" type="number" step="any" value="'+(me?.coords?.[1]??'')+'"></label></div><p>Use a public business pickup point only. Coordinates are visible to all members. Recognized areas can use an approximate center instead.</p><p>Your name and area are visible to members. Contact details are shared with the admin and accepted trading partners. Your business role is fixed after registration.</p><button>Save profile</button></form>'
}
function render(){
$('auth').innerHTML=data.guest?'<a class="btn" target="_top" href="https://offcut-relay-bd.balmysun2048.chatgpt.site/signin-with-chatgpt?return_to=%2F">Sign in</a>':'<a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a>'


const factory=me?.role==='Factory',mine=data.posts.filter(p=>p.owner===me?.id&&!p.closed&&p.kg),own=data.orders.filter(o=>[o.seller,o.buyer].includes(me?.id))
const tabs=[...(me||data.admin?['Dashboard']:[]),...(me?['Marketplace',factory?'Inventory':'Needs',factory?'Demand':'Matches','Orders','Map']:[]),...(me||data.admin?['Impact']:[]),...(data.admin?['Admin','Members','All orders']:[]),'Tools','Data','Profile']
if(!tabs.includes(tab))tab=!me&&!data.admin?'Profile':tabs[0]
let html=shell(tabs)
if(tab==='Dashboard'||tab==='Impact')html+=statsView(data.admin?data.orders:own,tab==='Impact')
if(tab==='Tools')html+='<div class="grid"><article><h2>Scenario simulator</h2><p>Adjust stock and pickup priorities to compare optimized handoffs with nearest-first allocation.</p><a href="./demo.html">Open simulator</a></article><article><h2>Decision evidence</h2><p>Find the rules, model limitations and test outcomes behind a recommendation.</p><a href="./evidence.html">Search evidence</a></article>'+(preview?'':'<article><h2>Marketplace demo</h2><p>Switch between sample businesses without changing your live inventory.</p><a href="/?demo=1">Explore demo</a></article>')+'</div>'
if(tab==='Data')html+='<div class="grid"><article><h2>Simulator files</h2><p>Import scenarios, export plans or save and restore your inputs on this device. Simulator files stay separate from marketplace listings.</p><a href="./demo.html#data">Manage simulator data</a></article>'+(me?'<article><h2>'+(factory?'Factory inventory':'Workshop requirements')+'</h2><p>'+(preview?'Publish to the temporary demo only.':'Publish listings to your live business profile.')+'</p><details><summary>Bulk upload CSV</summary><p>Use fabric,color,kg,price,date with YYYY-MM-DD dates. Up to 50 rows.</p><a download="template.csv" href="data:text/csv,fabric,color,kg,price,date%0Acotton,navy,30,150,'+data.day+'">Download template</a><form id="bulk"><input name="csv" required type="file" accept=".csv"><button>Publish CSV</button></form></details></article>':'')+'</div>'
if(tab==='Map')html+=routes()
if(tab==='Marketplace')html+='<div class="filters"><input id="search" aria-label="Search marketplace" placeholder="Search fabric, factory or area"><select id="fabric" aria-label="Fabric"><option value="">All fabrics</option><option>cotton</option><option>denim</option><option>jersey</option></select><select id="color" aria-label="Color"><option value="">All colors</option><option>navy</option><option>white</option><option>indigo</option><option>gray</option></select><input id="quantity" type="number" min="0" aria-label="Minimum kg" placeholder="Min kg"><label>Pickup date<input id="when" type="date" min="'+data.day+'"></label></div>'+modelNote+'<div id="results"></div>'

const card=(p,actions='')=>'<article>'+(p.photo?'<img src="'+(preview?images[p.id]:"/photo/"+p.id)+'" alt="Fabric sample">':'')+'<small>'+company(p.owner)+'</small><h3>'+p.color+' '+p.fabric+' · '+p.kg+' kg</h3><p>৳'+p.price+'/kg · '+(p.role==='Factory'?'Ready ':'Needed by ')+p.date+(p.until?' · Pickup by '+p.until:'')+'</p>'+actions+'</article>'
if(tab==='Profile')html+=profile()
if(['Inventory','Needs'].includes(tab)){
html+='<form id="publish"><h2>'+(factory?'List a fabric lot':'Post a requirement')+'</h2><div class="grid">'+select('Fabric',['cotton','denim','jersey'])+select('Color',['navy','white','gray','indigo'])+input('kg','Quantity (kg)','','number','min=1 max=10000')+input('price',factory?'Price (৳/kg)':'Max price (৳/kg)','','number','min=1 max=100000')+input('date',factory?'Ready on':'Needed by',data.day,'date','min='+data.day)+(factory?input('until','Pickup deadline',offset(7),'date','min='+data.day)+'<label>Fabric photo (optional)<input type="file" name="image" accept="image/*"></label>':'')+'</div><button>Publish</button></form><h2>Open listings</h2>'+grid(mine.map(p=>card(p,btn('Close listing','close',p.id))),'No open listings yet.')
}
if(tab==='Demand')html+='<h2>Workshop requests</h2><p>List matching stock in Inventory so a workshop can request it.</p>'+grid(data.posts.filter(p=>p.role==='Workshop'&&!p.closed&&p.date>=data.day&&!user(p.owner).blocked).map(p=>card(p)),'No active requirements.')
if(tab==='Matches')html+=matchView(mine)
if(tab==='Members')html+=grid(data.users.map(u=>'<article><h3>'+company(u.id)+'</h3>'+u.role+' · '+esc(u.contact)+'<br>'+(u===me?'':btn(u.verified?'Unverify':'Verify','verify',u.id)+btn(u.blocked?'Restore':'Suspend','block',u.id))+'</article>'),'No registrations yet.')
if(tab==='Admin'||tab==='Orders'||tab==='All orders'){
 const list=tab==='Orders'?own:data.orders,done=list.filter(o=>o.status==='Delivered')
 html+=grid([['Orders',list.length],['Delivered',done.reduce((s,o)=>s+o.kg,0)+' kg'],['Payment recorded','৳'+list.filter(o=>o.paid).reduce((s,o)=>s+o.total,0)]].map(([k,v])=>'<article>'+k+'<strong>'+v+'</strong></article>'))
 if(tab==='Admin')html+='<h2>Active listings</h2>'+grid(data.posts.filter(p=>!p.closed&&p.kg&&!user(p.owner).blocked).map(p=>card(p,btn('Close listing','close',p.id))),'No listings yet.')
 else html+='<p>Arrange transport and payment directly. This board records updates from trading partners.</p>'+grid(list.map(o=>{
 const seller=o.seller===me?.id,buyer=o.buyer===me?.id,l=post(o.lot),s=o.status
 let next=seller?({Requested:'Accept',Confirmed:'Mark handed over'})[s]:buyer?({Accepted:'Schedule pickup',Dispatched:'Complete handoff'})[s]:null
 return '<article>'+progress(o)+'<h3>'+o.kg+' kg · '+l.color+' '+l.fabric+' · ৳'+o.total+'</h3><p>Ready '+l.date+' · Due '+[l.until,post(o.need).date].filter(Boolean).sort()[0]+'</p><p>'+o.created+' · '+(o.paid?'Paid':'Payment unrecorded')+'</p>'+[o.seller,o.buyer].map(k=>'<p>'+company(k)+'<br>'+esc(user(k).contact)+'</p>').join('')+(buyer&&s==='Accepted'?'<label>Pickup date<input id="pick'+o.id+'" type="date" min="'+(l.date>data.day?l.date:data.day)+'" max="'+[l.until,post(o.need).date].filter(Boolean).sort()[0]+'"></label>':'')+(me?btn('Route','route',o.seller,o.buyer):'')+(next?btn(next,'next',o.id):'')+(['Requested','Accepted','Confirmed'].includes(s)?btn(seller&&s==='Requested'?'Reject':'Cancel','cancel',o.id):'')+(seller&&s==='Delivered'&&!o.paid?btn('Record payment received','paid',o.id):'')+(o.issue?'<p>Issue · '+esc(o.issue)+'</p>'+(data.admin?btn('Resolve','resolve',o.id):''):seller||buyer?btn('Report issue','report',o.id):'')+'</article>'
 }),'No orders yet.')
}
app.innerHTML=html;if(tab==='Marketplace')browse()
 if(tab==='Profile'&&!me){for(const b of app.querySelectorAll('[data-a=role]')){b.type='button';b.classList.toggle('soft',b.dataset.id!==role);b.setAttribute('aria-pressed',b.dataset.id===role)}}
}
document.onclick=e=>{
 const b=e.target.closest('[data-a]')?.dataset;if(!b)return;e.preventDefault()
 document.body.classList.remove('open')
 if(b.a==='route'){routeA=b.id;routeB=b.need;zoom=1;tab='Map';return render()}
 if(b.a==='pin'){if(user(b.id).role==='Factory')routeA=b.id;else routeB=b.id;zoom=1;return render()}
 if(b.a==='zoom'){zoom=b.id==='1'?1:Math.max(.1,Math.min(5,zoom*Number(b.id)));return render()}
 if(b.a==='next'&&$('pick'+b.id)&&!$('pick'+b.id).value)return error(Error('Select a pickup date first.'))
 if(b.a==='tab'){tab=b.id;window.scrollTo(0,0);return render()}
 if(b.a==='role'){const values=[...app.querySelectorAll('input')].map(i=>i.value);role=b.id;render();app.querySelectorAll('input').forEach((el,i)=>el.value=values[i]);return}
 if(b.a==='refresh')return load()
 let issue;if(b.a==='report'&&!(issue=prompt('Describe the issue in 80 characters')))return
 if(['close','cancel','block','paid','request','next'].includes(b.a)&&!confirm(e.target.textContent+'?'))return
 load({action:b.a,id:b.id,need:b.need,issue,pickup:$('pick'+b.id)?.value},b.a==='request'?'Orders':tab)
}
app.onsubmit=async e=>{
 e.preventDefault()
 try{
 let b=Object.fromEntries(new FormData(e.target))
 if(e.target.id==='profile')return load({...b,coords:b.lat||b.lng?[+b.lat,+b.lng]:null,action:'profile',role:me?.role||role},me?'Profile':role==='Factory'?'Inventory':'Needs')
 let rows
 if(b.csv){
 const lines=(await b.csv.text()).trim().split(/\r?\n/)
 if(lines.shift()!=='fabric,color,kg,price,date'||!lines.length)throw Error('Use the marketplace template.')
 rows=lines.map(line=>{let [fabric,color,kg,price,date]=line.split(',');return {fabric,color,kg:+kg,price:+price,date}})
 }else{
 if(b.image?.size){const im=await createImageBitmap(b.image),c=document.createElement('canvas'),r=Math.min(1,720/Math.max(im.width,im.height));c.width=im.width*r;c.height=im.height*r;c.getContext('2d').drawImage(im,0,0,c.width,c.height);b.photo=c.toDataURL('image/jpeg',.72).split(',')[1]}
 delete b.image;rows=[{...b,kg:+b.kg,price:+b.price}]
 }
 load({action:'publish',rows},me.role==='Factory'?'Inventory':'Needs')
 }catch(e){error(e)}
}
document.onchange=e=>{
 const el=e.target
 if(el.id==='actor'){actor=el.value;tab='';routeA=routeB='';load()}
 if(el.id==='period'){period=+el.value;render()}
 if(el.id==='Factory'||el.id==='Workshop'){if(el.id==='Factory')routeA=el.value;else routeB=el.value;zoom=1;render()}
}
document.oninput=e=>{
 if(tab==='Marketplace'&&e.target.closest('.filters'))browse()
 if(e.target.id==='share'){let n=+$('avoid').dataset.total,k=+e.target.value;$('avoid').textContent=n+' kg × '+k+'% = '+ +(k*n/100).toFixed(2)+' kg'}
}
window.addEventListener('DOMContentLoaded',()=>{if(location.hash==='#matches-title')tab='Matches';load()})
