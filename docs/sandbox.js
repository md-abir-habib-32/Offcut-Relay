"use strict";

const sites = {
  morning: {
    lots: [
      { id:"L01", source:"Tongi Knit", fabric:"cotton", color:"navy", kg:38, ready:9 },
      { id:"L02", source:"Bhawal Textiles", fabric:"cotton", color:"navy", kg:26, ready:10 },
      { id:"L03", source:"Konabari Mill", fabric:"denim", color:"indigo", kg:23, ready:9 },
      { id:"L04", source:"Board Bazar Knit", fabric:"jersey", color:"gray", kg:20, ready:11 },
      { id:"L05", source:"Joydebpur Stitch", fabric:"cotton", color:"white", kg:32, ready:10 }
    ],
    orders: [
      { id:"O01", shop:"Tongi Bag Studio", fabric:"cotton", color:"navy", kg:24, deadline:14, km:[2,5,12,8,10] },
      { id:"O02", shop:"Bhawal Uniforms", fabric:"cotton", color:"navy", kg:35, deadline:16, km:[5,3,9,11,7] },
      { id:"O03", shop:"Gazipur Repair Hub", fabric:"denim", color:"indigo", kg:16, deadline:15, km:[8,7,4,10,6] },
      { id:"O04", shop:"College Road Tailors", fabric:"jersey", color:"gray", kg:18, deadline:13, km:[8,11,6,7,4] },
      { id:"O05", shop:"Kapasia Home Goods", fabric:"cotton", color:"white", kg:28, deadline:12, km:[13,12,16,15,23] }
    ]
  }
};

sites.rush = {
  lots: sites.morning.lots.map(lot => ({ ...lot, ready: lot.id === "L03" ? 14 : lot.ready })),
  orders: [
    ...sites.morning.orders.map(order => ({
      ...order, deadline: ({ O01:11, O03:14.5 })[order.id] ?? order.deadline
    })),
    { id:"O06", shop:"Joydebpur Repair Studio", fabric:"cotton", color:"white", kg:18, deadline:16, km:[9,8,11,5,6] }
  ]
};

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const sigmoid = value => 1 / (1 + Math.exp(-value));
const rowFeatures = (km, slack, kg) => [1, km / 20, slack / 8, kg / 45];
const dot = (left, right) => left.reduce((sum, value, index) => sum + value * right[index], 0);

function generateExamples(seed, size) {
  const random = randomGenerator(seed);
  return Array.from({ length:size }, () => {
    const features = rowFeatures(1 + random() * 25, random() * 8, 8 + random() * 38);
    const label = Number(random() < sigmoid(dot(features, [1.05, -3.2, 3.8, -0.45])));
    return { features, label };
  });
}

function train(examples) {
  const weights = [0, 0, 0, 0];
  for (let epoch = 0; epoch < 420; epoch++) {
    const gradient = [0, 0, 0, 0];
    for (const { features, label } of examples) {
      const error = sigmoid(dot(features, weights)) - label;
      features.forEach((feature, index) => { gradient[index] += error * feature; });
    }
    gradient.forEach((change, index) => { weights[index] -= 0.45 * change / examples.length; });
  }
  return weights;
}

const training = generateExamples(2026, 700);
const weights = train(training);
const heldOut = generateExamples(8321, 250);
const brier = heldOut.reduce((sum, row) => sum + (sigmoid(dot(row.features, weights)) - row.label) ** 2, 0) / heldOut.length;

function candidate(lot, order, index) {
  const km = order.km[index];
  const slack = order.deadline - lot.ready - 0.5 - km / 20;
  if (lot.enabled === false || lot.fabric !== order.fabric || lot.color !== order.color || slack < 0) return null;
  return { lot, order, km, slack, score: sigmoid(dot(rowFeatures(km, slack, order.kg), weights)) };
}

