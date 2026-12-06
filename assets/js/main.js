(function(){
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* conto alla rovescia nella barra in alto */
const cd=$("#cd");
if(cd){const n=new Date(),y=n.getFullYear(),M=+cd.dataset.month-1,D=+cd.dataset.day,d0=new Date(y,n.getMonth(),n.getDate());
let t=new Date(y,M,D);if(d0>t)t=new Date(y+1,M,D);const d=Math.round((t-d0)/864e5);
cd.textContent=d===0?" \u00b7 \u00e8 oggi!":d===1?" \u00b7 manca 1 giorno":" \u00b7 mancano "+d+" giorni"}

/* menu laterale (su desktop diventa barra orizzontale) */
const dr=$("#drawer"),sc=$("#scrim"),mb=$("#mbtn");
function menu(o){dr.classList.toggle("open",o);sc.hidden=!o;dr.toggleAttribute("inert",!o);dr.setAttribute("aria-hidden",String(!o));mb.setAttribute("aria-expanded",String(o));document.body.style.overflow=o?"hidden":"";(o?$("#mclose"):mb).focus()}
mb.onclick=()=>menu(true);$("#mclose").onclick=()=>menu(false);sc.onclick=()=>menu(false);
const mq=matchMedia("(min-width:1025px)");
dr.addEventListener("click",e=>{if(!mq.matches&&e.target.closest("a"))menu(false)});
function sync(){if(mq.matches){dr.classList.remove("open");sc.hidden=true;document.body.style.overflow="";mb.setAttribute("aria-expanded","false");dr.removeAttribute("inert");dr.removeAttribute("aria-hidden")}else if(!dr.classList.contains("open")){dr.setAttribute("inert","");dr.setAttribute("aria-hidden","true")}}
mq.addEventListener("change",sync);sync();
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&dr.classList.contains("open"))menu(false)});

/* carosello */
const car=$("#car");
if(car){$("#prev").onclick=()=>car.scrollBy({left:-300,behavior:"smooth"});$("#next").onclick=()=>car.scrollBy({left:300,behavior:"smooth"})}

/* commenti (demo: restano solo nella pagina aperta) */
const cf=$("#cf");
if(cf){cf.onsubmit=e=>{e.preventDefault();
$("#cl").insertAdjacentHTML("afterbegin",`<div class="cm"><b>${esc($("#cn").value)}</b><small>adesso</small><p>${esc($("#ct").value)}</p></div>`);e.target.reset()}}

/* sondaggio e quiz: i dati stanno in _data/sondaggio.yml e _data/quiz.yml */
const POP=window.POP||{};
if(POP.poll&&$("#poll")){
const PO=POP.poll;let voted=-1;
const poll=()=>{const t=PO.reduce((s,o)=>s+o.voti,0)+(voted>=0?1:0);
$("#poll").innerHTML=PO.map((o,i)=>{const p=Math.round((o.voti+(i===voted?1:0))/t*100);
return `<button class="opt" data-p="${i}" ${voted>=0?"disabled":""}>${voted>=0?`<i class="f" style="width:${p}%"></i>`:""}<span>${esc(o.testo)}${voted>=0?`<b>${p}%</b>`:""}</span></button>`}).join("")
+(voted>=0?`<p style="color:var(--link);font-weight:600">Grazie per il voto. I risultati sono di esempio.</p>`:"")};
$("#poll").onclick=e=>{const b=e.target.closest("[data-p]");if(b&&voted<0){voted=+b.dataset.p;poll()}};poll()}

if(POP.quiz&&$("#qz")){
const QZ=POP.quiz;let qi=0,qp=0;
const quiz=()=>{const el=$("#qz");
if(qi>=QZ.length){el.innerHTML=`<p class="qs">Hai risposto bene a ${qp} domande su ${QZ.length}.</p><button class="btn solid" id="qr">Rigioca</button>`;$("#qr").onclick=()=>{qi=0;qp=0;quiz()};return}
const q=QZ[qi];el.innerHTML=`<p class="qs">${esc(q.domanda)}</p>`+q.risposte.map((o,i)=>`<button class="opt" data-q="${i}"><span>${esc(o)}</span></button>`).join("")+`<small>Domanda ${qi+1} di ${QZ.length}</small>`};
$("#qz").onclick=e=>{const b=e.target.closest("[data-q]");if(!b||b.disabled)return;const q=QZ[qi],a=+b.dataset.q;
document.querySelectorAll("#qz [data-q]").forEach(x=>{x.disabled=true;if(+x.dataset.q===q.corretta)x.classList.add("good")});
if(a===q.corretta)qp++;else b.classList.add("bad");setTimeout(()=>{qi++;quiz()},1100)};quiz()}

/* "Mi piace" negli articoli (salvato nel browser del lettore) */
const lk=$("#lkb");
if(lk){const k="like:"+lk.dataset.key;let on=false;
try{on=localStorage.getItem(k)==="1"}catch(e){}
lk.setAttribute("aria-pressed",String(on));
lk.onclick=()=>{on=!on;lk.setAttribute("aria-pressed",String(on));try{on?localStorage.setItem(k,"1"):localStorage.removeItem(k)}catch(e){}}}
})();
