const offset=k=>new Date(Date.now()+21600000+k*86400000).toISOString().slice(0,10)
function example(){
 const users=['Tongi Knit','Bhawal Textiles','Meghna Denim','Delta Cotton','Rupali Jersey','Nila Studio','Asha Bags','Bengal Apparel','Kori Stitch','Jute & Co','Rong Tailors','Shapla Works','Suta Studio','Dori Craft','Kanon Kids'].map((name,i)=>({name,uid:'u'+i,id:'u'+i,area:['Tongi','Gazipur','Savar','Mirpur','Ashulia','Uttara','Dhaka','Konabari','Narayanganj','Bhaluka'][i%10],role:i<5?'Factory':'Workshop',verified:i<6,contact:'Demo contact'}))
 const posts=[],orders=[]
 function add(i,owner,kg,kind,price,date,closed=false){
 const [fabric,color]=['cotton navy','denim indigo','cotton white','jersey gray','cotton gray','jersey navy'][kind].split(' ')
 const p={id:'p'+i,owner:'u'+owner,role:users[owner].role,kg,fabric,color,price,date:offset(date),closed}
 if(owner<5)p.until=offset(date+9)
 posts.push(p);return p.id
 }
 ;[85,120,96,48,72,54,38,90].forEach((k,i)=>add(i,[0,2,3,4,1,4,1,2][i],k,i%6,[110,165,120,95,140,130,98,175][i],i%3))
 ;[35,40,65,28,44].forEach((k,i)=>add(i+10,i<2?5:i+5,k,i,180,6))
 ;[22,46,36,58,42,76,60,88,53,95,72,110,38,62,45,30,34,28].forEach((kg,i)=>{
 const status=i<12?'Delivered':['Requested','Confirmed','Accepted','Dispatched','Requested','Requested'][i-12],f=i%3,w=5,k=i%4,t=i<12?-26+2*i:-1
 const lot=add('l'+i,f,0,k,110,t,true),need=add('n'+i,w,kg,k,150,t+6,true)
 orders.unshift({id:'d'+i,lot,need,seller:'u'+f,buyer:'u'+w,kg,total:kg*110,status,created:offset(t),completed:i<12?offset(t+1):null,paid:i<12,pickup:['Confirmed','Dispatched'].includes(status)?offset(1):null})
 })
 return {users,posts,orders}
}
let preview=true,actor='u5',mock,images={}
async function simulate(body){
 mock??=example()
 const env={DB:{prepare:()=>({first:()=>({revision:1,body:JSON.stringify(mock)}),bind:value=>({run:()=>{mock=JSON.parse(value);return {meta:{changes:1}}}})})},BUCKET:{put:(key,bytes)=>{images[key]=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))}}}
 const req=new Request(location.origin+'/api',{method:body?'POST':'GET',headers:{origin:location.origin,'oai-authenticated-user-id':actor,'content-type':'application/json'},body:body?JSON.stringify(body):undefined})
 return window.sandbox.fetch(req,env)
}