function plan(lots, orders, priority) {
  const options = orders.map(order => lots.flatMap((lot, index) => {
    const match = candidate(lot, order, index);
    return match ? [{ ...match, index }] : [];
  }));
  return allocate(lots,orders,priority,options);
}
function allocate(lots,orders,priority,options){
  const remaining = lots.map(lot => lot.kg);
  let best = { objective: -1, matches: [] };
  const chosen = [];

  function visit(orderIndex, objective) {
    if (orderIndex === orders.length) {
      if (objective > best.objective) best = { objective, matches:[...chosen] };
      return;
    }
    for (const match of options[orderIndex]) {
      const kg = match.order.kg;
      if (remaining[match.index] < kg) continue;
      remaining[match.index] -= kg;
      chosen.push(match);
      visit(orderIndex + 1, objective + kg * (1 - priority + priority * match.score));
      chosen.pop();
      remaining[match.index] += kg;
    }
    visit(orderIndex + 1, objective);
  }
  visit(0, 0);
  const baseline = [];
  for (const choices of options) {
    const next = [...choices].sort((left, right) => left.km - right.km)
      .find(match => remaining[match.index] >= match.order.kg);
    if (!next) continue;
    remaining[next.index] -= next.order.kg;
    baseline.push(next);
  }
  return { chosen:best.matches, baseline };
}

function totals(matches) {
  return matches.reduce(({ kg, expected }, match) => ({
    kg: kg + match.order.kg, expected: expected + match.order.kg * match.score
  }), { kg:0, expected:0 });
}

function validateScenario(scenario) {
  const records = scenario && [scenario.lots, scenario.orders];
  if (!records || !records.every(list => Array.isArray(list) && list.length >= 1 && list.length <= 6)) {
    throw new Error("Invalid lot or order count");
  }

  const label = text => typeof text === "string" && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._&()-]{0,49}$/u.test(text);
  const inRange = (value, minimum, maximum) => Number.isFinite(value) && value >= minimum && value <= maximum;
  const fabrics = ["cotton","denim","jersey"];
  const colors = ["navy","indigo","gray","white"];
  const [lots, orders] = records;
  for (const list of records) {
    if (new Set(list.map(row => row?.id)).size !== list.length) throw new Error("Duplicate ID");
    if (!list.every(row => row && label(row.id) && fabrics.includes(row.fabric) && colors.includes(row.color) &&
        Number.isInteger(row.kg) && inRange(row.kg, 1, 120))) throw new Error("Invalid material record");
  }
  if (!lots.every(lot => label(lot.source) && inRange(lot.ready, 0, 24))) throw new Error("Invalid lot details");
  if (!orders.every(order => label(order.shop) && inRange(order.deadline, 0, 24) &&
      Array.isArray(order.km) && order.km.length === lots.length && order.km.every(km => inRange(km, 0, 25)))) {
    throw new Error("Invalid order details");
  }
  return { lots, orders };
}

const areas={dhaka:[23.81,90.41],gazipur:[24.0,90.42],tongi:[23.89,90.4],savar:[23.85,90.26],uttara:[23.87,90.39],mirpur:[23.81,90.36],narayanganj:[23.62,90.5],ashulia:[23.9,90.32],konabari:[24.0,90.32],bhaluka:[24.38,90.38],chattogram:[22.36,91.8],khulna:[22.82,89.55]}
function validPoint(a){return Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&a[0]>=20&&a[0]<=27&&a[1]>=88&&a[1]<=93}
function point(u){return u.coords||areas[u.area.toLowerCase().trim()]}
function distance(a,b){
 const r=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.sin((a[0]-b[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((a[1]-b[1])*r/2)**2))
}

function check(ok,msg='Check all fields and try again.'){if(!ok)throw new Error(msg)}
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
const sandbox = {async fetch(req,env){
const url=new URL(req.url),path=url.pathname,uid=req.headers.get('oai-authenticated-user-id'),admin=!!uid&&!!env.ADMIN_EMAIL&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.ADMIN_EMAIL.toLowerCase()
if(path!='/api'&&!path.startsWith('/photo/')){
 const key=path.endsWith('/')?path+'index.html':path
 if(!files[key])return new Response('Missing',{status:404})
 const mime={html:'text/html',css:'text/css',js:'text/javascript',csv:'text/csv',json:'application/json',xml:'application/xml',zip:'application/zip',svg:'image/svg+xml'}
 return new Response(Uint8Array.from(atob(files[key]),x=>x.charCodeAt(0)),{headers:{'Content-Type':mime[key.split('.').pop()]||'application/octet-stream','X-Content-Type-Options':'nosniff'}})
}
if(!uid)return json({guest:true})
try{
const db=env.DB,rec=await db.prepare('SELECT * FROM relay_state WHERE id=1').first()
const state=rec?JSON.parse(rec.body):{users:[],posts:[],orders:[]}, {users,posts,orders}=state
let me=users.find(u=>u.uid===uid)
if(me?.blocked&&!admin)return json({error:'Account suspended. Contact the administrator.'},403)
if(path.startsWith('/photo/')){
 if(!me&&!admin)return json({},403)
 const obj=await env.BUCKET.get(path.slice(7))
 return obj?new Response(obj.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private'}}):new Response('',{status:404})
}
const id=()=>crypto.randomUUID(),user=k=>users.find(u=>u.id===k),post=k=>posts.find(l=>l.id===k)
const day=()=>new Date(Date.now()+21600000).toISOString().slice(0,10)
const eligible=(l,n)=>l&&n&&l.role==='Factory'&&n.role==='Workshop'&&!l.closed&&!n.closed&&!user(l.owner).blocked&&!user(n.owner).blocked&&l.kg>=n.kg&&l.fabric===n.fabric&&l.color===n.color&&l.price<=n.price&&l.date<=n.date&&n.date>=day()&&(!l.until||l.until>=day())
if(req.method==='POST'){
 check(true&&req.headers.get('content-type')==='application/json')
 const b=await req.json(),a=b.action
 const str=x=>{check(typeof x==='string'&&x.trim().length>0&&x.length<=80);return x.trim()}
 if(a==='profile'){
 check(['Factory','Workshop'].includes(b.role))
 if(!me){me={uid,id:id(),role:b.role};users.push(me)}
 if(b.coords){check(validPoint(b.coords),'Provide latitude and longitude within Bangladesh.');me.coords=b.coords}else delete me.coords
 Object.assign(me,{name:str(b.name),area:str(b.area),contact:str(b.contact)})
 }else if(a==='verify'||a==='block'){
 check(admin&&user(b.id)&&user(b.id)!==me)
 const u=user(b.id),k=a==='verify'?'verified':'blocked';u[k]=!u[k]
 }else if(a==='publish'){
 check(me&&b.rows.length<=50&&b.rows.length)
 for(const row of b.rows){
 const {fabric,color,date,kg,price}=row
 check(['cotton','jersey','denim'].includes(fabric)&&['navy','gray','indigo','white'].includes(color)&&/^\d{4}-\d\d-\d\d$/.test(date)&&date>=day()&&new Date(date).toISOString().startsWith(date)&&Number.isInteger(kg)&&kg>0&&kg<=10000&&Number.isInteger(price)&&price>0&&price<=100000,'Check material, date, whole kg and price.')
 const p={id:id(),owner:me.id,role:me.role,fabric,color,date,kg,price}
 if(row.until){check(me.role==='Factory'&&/^\d{4}-\d\d-\d\d$/.test(row.until)&&row.until>=date&&new Date(row.until).toISOString().startsWith(row.until),'Pickup deadline must follow the ready date.');p.until=row.until}
 if(row.photo){check(row.photo.length<700000&&row.photo.startsWith('/9j/'));await env.BUCKET.put(p.id,Uint8Array.from(atob(row.photo),c=>c.charCodeAt(0)));p.photo=true}
 posts.unshift(p)
 }
 }else if(a==='close'){
 const p=post(b.id);check(p&&!p.closed&&(p.owner===me?.id||admin));p.closed=true
 }else if(a==='request'){
 const l=post(b.id),n=post(b.need)
 check(me&&n?.owner===me.id&&eligible(l,n),'No longer available. Refresh the board.')
 l.kg-=n.kg;n.closed=true
 orders.unshift({id:id(),lot:l.id,need:n.id,seller:l.owner,buyer:n.owner,kg:n.kg,total:l.price*n.kg,status:'Requested',created:day()})
 }else{
 const o=orders.find(o=>o.id===b.id);check(o)
 const seller=o.seller===me?.id,buyer=o.buyer===me?.id
 if(a==='report'){check(seller||buyer);o.issue=str(b.issue)}
 else if(a==='resolve'){check(admin);delete o.issue}
 else if(a==='paid'){check(seller&&o.status==='Delivered');o.paid=true}
 else if(a==='cancel'){check(['Requested','Accepted','Confirmed'].includes(o.status)&&(buyer||seller||admin));post(o.lot).kg+=o.kg;post(o.need).closed=false;o.status='Cancelled'}
 else{check(a==='next'&&((o.status==='Requested'&&seller)||(o.status==='Accepted'&&buyer)||(o.status==='Confirmed'&&seller)||(o.status==='Dispatched'&&buyer)))
 if(o.status==='Accepted'){
 const l=post(o.lot),n=post(o.need),date=b.pickup
 check(typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&date>=day()&&date>=l.date&&date<=n.date&&(!l.until||date<=l.until)&&new Date(date).toISOString().startsWith(date),'Choose an available pickup date.')
 o.pickup=date
 }
 if(o.status==='Dispatched')o.completed=day()
 o.status=({Requested:'Accepted',Accepted:'Confirmed',Confirmed:'Dispatched',Dispatched:'Delivered'})[o.status]}
 }
 const body=JSON.stringify(state)
 check(body.length<850000,'Pilot storage is full.')
 const result=await db.prepare('INSERT INTO relay_state VALUES(1,1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,revision=revision+1 WHERE revision=?').bind(body,rec?.revision||0).run()
 check(result.meta.changes,'Inventory changed. Refresh and retry.')
}
const mine=orders.filter(o=>admin||[o.buyer,o.seller].includes(me?.id))
const active=posts.filter(p=>!p.closed&&p.kg&&!user(p.owner).blocked)
const matches=[],insights={}
const stock=active.filter(l=>l.role==='Factory'&&(!l.until||l.until>=day()))
const available=stock.reduce((v,l)=>v+l.kg,0)
const unpaired=stock.filter(l=>!active.some(n=>eligible(l,n))).reduce((v,l)=>v+l.kg,0)
const stats={available,unpaired,workshops:users.filter(u=>u.role==='Workshop'&&!u.blocked).length}
function assess(l,n){
 const a=point(user(l.owner)),b=point(user(n.owner)),km=a&&b?distance(a,b):null
 const end=l.until&&l.until<n.date?l.until:n.date,start=l.date>day()?l.date:day()
 const slack=Math.min(8,(Date.parse(end)-Date.parse(start))/3600000+8)-.5-(km??0)/20
 const prob=km===null?null:sigmoid(dot(rowFeatures(km,slack,n.kg),weights))
 const score=.6+.15*(1-l.price/n.price)+.25*(prob??.5)
 return {km,prob,score,slack,end}
}
const needs=active.filter(n=>n.owner===me?.id&&n.role==='Workshop')
const lots=active.filter(l=>l.role==='Factory'&&needs.some(n=>eligible(l,n)))
const picks=needs.length<=6&&lots.length<=6?allocate(lots,needs,.2,needs.map(order=>lots.flatMap((lot,index)=>eligible(lot,order)?[{lot,order,index,km:lot.price,score:assess(lot,order).score}]:[]))).chosen:[]
for(const n of needs){
 const pick=picks.find(m=>m.order===n)?.lot
 const options=active.filter(l=>eligible(l,n)).sort((a,b)=>Number(b===pick)-Number(a===pick)||assess(b,n).score-assess(a,n).score||a.kg-b.kg)
 for(const l of options){matches.push([n.id,l.id]);insights[n.id+'_'+l.id]={...assess(l,n),pick:l===pick}}
}
return json({stats,insights,admin,me:me?.id,day:day(),orders:mine,matches,posts:admin?posts:me?posts.filter(p=>p.owner===me.id||active.includes(p)||mine.some(o=>[o.need,o.lot].includes(p.id))):[],users:admin||me?users.map(({uid,contact,...u})=>({...u,contact:admin||u.id===me?.id||mine.some(o=>!['Requested','Cancelled'].includes(o.status)&&[o.buyer,o.seller].includes(u.id))?contact:undefined})):[]})
}catch(e){return json({error:e.message.includes('D1')?'Database unavailable. Please retry.':e.message},400)}
}}
;window.sandbox=sandbox;window.point=point;window.distance=distance