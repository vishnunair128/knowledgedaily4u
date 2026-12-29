const appShell = (() => {
  const url = new URL(location.href);
  const installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const wideBrowser = matchMedia("(min-width: 1000px)");
  const websiteRequested = url.searchParams.get("site") === "1";
  const appRequested = url.searchParams.get("app") === "1";
  const storageKey = "lp_app_shell";
  let shortcut = !websiteRequested && appRequested;
  try {
    shortcut ||= !websiteRequested && sessionStorage.getItem(storageKey) === "1";
    if (shortcut) sessionStorage.setItem(storageKey, "1");
  } catch {}

  let bar, legal;
  const state = {
    active: false,
    websiteLink: !installed ? '<a class="app-website-switch" href="index.html?site=1">Website</a>' : "",
  };

  function clearShortcut() {
    shortcut = false;
    try { sessionStorage.removeItem(storageKey); } catch {}
    if (url.searchParams.has("app") || url.searchParams.has("site")) {
      url.searchParams.delete("app");
      url.searchParams.delete("site");
      history.replaceState(history.state, "", url);
    }
  }

  function addNavigation() {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = "app-shell.css?v=website-switch";
    document.head.append(sheet);

    const page = document.body.dataset.p || "";
    if (page === "setup" || document.querySelector(".app-tabs")) return;
    bar = document.createElement("nav");
    bar.className = "app-navigation";
    bar.setAttribute("aria-label", "App navigation");
    const sections = [
      {label: "Today", page: "index", href: "index.html"},
      {label: "Food", page: "food", href: "food.html"},
      {label: "Move", page: "move", href: "move.html"},
      {label: "Progress", page: "progress", href: "progress.html"},
    ];
    for (const section of sections) {
      const link = document.createElement("a");
      link.href = section.href;
      link.textContent = section.label;
      if (page === section.page || (section.page === "progress" && page === "performance")) {
        link.setAttribute("aria-current", "page");
      }
      bar.append(link);
    }
    document.body.append(bar);
    const menu = document.querySelector(".mg");
    if (menu) {
      legal = document.createElement("div");
      legal.innerHTML = '<h3>Policies</h3>' + state.websiteLink +
        '<a href="privacy-policy.html">Privacy policy</a>' +
        '<a href="terms-and-conditions.html">Terms and conditions</a>' +
        '<a href="cancellation-and-refund.html">Cancellation and refunds</a>';
      menu.append(legal);
    }
  }

  let initialized = false;
  function update() {
    if (websiteRequested || (!installed && wideBrowser.matches)) clearShortcut();
    const active = !websiteRequested && (installed || shortcut);
    if (active !== state.active) {
      state.active = active;
      if (active) {
        document.documentElement.dataset.shell = "app";
        if (!initialized) {
          initialized = true;
          addNavigation();
        }
      } else delete document.documentElement.dataset.shell;
      if (bar) bar.hidden = !active;
      if (legal) legal.hidden = !active;
      window.dispatchEvent(new Event("lp-shell-changed"));
    }
  }
  update();
  if (!installed && shortcut) wideBrowser.addEventListener("change", update);
  return state;
})();

const $=i=>document.getElementById(i)||Object.assign(document.createElement("div"),{value:""}),C=2*Math.PI*74;
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ld=k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LB=2.20462,rd1=x=>Math.round(x*10)/10,lbs=k=>Math.round(k*LB),sg=x=>(x>0?"+":"")+x;
const ftin=c=>{const t=Math.round(c/2.54);return Math.floor(t/12)+" ft "+(t%12)+" in"};
const imp=()=>S.units==="imperial";
const fH=c=>imp()?ftin(c)+" ("+Math.round(c)+" cm)":Math.round(c)+" cm ("+ftin(c)+")";
const fK=k=>imp()?lbs(k)+" lb ("+rd1(k)+" kg)":rd1(k)+" kg ("+lbs(k)+" lb)";
const fP=p=>imp()?rd1(p*LB)+" lb ("+rd1(p)+" kg)":rd1(p)+" kg ("+rd1(p*LB)+" lb)";
const fD=d=>imp()?sg(rd1(d*LB))+" lb ("+sg(rd1(d))+" kg)":sg(rd1(d))+" kg ("+sg(rd1(d*LB))+" lb)";
const fCm=c=>imp()?Math.round(c/2.54)+" in ("+Math.round(c)+" cm)":Math.round(c)+" cm ("+Math.round(c/2.54)+" in)";
const fL=l=>l.toFixed(1)+" litres ("+Math.round(l*33.814)+" fl oz)";
const fS=s=>s.replace(/\((\d+) ml\)/g,(m,n)=>"("+n+" ml, "+(n/29.57).toFixed(1)+" fl oz)").replace(/(\d+) g\b/g,(m,n)=>m+" ("+(n/28.35).toFixed(1)+" oz)");
function birthDateAge(value, today = new Date()) {
  if (!value) return NaN;
  const [year, month, day] = value.split("-").map(Number);
  const birthdayPassed = today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - Number(!birthdayPassed);
}

let lastU = null;
const calculatorMeasurements = [
  ["ht", "Height", 140, 200, fH],
  ["wt", "Current weight", 40, 150, fK],
  ["gw", "Goal weight", 35, 150, fK],
];

function buildSliders() {
  lastU = S.units;
  for (const [key, label, min, max] of calculatorMeasurements) {
    const container = document.getElementById("sl_" + key);
    if (!container) continue;
    const feetAndInches = key === "ht" && imp();
    const unit = key === "ht" ? "cm" : imp() ? "lb" : "kg";
    const input = (title, id, low, high, step = "any") =>
      `<label>${title}<input id="${id}" type="number" inputmode="${step === "1" ? "numeric" : "decimal"}" min="${low}" max="${high}" step="${step}" required></label>`;
    const bounds = factor => [min, max].map(limit => Math.round(limit * factor * 100) / 100);
    container.innerHTML = `<fieldset class="sl calc-measurement"><legend>${label}</legend>
      <div class="calc-measurement-inputs">${feetAndInches
        ? input("Feet", "s_ht", 4, 6, "1") + input("Inches", "s_ht_in", 0, 11.999)
        : input(unit, "s_" + key, ...bounds(unit === "lb" ? LB : 1))}
      </div><output id="o_${key}"></output></fieldset>`;
    const fields = [...container.querySelectorAll("input")];
    container.oninput = () => {
      const [first, second] = fields.map(field => field.valueAsNumber);
      const last = fields.at(-1);
      last.setCustomValidity("");
      if (fields.some(field => !field.validity.valid)) return;
      const converted = feetAndInches ? (first * 12 + second) * 2.54 : unit === "lb" ? first / LB : first;
      const value = Math.round(converted * 100) / 100;
      if (value < min || value > max) {
        last.setCustomValidity(`Enter a height between ${min} and ${max} cm.`);
        return;
      }
      S[key] = value;
      render();
    };
  }
  const pace = document.getElementById("sl_pace");
  if (!pace) return;
  pace.innerHTML = `<div class="sl"><div class="t"><label for="s_pace">Change per week</label><b id="o_pace"></b></div>
    <input type="range" id="s_pace" min="${imp() ? .5 : .25}" max="${imp() ? 2 : 1}" step="${imp() ? .5 : .25}"></div>`;
  $("s_pace").oninput = event => {
    S.pace = event.target.valueAsNumber / (imp() ? LB : 1);
    render();
  };
}

function renderCalculatorMeasurements() {
  const age = document.getElementById("calc-age");
  if (!age) return;
  age.textContent = `Age used for the estimate: ${S.age} years.`;
  for (const [key, , , , format] of calculatorMeasurements) {
    const container = document.getElementById("sl_" + key);
    const input = $("s_" + key);
    const inches = document.getElementById("s_ht_in");
    if (!container.contains(document.activeElement)) {
      if (key === "ht" && inches) {
        const totalInches = Number((S.ht / 2.54).toFixed(3));
        input.value = Math.floor(totalInches / 12);
        inches.value = Number((totalInches % 12).toFixed(3));
      } else {
        input.value = Number((S[key] * (key !== "ht" && imp() ? LB : 1)).toFixed(2));
      }
    }
    $("o_" + key).textContent = format(S[key]);
  }
  const maintain = S.goal === "maintain";
  $("sl_gw").hidden = maintain;
  $("sl_pace").hidden = maintain;
  $("s_pace").value = S.pace * (imp() ? LB : 1);
  $("o_pace").textContent = fP(S.pace);
  document.querySelector('label[for="s_pace"]').textContent =
    S.goal === "gain" ? "Weight gain per week" : "Weight loss per week";
}

let S=Object.assign({units:"metric",sex:"f",age:30,ht:165,wt:75,gw:65,act:1.375,pace:0.5,style:"bal",goal:"lose"},ld("lp2_s")||{});
const today=new Date().toDateString();
let D=ld("lp2_d");if(!D||D.d!==today)D={d:today,log:[],water:0,hab:[]};
const dkey=()=>new Date().toLocaleDateString("en-CA");
let initialRender=true;
const save=()=>{if(initialRender)return;sv("lp2_s",S);sv("lp2_d",D);try{const t=D.log.reduce((a,x)=>{a.k+=x.k*x.q;a.p+=x.p*x.q;a.c+=x.c*x.q;a.f+=x.f*x.q;return a},{k:0,p:0,c:0,f:0}),H=ld("lp2_h")||{};
if(D.log.length||D.water||(D.wk||[]).length||D.hab.length){H[dkey()]={k:Math.round(t.k),p:Math.round(t.p),c:Math.round(t.c),f:Math.round(t.f),w:D.water,wk:(D.wk||[]).length,b:D.burn||0,h:D.hab.length,t:(cur&&cur.k)||0}}
const ks=Object.keys(H).sort();while(ks.length>400)delete H[ks.shift()];sv("lp2_h",H);
const sig=JSON.stringify([S,D,H]);if(localStorage.getItem("lp2_sig")===sig)return;localStorage.setItem("lp2_sig",sig);localStorage.setItem("lp2_u",String(Date.now()));window.dispatchEvent(new Event("lp-saved"))}catch(e){}};
const DB={b:[["Roti / chapati","1 medium",100,3,18,2],["Plain paratha","1",200,4,28,8],["Aloo paratha","1",290,6,40,12],["Naan","1",260,8,45,5],["Puri","1",110,2,13,5],["White rice","1 cup cooked",205,4,45,0],["Brown rice","1 cup cooked",215,5,45,2],["Jeera rice","1 cup",240,4,44,5],["Veg pulao","1 cup",250,5,42,7],["Chicken biryani","1 plate",480,24,55,17],["Veg biryani","1 plate",400,9,62,13],["Curd rice","1 cup",220,6,35,6],["White bread","1 slice",75,2,14,1],["Brown bread","1 slice",70,3,12,1]],d:[["Dal","1 bowl",150,9,22,3],["Rajma","1 bowl",210,11,32,4],["Chole","1 bowl",250,11,36,7],["Sambar","1 bowl",120,6,18,3],["Paneer butter masala","1 bowl",380,14,10,32],["Palak paneer","1 bowl",280,14,9,21],["Mixed veg curry","1 bowl",140,4,16,7],["Aloo gobi","1 bowl",150,3,18,7],["Bhindi fry","1 bowl",120,3,10,8],["Chicken curry","1 bowl",250,24,6,14],["Butter chicken","1 bowl",380,26,10,26],["Fish curry","1 bowl",220,22,5,12],["Egg curry","2 eggs",230,13,6,17],["Grilled chicken breast","100 g",165,31,0,4],["Tandoori chicken","2 pieces",260,30,4,13],["Tofu","100 g",76,8,2,5],["Soya chunks","30 g dry",100,16,6,0],["Moong dal chilla","1",120,7,15,3]],t:[["Idli","2 pieces",120,4,24,0],["Plain dosa","1",130,3,22,3],["Masala dosa","1",290,6,42,11],["Upma","1 bowl",230,5,35,8],["Poha","1 plate",250,5,45,6],["Oats porridge with milk","1 bowl",180,8,28,4],["Medu vada","1",150,5,15,8],["Uttapam","1",200,6,32,5],["Besan chilla","1",130,6,14,5],["Boiled egg","1",78,6,1,5],["Omelette","2 eggs",190,13,1,15]],n:[["Samosa","1",260,4,28,15],["Pakora","4 pieces",200,5,18,12],["Vada pav","1",290,7,40,11],["Pav bhaji","1 plate",400,9,58,15],["Pani puri","6 pieces",200,3,32,7],["Bhel puri","1 plate",250,6,40,8],["Veg sandwich","1",250,7,35,9],["Pizza","1 slice",270,11,33,10],["Veg burger","1",350,10,45,15],["French fries","medium",365,4,48,17],["Instant noodles","1 pack",350,8,50,13],["Roasted makhana","30 g",100,3,20,1],["Roasted chana","30 g",110,6,17,2],["Popcorn, plain","1 bowl",60,2,12,1],["Almonds","10",70,3,2,6],["Peanuts","30 g",170,8,5,14],["Cashews","10",90,3,5,7],["Marie biscuit","1",35,1,6,1],["Potato chips","small pack",150,2,15,10]],f:[["Banana","1 medium",105,1,27,0],["Apple","1 medium",95,1,25,0],["Orange","1",62,1,15,0],["Mango","1 cup sliced",100,1,25,1],["Papaya","1 cup",55,1,14,0],["Grapes","1 cup",105,1,27,0],["Watermelon","1 cup",46,1,12,0],["Pomegranate","1 cup seeds",145,3,32,2],["Guava","1 medium",55,2,12,1],["Cucumber salad","1 bowl",30,1,6,0],["Mixed veg salad","1 bowl",50,2,10,1]],m:[["Milk, full fat","1 glass",160,8,12,9],["Milk, toned","1 glass",120,8,12,4],["Curd","1 bowl",100,6,8,4],["Paneer","50 g",130,9,2,10],["Buttermilk","1 glass",40,2,5,1],["Cheese slice","1",60,3,1,5],["Ghee","1 tsp",45,0,0,5],["Butter","1 tsp",36,0,0,4],["Whey protein","1 scoop",120,24,3,2]],s:[["Gulab jamun","1",150,2,22,6],["Jalebi","1 piece",150,1,28,5],["Rasgulla","1",125,3,28,1],["Kheer","1 bowl",250,6,38,8],["Besan ladoo","1",190,3,22,10],["Suji halwa","1 bowl",300,4,40,14],["Ice cream","1 scoop",140,2,16,7],["Dark chocolate","2 squares",110,1,12,7],["Sugar","1 tsp",16,0,4,0]],k:[["Tea with milk and sugar","1 cup",70,2,10,2],["Black coffee","1 cup",5,0,1,0],["Coffee with milk and sugar","1 cup",80,2,11,3],["Coconut water","1 glass",45,1,10,0],["Orange juice","1 glass",110,2,26,1],["Cola","1 can",140,0,35,0],["Sweet lassi","1 glass",230,6,35,7],["Sugarcane juice","1 glass",180,0,45,0],["Beer","1 bottle",150,1,13,0],["Wine","1 glass",125,0,4,0],["Whisky","1 peg (30 ml)",70,0,0,0]]};
const CATS=[["all","All"],["b","Breads & rice"],["d","Curries & protein"],["t","Breakfast"],["n","Snacks"],["f","Fruit & veg"],["m","Dairy & eggs"],["s","Sweets"],["k","Drinks"]];
const ALL=[];Object.keys(DB).forEach(g=>DB[g].forEach(r=>ALL.push({n:r[0],s:r[1],k:r[2],p:r[3],c:r[4],f:r[5],g:g})));
let cat="all";
const SEG={units:[["metric","Metric: cm, kg"],["imperial","Imperial: ft, lb"]],goal:[["lose","Lose weight"],["maintain","Maintain (TDEE)"],["gain","Gain weight"]],sex:[["f","Female"],["m","Male"]],act:[[1.2,"Desk-bound"],[1.375,"Light"],[1.55,"Moderate"],[1.725,"Very active"]],style:[["bal","Balanced"],["hp","High protein"],["lc","Lower carb"]]};
const HAB=["Hit my protein target","Walk for 20 minutes","Drink 8 glasses of water","Eat a vegetable at 2 meals","Sleep 7 hours tonight"];
const MAC={p:{n:"Protein",k:4,col:"var(--p)",why:"Protects muscle while you lose fat and keeps hunger low.",src:"Eggs, dal, paneer, curd, chicken, fish, tofu, soya",max:200},c:{n:"Carbs",k:4,col:"var(--c)",why:"Your body’s main fuel. Pick slow carbs with fibre so energy stays steady.",src:"Oats, millets, whole wheat roti, fruit, vegetables, pulses",max:400},f:{n:"Fat",k:9,col:"var(--f)",why:"Needed for hormones and vitamins, but packed with calories. A little goes far.",src:"Nuts, seeds, olive or mustard oil, avocado, ghee in small amounts",max:120}};
let tab="p",cur={};

function calc(goal=S.goal){const b=10*S.wt+6.25*S.ht-5*S.age+(S.sex==="m"?5:-161),tdee=Math.round(b*S.act),floor=S.sex==="m"?1500:1200;
const dd=goal==="maintain"?0:Math.round(S.pace*1100)*(goal==="gain"?-1:1);let k=tdee-dd,hit=false;if(k<floor){k=floor;hit=true}
const proteinPerKg=S.style==="hp"?2:S.style==="lc"?1.8:1.6;
const fatShare=S.style==="lc"?.35:.27;
const f=Math.round(k*fatShare/9);
const availableCalories=k-f*9;
const p=Math.min(Math.round(proteinPerKg*S.wt),Math.floor(availableCalories/4));
const c=Math.floor((availableCalories-p*4)/4);
return{tdee,bmr:Math.round(b),k,hit,floor,def:tdee-k,p,c,f}}
function tween(el,to){const from=+el.dataset.v||0;el.dataset.v=to;const t0=performance.now();
(function s(t){const x=Math.min(1,(t-t0)/500),e=1-Math.pow(1-x,3);el.textContent=Math.round(from+(to-from)*e).toLocaleString();if(x<1)requestAnimationFrame(s)})(t0)}
function arc(id,s,l){const e=$(id);e.style.strokeDasharray=Math.max(0,l*C-4)+" "+C;e.style.strokeDashoffset=-s*C}
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),1700)}

function buildControls(){
buildSliders();
const date = document.getElementById("calc-birth-date");
if (date) {
  date.required = !(S.onboarding === "complete" || S.done);
  date.oninput = () => {
    const age = birthDateAge(date.value);
    date.setCustomValidity(date.value && !(age >= 18 && age <= 80)
      ? "Enter a date of birth for someone aged 18 to 80." : "");
    if (date.value && date.validity.valid) {
      S.age = age;
      render();
    }
  };
}
Object.keys(SEG).forEach(k=>{$("seg_"+k).innerHTML=SEG[k].map(o=>`<button data-v="${o[0]}">${o[1]}</button>`).join("");
$("seg_"+k).addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S[k]=k==="act"?+b.dataset.v:b.dataset.v;render()})})}

function render(){
if(S.units!==lastU)buildSliders();
renderCalculatorMeasurements();
Object.keys(SEG).forEach(k=>[...$("seg_"+k).children].forEach(b=>b.classList.toggle("on",b.dataset.v==String(S[k]))));
cur=calc();const d=cur;
tween($("kc"),d.k);tween($("gp"),d.p);tween($("gc"),d.c);tween($("gf"),d.f);
arc("ap",0,d.p*4/d.k);arc("ac",d.p*4/d.k,d.c*4/d.k);arc("af",(d.p*4+d.c*4)/d.k,d.f*9/d.k);
$("sub").innerHTML="<b>Your TDEE: "+d.tdee.toLocaleString()+" kcal a day.</b> This is everything you burn, including activity. Resting BMR: "+d.bmr.toLocaleString()+" kcal. "+(d.def===0?"Your target matches your estimated TDEE.":"This plan is "+Math.abs(d.def)+" kcal "+(d.def>0?"below":"above")+" your TDEE.");
$("fl").innerHTML=d.hit?'<div class="warn">We held your target at '+d.floor+' kcal, the lowest level generally considered safe without a doctor. Slow your pace or add activity.</div>':"";
timeline(d);renderDay();macroTab();renderMove();renderHealth();renderPlan();save()}

function timeline(d) {
  const goal = S.goal;
  const gaining = goal === "gain";
  const weightChange = gaining ? S.gw - S.wt : S.wt - S.gw;
  const calorieChange = gaining ? -d.def : d.def;
  const milestones = $("ms");
  const description = $("tl");
  let message = "";
  if (goal === "maintain") {
    message = d.def === 0
      ? "Maintenance mode: eat around your TDEE to hold your current weight."
      : "Your calorie target is above your estimated TDEE, so a maintenance timeline isn’t available.";
  } else if (weightChange <= 0) {
    message = "Set a goal weight " + (gaining ? "above" : "below") + " your current weight to see your timeline.";
  } else if (calorieChange <= 0) {
    message = "Your calorie target does not support this weight goal, so there’s no timeline to show.";
  }

  if (message) {
    description.textContent = message;
    ["line", "area"].forEach(id => $(id).setAttribute("d", ""));
    $("d0").setAttribute("cx", -20);
    $("d1").setAttribute("cx", -20);
    milestones.innerHTML = "";
    return;
  }

  const pace = calorieChange / 1100;
  const weeks = Math.ceil(weightChange / pace);
  const date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  const dateLabel = date.toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric"});
  const path = gaining ? "M12,86 C110,80 190,30 288,14" : "M12,14 C110,20 190,70 288,86";
  $("line").setAttribute("d", path);
  $("area").setAttribute("d", path + " L288,100 L12,100Z");
  $("d0").setAttribute("cx", 12);
  $("d0").setAttribute("cy", gaining ? 86 : 14);
  $("d1").setAttribute("cx", 288);
  $("d1").setAttribute("cy", gaining ? 14 : 86);
  const paceLabel = pace < 0.05 ? "less than 0.05 kg (0.11 lb)" : "about " + fP(pace);
  description.textContent = fK(weightChange) + " to " + (gaining ? "gain" : "lose") +
    ". At " + paceLabel + " a week, that is roughly " + weeks + " weeks, around " + dateLabel + ".";
  milestones.innerHTML = [.25,.5,.75,1].map(fraction =>
    "<span>Week " + Math.ceil(weeks * fraction) + ": " +
    fK(S.wt + (gaining ? weightChange : -weightChange) * fraction) + "</span>").join("");
}

const foodGrams=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
const foodMacros=[["Protein","p"],["Carbs","c"],["Fat","f"]];
const portionNumber=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
function servingMeasure(description){
  const match=description.match(/(?:^|\s|\()(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
  return match&&Number(match[1])>0?{amount:Number(match[1]),unit:match[2].toLowerCase()}:null;
}
function toServings(amount,unit,measure){
  if(!Number.isFinite(amount)||amount<0.01)return NaN;
  if(unit==="servings")return amount;
  return measure?.unit===unit?amount/measure.amount:NaN;
}
function favoriteMeasure(name,item){
  const stored=item.measure;
  if(Number.isFinite(stored?.amount)&&stored.amount>0&&["g","ml"].includes(stored.unit))return stored;
  return servingMeasure(ALL.find(food=>food.n+" ("+fS(food.s)+")"===name)?.s||"");
}

const tot=()=>D.log.reduce((t,x)=>{t.k+=x.k*x.q;t.p+=x.p*x.q;t.c+=x.c*x.q;t.f+=x.f*x.q;return t},{k:0,p:0,c:0,f:0});
function renderDay(){
$("list").innerHTML=D.log.map((x,i)=>`<div class="item"><span>${esc(x.n)}<br><span class="small" style="color:var(--mut)">${Math.round(x.k)} kcal per serving${x.measure?" · "+portionNumber.format(x.q*x.measure.amount)+" "+esc(x.measure.unit):""}${x.butterPerServing?" · "+butterFormat.format(x.butterPerServing*x.q)+" g added butter":""}</span><span class="food-item-macros">${foodMacros.map(([label,key])=>`<span>${label} ${foodGrams.format(x[key]*x.q)} g</span>`).join("")}</span></span><span class="qty"><button aria-label="Fewer ${esc(x.n)}" data-a="-" data-i="${i}">−</button><b>${portionNumber.format(x.q)}</b><button aria-label="More ${esc(x.n)}" data-a="+" data-i="${i}">+</button></span><b>${Math.round(x.k*x.q)}</b></div>`).join("");
$("none").hidden=D.log.length>0;
const t=tot(),d=cur,exb=D.burn||0,rem=d.k-t.k+exb,fr=Math.min(1,t.k/(d.k+exb));$("bn").textContent=exb?"Exercise added today: "+exb+" kcal.":"These are rough estimates, so many people only eat back about half of what they burn.";renderWk();
arc("lr",0,fr);$("lr").style.stroke=rem<0?"var(--p)":"var(--brand)";
$("left").textContent=Math.abs(Math.round(rem)).toLocaleString();$("leftl").textContent=rem<0?"kcal over":"kcal left";
$("prog").innerHTML=[["Protein","p",d.p,"var(--p)"],["Carbs","c",d.c,"var(--c)"],["Fat","f",d.f,"var(--f)"]].map(m=>`<div class="row"><div class="top"><span>${m[0]}</span><span><b>${Math.round(t[m[1]])}</b> / ${m[2]} g</span></div><div class="bar"><i style="width:${m[2] ? Math.min(100,t[m[1]]/m[2]*100) : 0}%;background:${m[3]}"></i></div></div>`).join("");
$("water").innerHTML=Array.from({length:8},(_,i)=>{
  const filled=i<D.water;
  return `<button class="${filled?"on":""}" data-w="${i+1}" aria-label="Glass ${i+1}" aria-pressed="${filled}"><span aria-hidden="true"></span></button>`;
}).join("");
$("wn").textContent=D.water+" of 8 glasses"+(D.water>=8?". Well done!":"");
$("hab").innerHTML=HAB.map((h,i)=>`<label class="${D.hab.includes(i)?"done":""}"><input type="checkbox" data-h="${i}" ${D.hab.includes(i)?"checked":""}>${h}</label>`).join("");
$("hn").textContent=D.hab.length+" of "+HAB.length+" done today"+(D.hab.length===HAB.length?". Great day!":"");
save();window.dispatchEvent(new Event("lp-render"))}
// USDA FoodData Central, butter (FDC 173410), per gram.
const BUTTER_PER_GRAM={k:7.17,p:0.0085,c:0.0006,f:0.8111};
const butterFormat=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});

function addItem(n,k,p,c,f,quantity,butterGrams=0,measure=null){
  if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(butterGrams)||butterGrams<0)return false;

  const butterPerServing=butterGrams/quantity;
  const name=butterGrams?n+" + butter":n;
  const calories=k+BUTTER_PER_GRAM.k*butterPerServing;
  const protein=p+BUTTER_PER_GRAM.p*butterPerServing;
  const carbs=c+BUTTER_PER_GRAM.c*butterPerServing;
  const fat=f+BUTTER_PER_GRAM.f*butterPerServing;
  const entry=D.log.find(x=>x.n===name&&x.k===calories&&x.p===protein&&x.c===carbs&&x.f===fat
    &&(x.butterPerServing||0)===butterPerServing);
  const total=Number(((entry?.q||0)+quantity).toPrecision(15));
  if(!Number.isFinite(total)||![calories,protein,carbs,fat].every(value=>Number.isFinite(value*total))){
    toast("Enter a smaller serving or butter amount");
    return false;
  }
  bumpFav(n,k,p,c,f,measure);
  if(entry){
    entry.q=total;
    if(measure)entry.measure=measure;
  }else D.log.push({n:name,k:calories,p:protein,c:carbs,f:fat,q:quantity,...(butterGrams?{butterPerServing}:{}),...(measure?{measure}:{})});
  const amount=measure?portionNumber.format(quantity*measure.amount)+" "+measure.unit:portionNumber.format(quantity)+(quantity===1?" serving":" servings");
  toast("Added "+amount+" of "+name+", "+Math.round(calories*quantity)+" kcal");
  renderDay();
  return true;
}
function servingControls(name,measure){
  const label=measure?"Amount":"Servings";
  const input=`<label>${label} <input type="number" name="servings" aria-label="${label} of ${esc(name)}" min="0.01" step="any" inputmode="decimal" value="1" required></label>`;
  return `<div class="food-quantity">${measure?`<div class="food-measure">${input}<label>Unit <select name="portion-unit" data-serving-amount="${measure.amount}" aria-label="Unit for ${esc(name)}"><option value="servings">Servings</option><option value="${measure.unit}">${measure.unit}</option></select></label></div>`:input}<button class="add" type="submit" aria-label="Add ${esc(name)}">Add</button>
    <details class="food-butter"><summary>Added butter?</summary><label>Extra butter for this entry (g) <input type="number" name="butter" disabled aria-label="Extra butter for ${esc(name)} (g)" min="0.01" step="any" inputmode="decimal"></label><small>Count only extra butter beyond what is already in the dish.</small></details></div>`;
}
function logFoodForm(form,n,k,p,c,f,measure=null,unit=form.elements["portion-unit"]?.value||"servings"){
  const butter=form.elements.butter;
  const butterGrams=butter.closest("details").open?butter.valueAsNumber:0;
  if(butter.closest("details").open&&(!Number.isFinite(butterGrams)||butterGrams<0.01)){
    toast("Enter the extra butter in grams");
    butter.focus();
    return false;
  }
  const before=tot();
  const quantity=toServings(form.elements.servings.valueAsNumber,unit,measure);
  if(!addItem(n,k,p,c,f,quantity,butterGrams,measure))return false;
  form.reset();
  if(form.elements.reference)showCustomFoodBasis(form);
  butter.closest("details").open=false;
  showFoodLogCheck(before);
  return true;
}

function foodLogCheck(caloriesBefore,caloriesAfter,target){
  if(!Number.isFinite(target)||target<=0)return null;
  const entry=caloriesAfter-caloriesBefore;
  const balance=Math.round(target-caloriesAfter);
  const largeEntry=entry>=target/2;
  const justWentOver=Math.round(target-caloriesBefore)>=0&&balance<0;
  if(!largeEntry&&!justWentOver)return null;
  return {entry:Math.round(entry),balance};
}

function showFoodLogCheck(before){
  const dialog=document.getElementById("food-log-check");
  const hasPlan=S.onboarding==="complete"||(S.onboarding===undefined&&S.done);
  if(!dialog||dialog.open||!hasPlan)return;
  const after=tot();
  const result=foodLogCheck(before.k,after.k,cur.k+(D.burn||0));
  if(!result)return;
  $("food-log-check-entry").textContent="You logged about "+result.entry.toLocaleString()+" kcal.";
  const balance=Math.abs(result.balance).toLocaleString();
  $("food-log-check-balance").textContent=result.balance<0
    ?"Today’s log is about "+balance+" kcal above your target."
    :result.balance>0?"You have about "+balance+" kcal left in today’s target.":"Today’s log is at your estimated target.";
  $("food-log-check-macros").innerHTML=foodMacros.map(([label,key])=>{
    const added=foodGrams.format(Math.max(0,after[key]-before[key]));
    return `<tr><th scope="row">${label}</th><td>${added} g</td><td>${foodGrams.format(after[key])} g</td><td>${foodGrams.format(cur[key])} g</td></tr>`;
  }).join("");
  dialog.showModal();
}

document.addEventListener("toggle",event=>{
  const details=event.target;
  if(details.matches(".food-butter"))details.querySelector("input").disabled=!details.open;
},true);

function macroTab(){const m=MAC[tab],g=Math.min(m.max,cur[tab]||0);
$("tabs").innerHTML=Object.keys(MAC).map(k=>`<button role="tab" class="${k===tab?"on":""}" data-t="${k}" style="${k===tab?"background:"+MAC[k].col:""}">${MAC[k].n}</button>`).join("");
const gre=document.getElementById("gr"),keep=gre?gre.value:g;
$("mc").innerHTML=`<div><h3>${m.n}: ${m.k} kcal per gram</h3><p>${m.why}</p><p class="small" style="color:var(--mut)">Good sources: ${m.src}.</p><p>Your daily target: <b>${cur[tab]} g</b>, about ${Math.round(cur[tab]*m.k/cur.k*100)}% of your calories.</p></div><div><div class="small" style="color:var(--mut)">Try it: drag to pick grams</div><input type="range" id="gr" min="0" max="${m.max}" value="${keep}" style="margin:8px 0"><div class="big"><span id="gk">${Math.round(keep*m.k)}</span> <span style="font-size:1.1rem">kcal</span></div><div class="small" style="color:var(--mut)"><span id="gg">${keep}</span> g × ${m.k} kcal</div></div>`;
$("gr").addEventListener("input",e=>{$("gg").textContent=e.target.value;$("gk").textContent=Math.round(e.target.value*m.k)})}

function findFoods(query,category="all"){
  const q=query.toLowerCase().trim();
  return ALL.map((food,index)=>[food,index]).filter(([food])=>
    (category==="all"||food.g===category)&&(!q||(food.n+" "+food.s).toLowerCase().includes(q)));
}
function foodList(){const r=findFoods($("fs").value,cat);
$("flist").innerHTML=r.length?r.map(x=>{const f=x[0];return `<div class="fr"><div><b>${f.n}</b><br><span class="small" style="color:var(--mut)">${fS(f.s)} · protein ${f.p} g · carbs ${f.c} g · fat ${f.f} g</span></div><b>${f.k} kcal</b><form class="food-entry" data-food="${x[1]}">${servingControls(f.n,servingMeasure(f.s))}</form></div>`}).join(""):'<p class="small" style="margin:12px 0">No match. Try another word, or add your own food below.</p>'}
$("cats").innerHTML=CATS.map(c=>`<button data-c="${c[0]}" class="${c[0]==="all"?"on":""}">${c[1]}</button>`).join("");
const categories = $("cats");
const phoneCategory = document.createElement("label");
phoneCategory.className = "phone-food-category";
phoneCategory.textContent = "Category";
const categorySelect = document.createElement("select");
categorySelect.append(...CATS.map(([key, label]) => new Option(label, key)));
phoneCategory.append(categorySelect);
categories.after(phoneCategory);
function selectCategory(key) {
  cat = key;
  categorySelect.value = key;
  for (const chip of categories.children) {
    chip.classList.toggle("on", chip.dataset.c === key);
  }
  foodList();
}
categories.addEventListener("click", event => {
  const chip = event.target.closest("button");
  if (chip) selectCategory(chip.dataset.c);
});
categorySelect.addEventListener("change", () => selectCategory(categorySelect.value));
$("fs").addEventListener("input",foodList);
$("flist").addEventListener("submit",e=>{
  e.preventDefault();
  const form=e.target,f=ALL[Number(form.dataset.food)];
  logFoodForm(form,f.n+" ("+fS(f.s)+")",f.k,f.p,f.c,f.f,servingMeasure(f.s));
});
const foodSearch=document.getElementById("fs");
if(foodSearch)foodSearch.value=(new URLSearchParams(location.search).get("q")||"").slice(0,80).trim();
foodList();

const homeFoodSearch=document.getElementById("home-food-search");
if(homeFoodSearch){
  const query=document.getElementById("home-food-query");
  const result=document.getElementById("home-food-result");
  function showHomeFood(){
    const value=query.value.trim();
    const matches=findFoods(value||"roti");
    const [food]=matches.find(([item])=>item.n.toLowerCase().startsWith((value||"roti").toLowerCase()))||matches[0]||[];
    if(!food){
      result.innerHTML='<p>No matching food in the list. Try another name or <a href="food.html">add a custom item in the food log</a>.</p>';
      return;
    }
    const link="food.html?"+new URLSearchParams({q:value||"roti"});
    result.innerHTML=`<div class="home-food-nutrition"><p class="home-sample-label">${value?"Food estimate":"Example food estimate"}</p><strong>${esc(food.n)}</strong><span>${esc(fS(food.s))}</span></div>
      <dl><div><dt>Calories</dt><dd>${food.k} kcal</dd></div><div><dt>Protein</dt><dd>${food.p} g</dd></div><div><dt>Carbs</dt><dd>${food.c} g</dd></div><div><dt>Fat</dt><dd>${food.f} g</dd></div></dl>
      <a class="text-link" href="${esc(link)}">Open food log →</a>`;
  }
  homeFoodSearch.addEventListener("submit",event=>{
    event.preventDefault();
    showHomeFood();
  });
  showHomeFood();
}
$("list").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.i,x=D.log[i];x.q+=b.dataset.a==="+"?.5:-.5;if(x.q<=0)D.log.splice(i,1);renderDay()});
$("water").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const n=+b.dataset.w;D.water=D.water===n?n-1:n;renderDay()});
$("hab").addEventListener("change",e=>{const i=+e.target.dataset.h;D.hab=e.target.checked?D.hab.concat(i):D.hab.filter(x=>x!==i);renderDay()});
$("tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b){tab=b.dataset.t;macroTab()}});
function showCustomFoodBasis(form){
  const unit=form.elements.reference.value;
  const basis=unit==="servings"?"one serving":"100 "+unit;
  $("custom-food-basis").textContent="Enter nutrition for "+basis+".";
  $("custom-food-amount-unit").textContent=unit==="servings"?"Servings":"Amount eaten ("+unit+")";
  form.elements.servings.value=unit==="servings"?"1":"100";
}
$("custom-food").addEventListener("change",event=>{
  if(event.target.name==="reference")showCustomFoodBasis(event.currentTarget);
});
document.addEventListener("change",event=>{
  const select=event.target;
  if(select.name!=="portion-unit")return;
  const amount=select.form.elements.servings;
  if(!Number.isFinite(amount.valueAsNumber))return;
  const base=Number(select.dataset.servingAmount);
  const converted=select.value==="servings"?amount.valueAsNumber/base:amount.valueAsNumber*base;
  amount.value=String(Number(converted.toPrecision(12)));
});
$("custom-food").addEventListener("submit",event=>{
  event.preventDefault();
  const form=event.target;
  const n=$("cn").value.trim(),p=+$("cp").value||0,c=+$("cc").value||0,f=+$("cf").value||0;
  const k=$("ck").value===""?p*4+c*4+f*9:+$("ck").value;
  if(!n||k<=0){toast("Enter a name and calories or macros");return}
  const unit=form.elements.reference.value;
  const measure=unit==="servings"?null:{amount:100,unit};
  logFoodForm(form,measure?n+" (100 "+unit+")":n,k,p,c,f,measure,unit);
});
$("clr").addEventListener("click",()=>{D.log=[];D.burn=0;D.wk=[];renderDay();toast("Cleared today’s food")});
$("tg").addEventListener("click",()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;r.dataset.theme=dark?"light":"dark";sv("lp2_t",r.dataset.theme)});
const th=ld("lp2_t");if(th)document.documentElement.dataset.theme=th;
const ACT=[["Brisk walk",4.3],["Jogging",7],["Running",9.8],["Cycling",7.5],["Yoga",2.5],["Strength training",5],["HIIT",8],["Swimming",7],["Dancing",5.5],["Skipping",11],["Badminton",5.5],["Cricket",4.8]];
let ai=0;
const workoutCalories=(met,minutes)=>Math.round(met*S.wt*minutes/60);
const burnNow=()=>workoutCalories(ACT[ai][1],+$("mins").value);
function logWorkout(name,minutes,met){
  if(!plusExp()&&(D.wk||[]).length>=2){
    toast("Free plan: 2 workouts a day. Unlock more with Plus.");
    location.href="plus.html";
    return false;
  }
  const calories=workoutCalories(met,minutes);
  (D.wk=D.wk||[]).push({a:name,m:minutes,k:calories});
  D.burn=(D.burn||0)+calories;
  toast("Logged "+name+" · "+calories+" estimated kcal");
  renderDay();
  return true;
}
function renderMove(){$("omin").textContent=$("mins").value;$("burn").textContent=burnNow()}
$("acts").innerHTML=ACT.map((a,i)=>`<button data-i="${i}" class="${i===0?"on":""}">${a[0]}</button>`).join("");
const homeActivity=document.getElementById("home-activity");
function selectActivity(index){
  ai=index;
  [...$("acts").children].forEach(button=>button.classList.toggle("on",+button.dataset.i===index));
  if(homeActivity)homeActivity.value=String(index);
  renderMove();
}
$("acts").addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(button)selectActivity(+button.dataset.i);
});
if(homeActivity){
  homeActivity.append(...ACT.map(([activity],index)=>new Option(activity,String(index))));
  homeActivity.onchange=()=>selectActivity(Number(homeActivity.value));
}
$("mins").addEventListener("input",renderMove);
$("addb").addEventListener("click",()=>logWorkout(ACT[ai][0],+$("mins").value,ACT[ai][1]));
function renderWk(){const w=D.wk||[],plus=!!plusExp();$("wl").innerHTML=w.length?w.map((x,i)=>`<div class="fr" style="grid-template-columns:1fr auto auto"><span>${esc(x.a)} <span class="small" style="color:var(--mut)">${x.m} min</span></span><b>${x.k} kcal</b><button data-r="${i}" aria-label="Remove ${esc(x.a)}" style="width:30px;height:30px;border-radius:50%;border:1px solid var(--line);background:var(--bg);padding:0">×</button></div>`).join("")+`<p class="small" style="margin:8px 0 0"><b>${w.length}</b> workout${w.length>1?"s":""} today, <b>${D.burn||0}</b> kcal burned in total.</p>`:"";
$("wcap").textContent=plus?"Plus: log as many workouts as you like.":"Free plan: "+Math.max(0,2-w.length)+" of 2 workouts left today. Plus unlocks unlimited workouts."}
$("wl").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.r,x=D.wk[i];D.burn=Math.max(0,(D.burn||0)-x.k);D.wk.splice(i,1);renderDay()});

const PLANS={veg:[["Breakfast",[["Oats porridge with milk",1],["Banana",1]]],["Mid-morning",[["Roasted chana",1],["Tea with milk and sugar",1]]],["Lunch",[["Roti / chapati",2],["Dal",1],["Mixed veg curry",1],["Curd",1],["Mixed veg salad",1]]],["Evening",[["Almonds",1],["Apple",1]]],["Dinner",[["Palak paneer",1],["Roti / chapati",1],["Cucumber salad",1]]]],nv:[["Breakfast",[["Omelette",1],["Brown bread",2]]],["Lunch",[["White rice",1],["Chicken curry",1],["Mixed veg salad",1],["Curd",1]]],["Evening",[["Banana",1],["Roasted chana",1]]],["Dinner",[["Grilled chicken breast",1],["Roti / chapati",2],["Bhindi fry",1],["Cucumber salad",1]]]]};
let diet="veg",mealItems=[];
let mealData=[];
function addMeal(meal){
  for(const [food,quantity] of meal.items){
    const name=food.n+" ("+fS(food.s)+")";
    const item=D.log.find(entry=>entry.n===name&&entry.k===food.k&&entry.p===food.p&&entry.c===food.c&&entry.f===food.f);
    if(item)item.q=Number((item.q+quantity).toPrecision(15));
    else D.log.push({n:name,k:food.k,p:food.p,c:food.c,f:food.f,q:quantity});
  }
}
function mealPlanningAccess(){
  const trial=window.LPmealTrial;
  return Boolean(plusExp()||(trial?.uid===window.__lpUser?.uid&&trial?.expiresAt>Date.now()));
}
function renderPlan(){const P=PLANS[diet],find=n=>ALL.find(f=>f.n===n),plus=mealPlanningAccess();
const base=P.reduce((s,m)=>s+m[1].reduce((a,i)=>a+find(i[0]).k*i[1],0),0),sc=cur.k/base;
mealData=P.map(m=>{const items=m[1].map(i=>[find(i[0]),Math.max(.5,Math.round(i[1]*sc*2)/2)]);return{n:m[0],items:items,k:items.reduce((s,x)=>s+x[0].k*x[1],0)}});
const tot=mealData.reduce((s,m)=>s+m.k,0),open=D.mealOpen;
const cards=mealData.map((m,i)=>{
const show=plus||open===m.n;
const head=`<h3 style="margin:14px 0 2px">${m.n} <span class="small" style="color:var(--mut);font-weight:500">${Math.round(m.k)} kcal</span></h3>`;
const items=show?m.items.map(x=>`<div class="fr" style="grid-template-columns:1fr auto"><span>${x[0].n} <span class="small" style="color:var(--mut)">(${fS(x[0].s)}) × ${x[1]}</span></span><b>${Math.round(x[0].k*x[1])}</b></div>`).join(""):"";
const action=show
  ? `<p style="margin:8px 0 0"><button class="add" data-a="${i}" style="padding:7px 16px">Add ${m.n.toLowerCase()} to my log</button></p>`
  : `<p style="margin:4px 0 8px"><button class="add" data-o="${i}" style="padding:7px 16px">${open?"🔒 Plus":"Show this meal"}</button></p>`;
return `<div class="meal-plan-item">${head}${items}${action}</div>`;
}).join("");
$("mp").innerHTML=`<div class="meal-plan-items">${cards}</div>`
+(plus?`<p style="margin:16px 0 0"><b>About ${Math.round(tot)} kcal</b> for the day against your target of ${cur.k}. <button class="add" id="addplan" style="margin-left:8px">Add whole day to my log</button></p>`:`<p class="small" style="color:var(--mut);margin:14px 0 0">Free plan: 1 meal a day. Plus shows your whole day of meals (about ${Math.round(tot)} kcal) and adds it to your log in one tap. <a href="plus.html">See plans</a></p>`)}
$("mp").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const plus=mealPlanningAccess();
if(b.id==="addplan"&&plus){mealData.forEach(addMeal);toast("Added a full day to your log");renderDay();return}
if(b.dataset.o!==undefined){if(!plus&&D.mealOpen){toast("Free plan: 1 meal a day. Unlock all meals with Plus.");location.href="plus.html";return}D.mealOpen=mealData[+b.dataset.o].n;renderPlan();save();return}
if(b.dataset.a!==undefined){const m=mealData[+b.dataset.a];if(!plus&&D.mealOpen!==m.n)return;addMeal(m);toast("Added "+m.n.toLowerCase()+" to your log");renderDay()}});
$("dietseg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;diet=b.dataset.v;[...$("dietseg").children].forEach(x=>x.classList.toggle("on",x===b));renderPlan()});

function renderHealth(){const h=S.ht/100,b=S.wt/(h*h),pos=Math.min(100,Math.max(0,(b-15)/20*100)),cat=b<18.5?"Underweight":b<23?"Healthy range":b<25?"Overweight":"Obese range";
const rg=(a,b)=>imp()?lbs(a)+" to "+lbs(b)+" lb ("+Math.round(a)+" to "+Math.round(b)+" kg)":Math.round(a)+" to "+Math.round(b)+" kg ("+lbs(a)+" to "+lbs(b)+" lb)";
const rows=[["Your height",fH(S.ht)],["Your weight",fK(S.wt)],["Healthy weight for your height",rg(18.5*h*h,22.9*h*h)],["Water target",fL(S.wt*.035)+" a day"],["Daily steps","8,000 or more"],["Sleep","7 to 9 hours"],["Waist","under "+fCm(S.ht/2)]];
$("hc").innerHTML=`<div class="big">${b.toFixed(1)}</div><div style="font-weight:700;margin-bottom:10px">BMI: ${cat}</div><div style="display:flex;height:12px;border-radius:6px;overflow:hidden"><i style="width:17.5%;background:var(--f)"></i><i style="width:22.5%;background:var(--brand)"></i><i style="width:10%;background:var(--c)"></i><i style="width:50%;background:var(--p)"></i></div><div style="position:relative;height:18px"><span style="position:absolute;left:${pos}%;transform:translateX(-50%)" aria-hidden="true">▲</span></div>`+rows.map(r=>`<div class="fr" style="grid-template-columns:1fr auto"><span>${r[0]}</span><b>${r[1]}</b></div>`).join("")+`<p class="small" style="color:var(--mut);margin:10px 0 0">BMI is a rough guide and cannot see muscle. Cut-offs follow Asia-Pacific guidance used in India. The general WHO healthy range goes up to 24.9.</p>`}

let W=ld("lp2_w")||[];
function weightTrend(entries, end){
  const days = new Map();
  for(const {d,w} of entries){
    if(typeof d==="string"&&Number.isFinite(w)&&w>0)days.set(d,w);
  }
  function sample(start){
    const values=[];
    for(let offset=start;offset<start+7;offset++){
      const day=new Date(end);
      day.setDate(day.getDate()-offset);
      const value=days.get(day.toLocaleDateString("en-CA"));
      if(value!==undefined)values.push(value);
    }
    return {count:values.length,average:values.reduce((total,value)=>total+value,0)/values.length};
  }
  return {current:sample(0),previous:sample(7)};
}
function renderWeightTrend(){
  const element=document.getElementById("weight-trend");
  if(!element)return;
  const {current,previous}=weightTrend(W,new Date());
  if(current.count<2){
    element.textContent="Log weight on 2 days in the last 7 days to see your average.";
    return;
  }
  const format=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  const average=format.format(current.average)+" kg ("+format.format(current.average*LB)+" lb)";
  const change=current.average-previous.average;
  let comparison="";
  if(previous.count>=2){
    const direction=change<0?"lower":"higher";
    comparison=Math.abs(change)<.05?" · Same as the prior 7-day average to 0.1 kg":
      " · "+format.format(Math.abs(change))+" kg ("+format.format(Math.abs(change)*LB)+" lb) "+direction+" than the prior 7-day average";
  }
  element.textContent="7-day average: "+average+" (based on "+current.count+" logged days)"+comparison+".";
}
function renderWeight(){renderWeightTrend();const el=$("wc");
if(W.length<2){el.innerHTML='<text x="150" y="60" text-anchor="middle" font-size="12" style="fill:var(--mut)">Log your weight on 2 or more days to see your chart</text>'}
else{const ws=W.map(x=>x.w),mn=Math.min(...ws)-1,mx=Math.max(...ws)+1,pt=W.map((x,i)=>[14+i*272/(W.length-1),106-(x.w-mn)/(mx-mn)*92]);
el.innerHTML='<path d="M'+pt.map(p=>p.join(",")).join(" L")+'" fill="none" stroke-width="3" stroke-linejoin="round" style="stroke:var(--brand)"/>'+pt.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" style="fill:var(--brand)"/>').join("")+'<text x="4" y="12" font-size="10" style="fill:var(--mut)">'+mx.toFixed(0)+' kg / '+lbs(mx)+' lb</text><text x="4" y="118" font-size="10" style="fill:var(--mut)">'+mn.toFixed(0)+' kg / '+lbs(mn)+' lb</text>'}
const f=W[0],l=W[W.length-1];
$("wsum").textContent=W.length>1?"From "+fK(f.w)+" to "+fK(l.w)+": "+fD(l.w-f.w)+" over "+W.length+" entries.":W.length?"First entry saved: "+fK(l.w)+". Keep going!":"No entries yet. Weigh yourself at the same time of day, each day or each week.";
$("wu").value=imp()?"lb":"kg";$("wi").placeholder=imp()?lbs(S.wt):rd1(S.wt)}
$("wadd").addEventListener("click",()=>{let v=+$("wi").value;if($("wu").value==="lb")v=v/LB;v=rd1(v);if(!(v>=30&&v<=300)){toast("Enter a realistic weight");return}
const d=new Date().toLocaleDateString("en-CA");W=W.filter(x=>x.d!==d);W.push({d:d,w:v});sv("lp2_w",W);const [, , min, max] = calculatorMeasurements.find(([key]) => key === "wt");
const updatesPlan = v >= min && v <= max;
if (updatesPlan) S.wt = v;
$("wi").value="";
toast("Logged "+fK(v)+(updatesPlan ? ". Your plan is updated." : ". Outside the calculator’s supported weight range."));renderWeight();render()});
$("wun").addEventListener("click",()=>{W.pop();sv("lp2_w",W);renderWeight()});

renderWeight();
function homePlan(){
  const uid=window.__lpUser?.uid;
  if(!uid)return null;
  const live=window.LPplan;
  const cached=window.LPcachedHomePlan;
  const ownLive=live?.uid===uid?live:null;
  if(ownLive&&(!ownLive.unavailable||ownLive.exp>Date.now()))return ownLive;
  if(cached?.uid===uid&&(cached.exp>Date.now()||(!ownLive&&cached.exp===0)))return cached;
  return ownLive;
}
const plusExp=()=>{
  const p=document.body.dataset.p==="index"&&window.__lpUser?homePlan():ld("lp2_plus");
  return p&&p.exp>Date.now()?p.exp:0;
};
function gate(){const on=!!plusExp();
[...$("wtc").children].forEach(c=>{if(c.tagName!=="H3"&&!c.classList.contains("lockbox"))c.hidden=!on});
["wtc"].forEach(id=>{const s=$(id);let lb=s.querySelector(".lockbox");if(!on&&!lb){lb=document.createElement("div");lb.className="lockbox";lb.innerHTML='<h3>A Lean Plate Plus feature</h3><p>Unlock this with a Plus plan, from ₹9 for a month.</p><p style="margin:0"><a class="add" href="plus.html">See plans</a></p>';s.appendChild(lb)}if(on&&lb)lb.remove()})}
function renderPlus(){const e=plusExp();$("pst").textContent=e?"Plus is active until "+new Date(e).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+".":"You are on the free plan."}
const MF=[["Carbs make you fat, so low-carb is the only way to lose weight.","Healthy low-carb and healthy low-fat diets worked about equally well.","In a 12-month randomised trial of 609 adults, average weight loss was about 6.0 kg (13.2 lb) on low-carb and 5.3 kg (11.7 lb) on low-fat. Genes and insulin levels did not predict who did better. The best plan is the one you can keep following.","Gardner CD et al. JAMA, 2018;319(7):667–679.",[["Read the paper","https://doi.org/10.1001/jama.2018.0245"]]],
["High-protein diets damage healthy kidneys.","In healthy adults, higher-protein diets did not harm kidney function.","A systematic review of 28 studies with about 1,358 people found no harmful effect on kidney filtration (GFR) in healthy adults. If you already have kidney disease, follow your doctor’s advice on protein.","Devries MC et al. Journal of Nutrition, 2018;148(11):1760–1775.",[["Read the paper","https://doi.org/10.1093/jn/nxy197"]]],
["Breakfast is the most important meal for losing weight.","Eating breakfast did not help people lose weight in trials.","A review of 13 randomised trials found that people who ate breakfast took in about 260 more kcal a day, and people who skipped it were about 0.44 kg (1 lb) lighter on average. The trials were short and of limited quality, so eat or skip breakfast based on what suits you.","Sievert K et al. BMJ, 2019;364:l42.",[["Read the paper","https://doi.org/10.1136/bmj.l42"]]],
["You must walk 10,000 steps every day.","For many people the benefit levels off at a lower number.","A pooled analysis of 15 studies found the risk of early death kept falling with more steps, up to about 6,000 to 8,000 a day for adults aged 60 and over and 8,000 to 10,000 for younger adults. This kind of study shows an association, not proof of cause.","Paluch AE et al. Lancet Public Health, 2022;7(3):e219–e228.",[["Read the paper","https://doi.org/10.1016/S2468-2667(21)00302-9"],["PubMed","https://pubmed.ncbi.nlm.nih.gov/35247352/"]]],
["Sleep has nothing to do with weight loss.","Short sleep made dieters lose less fat.","In a small randomised study of 10 adults eating the same reduced-calorie diet, sleeping 5.5 hours instead of 8.5 hours cut the share of weight lost as fat by 55% and increased hunger. It was a small, short study, but it fits our advice to aim for 7 to 9 hours.","Nedeltcheva AV et al. Annals of Internal Medicine, 2010;153(7):435–441.",[["Read the paper","https://doi.org/10.7326/0003-4819-153-7-201010050-00006"],["PubMed","https://pubmed.ncbi.nlm.nih.gov/20921542/"]]],
["Doing crunches burns belly fat.","You cannot choose where your body loses fat.","In a randomised study of 24 adults, six weeks of abdominal exercise did not change belly fat or waist size, although ab strength and endurance improved. Fat comes off from all over when you eat fewer calories than you burn.","Vispute SS et al. Journal of Strength and Conditioning Research, 2011;25(9):2559–2564.",[["Read the paper","https://doi.org/10.1519/JSC.0b013e3181fb4a46"],["PubMed","https://pubmed.ncbi.nlm.nih.gov/21804427/"]]]];
$("mf").innerHTML=MF.map(x=>`<details><summary><span class="tagm">Myth</span>${x[0]}</summary><p style="margin:12px 0 6px"><span class="tagf">Fact</span><b>${x[1]}</b></p><p class="small" style="color:var(--mut);margin:0 0 8px">${x[2]}</p><p class="src" style="margin:0"><b>Source:</b> ${x[3]} ${x[4].map(l=>`<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(" · ")}</p></details>`).join("");
buildControls();render();gate();renderPlus();initialRender=false;

(function(){
if(!document.getElementById("pcards"))return;
let R=7;
const days=n=>{const a=[];for(let i=n-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);a.push(d.toLocaleDateString("en-CA"))}return a};
const fd=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"});
const card=(l,b,s)=>`<div class="card"><div class="small" style="color:var(--mut)">${l}</div><div class="big" style="font-size:2.1rem;margin:4px 0">${b}</div><div class="small" style="color:var(--mut)">${s}</div></div>`;
function perf(){
const homePanel=document.getElementById("plus-panel-history");
if(homePanel?.closest("[hidden]"))return;
const H=ld("lp2_h")||{},Wt=ld("lp2_w")||[],ds=days(R),rows=ds.map(d=>[d,H[d]||null]),lg=rows.filter(r=>r[1]&&r[1].k>0),n=lg.length,tg=cur.k||0,any=rows.filter(r=>r[1]).length;
const sum=f=>rows.reduce((a,r)=>a+(r[1]?f(r[1]):0),0),avg=n?Math.round(lg.reduce((a,r)=>a+r[1].k,0)/n):0;
let streak=0;{const all=days(400).reverse();let i=(H[all[0]]&&H[all[0]].k>0)?0:1;for(;i<all.length;i++){const e=H[all[i]];if(e&&e.k>0)streak++;else break}}
const wd=Wt.filter(x=>x.d>=ds[0]),wch=wd.length>1?wd[wd.length-1].w-wd[0].w:null;
$("pcards").innerHTML=card("Average daily calories",n?avg.toLocaleString()+" kcal":"No data","Target "+tg.toLocaleString()+" kcal")
+card("Days logged",n+" of "+R,"Current streak: "+streak+" day"+(streak===1?"":"s"))
+card("Workouts",sum(e=>e.wk||0),sum(e=>e.b||0).toLocaleString()+" kcal burned")
+card("Water",any?(sum(e=>e.w||0)/any).toFixed(1)+" glasses":"No data","Average per logged day, goal 8")
+card("Habits done",any?Math.round(sum(e=>e.h||0)/any/HAB.length*100)+"%":"No data","Average per logged day")
+card("Weight change",wch===null?"Not enough data":fD(wch),homePanel?"Log weight in Progress":"Log weight on the Progress page (Plus)");
const Wd=600,Ht=190,P=26,mx=Math.max(tg,...rows.map(r=>r[1]?r[1].k:0),100)*1.12,bw=(Wd-2*P)/R,ty=Ht-26-tg/mx*(Ht-44);
$("pc1").innerHTML=rows.map((r,i)=>{if(!r[1]||!r[1].k)return"";const h=r[1].k/mx*(Ht-44);const high=tg>0&&r[1].k>tg*1.1;return`<rect x="${P+i*bw+bw*.15}" y="${Ht-26-h}" width="${bw*.7}" height="${h}" rx="3" style="fill:${high?"var(--p)":"var(--brand)"};stroke:${high?"var(--ink)":"none"}" stroke-dasharray="3 3"><title>${fd(r[0])}: ${r[1].k} kcal</title></rect>`}).join("")
+(tg?`<line x1="${P}" x2="${Wd-P}" y1="${ty}" y2="${ty}" stroke-width="2" stroke-dasharray="6 5" style="stroke:var(--c)"/><text x="${Wd-P}" y="${ty-5}" text-anchor="end" font-size="11" style="fill:var(--mut)">Target ${tg}</text>`:"")
+`<text x="${P}" y="${Ht-8}" font-size="11" style="fill:var(--mut)">${fd(ds[0])}</text><text x="${Wd-P}" y="${Ht-8}" text-anchor="end" font-size="11" style="fill:var(--mut)">${fd(ds[ds.length-1])}</text>`;
if(wd.length>1){const ws=wd.map(x=>x.w),mn=Math.min(...ws)-1,mw=Math.max(...ws)+1,pt=wd.map((x,i)=>[P+i*(Wd-2*P)/(wd.length-1),Ht-30-(x.w-mn)/(mw-mn)*(Ht-56)]);
$("pc2").innerHTML=`<path d="M${pt.map(p=>p.join(",")).join(" L")}" fill="none" stroke-width="3" stroke-linejoin="round" style="stroke:var(--brand)"/>`+pt.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" style="fill:var(--brand)"/>`).join("")+`<text x="4" y="14" font-size="11" style="fill:var(--mut)">${mw.toFixed(0)} kg / ${lbs(mw)} lb</text><text x="4" y="${Ht-8}" font-size="11" style="fill:var(--mut)">${mn.toFixed(0)} kg / ${lbs(mn)} lb</text>`}
else $("pc2").innerHTML=`<text x="300" y="95" text-anchor="middle" font-size="13" style="fill:var(--mut)">Log your weight on 2 or more days (Plus) to see this chart</text>`;
const fl=S.sex==="m"?1500:1200;let t;
if(!n)t="No food logged in this period yet. Log your meals and your charts will fill in here.";
else if(avg<fl)t="Your logged average is below the usual safe minimum of "+fl+" kcal. If you simply did not log everything, that is fine. If you really ate this little, please eat more or speak to a doctor.";
else if(avg>tg*1.1)t="You averaged about "+(avg-tg)+" kcal above your target. Small changes, such as a smaller portion of rice or a lighter dinner, add up over time.";
else if(avg<tg*.9)t="You averaged a little under your target, which is fine if you feel well. Make sure you are getting enough protein.";
else t="Nicely done. Your average is close to your target. Consistency is what works.";
$("pins").textContent=t}
$("range").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const r=+b.dataset.r;if(r>7&&!plusExp()){toast("Longer history is a Plus feature.");return}R=r;[...$("range").children].forEach(x=>x.classList.toggle("on",x===b));perf()});
function an(){const u=window.__lpUser;$("authnote").innerHTML=u?"Signed in as <b>"+esc(u.displayName||u.email||"you")+"</b>. Your history is saved to your account and syncs across your devices.":"Use <b>Sign up</b> or <b>Sign in</b> at the top of the page to save your history to your account and see it on every device. Until then, your data stays on this device only."}
window.addEventListener("lp-auth",an);
window.addEventListener("lp-render",perf);
window.addEventListener("lp-show-history",perf);
an();perf();
})();

const LPdays=n=>{const a=[];for(let i=n-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);a.push(d.toLocaleDateString("en-CA"))}return a};
window.LPstats=n=>{const H=ld("lp2_h")||{},Wt=ld("lp2_w")||[],lim=n?LPdays(n)[0]:"";
const all=Object.keys(H).filter(k=>k>=lim).sort(),lg=all.filter(k=>H[k].k>0),sum=f=>all.reduce((a,k)=>a+(f(H[k])||0),0);
let streak=0;{const ds=LPdays(400).reverse();let i=(H[ds[0]]&&H[ds[0]].k>0)?0:1;for(;i<ds.length;i++){const e=H[ds[i]];if(e&&e.k>0)streak++;else break}}
let best=0,run=0,prev=null;lg.forEach(k=>{const t=new Date(k+"T00:00:00").getTime();run=(prev!==null&&Math.round((t-prev)/864e5)===1)?run+1:1;prev=t;if(run>best)best=run});
const wd=Wt.filter(x=>x.d>=lim);
return{logged:lg.length,avg:lg.length?Math.round(sum(e=>e.k>0?e.k:0)/lg.length):0,streak:streak,best:best,wk:sum(e=>e.wk),burn:sum(e=>e.b),water:all.length?sum(e=>e.w)/all.length:0,habit:all.length?Math.round(sum(e=>e.h)/all.length/HAB.length*100):0,wFirst:wd.length?wd[0].w:null,wLast:wd.length?wd[wd.length-1].w:null,wn:wd.length,days:all.length}};
(function(){
const a=document.getElementById("acct");if(!a)return;
const prof=()=>{const u=window.__lpUser;if(u)return{name:u.displayName||"",email:u.email||"",photo:u.photoURL||"",since:(u.metadata&&u.metadata.creationTime)||""};return ld("lp_prof")};
const row=(x,y)=>`<div class="fr" style="grid-template-columns:1fr auto"><span>${x}</span><b>${y}</b></div>`;
const AL={"1.2":"Desk-bound","1.375":"Light","1.55":"Moderate","1.725":"Very active"},GL={lose:"Lose weight",maintain:"Maintain (TDEE)",gain:"Gain weight"};
const dt=t=>new Date(t).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
function draw(){const p=prof();
if(!p){a.innerHTML=`<div class="card"><h2 style="margin-top:0">Sign in to see your profile</h2><p>Create a free account to save your progress and see it on every device.</p><p style="margin:0"><button class="add" id="ai">Sign in</button><button class="add ghosta" id="au">Sign up</button></p></div>`;$("ai").onclick=()=>window.dispatchEvent(new CustomEvent("lp-open",{detail:"in"}));$("au").onclick=()=>window.dispatchEvent(new CustomEvent("lp-open",{detail:"up"}));return}
const st=LPstats(0),pe=plusExp(),since=p.since&&!isNaN(new Date(p.since))?dt(p.since):"";
const prow=S.onboarding==="skipped"?"<p>You skipped the general calculator during setup.</p>":[row("Age",S.age+" years"),row("Sex",S.sex==="m"?"Male":"Female"),row("Height",fH(S.ht)),row("Weight",fK(S.wt)),S.goal!=="maintain"?row("Goal weight",fK(S.gw)):"",row("Goal",GL[S.goal]||""),row("Activity",AL[String(S.act)]||""),row("Daily target",cur.k.toLocaleString()+" kcal"),row("Protein, carbs, fat",cur.p+" g, "+cur.c+" g, "+cur.f+" g")].join("");
const perf=[row("Days logged",st.logged),row("Current streak",st.streak+" day"+(st.streak===1?"":"s")),row("Longest streak",st.best+" day"+(st.best===1?"":"s")),row("Average daily calories",st.logged?st.avg.toLocaleString()+" kcal":"No data"),row("Workouts logged",st.wk),row("Calories burned",st.burn.toLocaleString()+" kcal"),row("Water per day",st.days?st.water.toFixed(1)+" glasses":"No data"),row("Habits completed",st.days?st.habit+"%":"No data"),row("Daily check-ins",(()=>{const ci=ld("lp2_ci")||{},k=Object.keys(ci),g=k.filter(x=>ci[x].mood>=4).length;return k.length?k.length+" ("+g+" feeling good)":"None yet"})()),row("Weight change",st.wn>1?fD(st.wLast-st.wFirst):"Not enough data")].join("");
a.innerHTML=`<div class="card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">${p.photo?`<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer" style="width:72px;height:72px;border-radius:50%">`:""}<div><h2 style="margin:0">${esc(p.name||"Your account")}</h2><div style="color:var(--mut)">${esc(p.email)}</div><div class="small" style="color:var(--mut)">Signed in with Google${since?" · Member since "+since:""}</div></div><div style="margin-left:auto">${pe?`<span class="tagp">Plus until ${dt(pe)}</span>`:`<span class="tagf">Free plan</span> <a href="plus.html">Upgrade</a>`}</div></div>
<div class="eq" style="margin-top:16px"><div class="card"><h3>Your profile</h3>${prow}<p class="small"><a class="text-link" href="setup.html">${S.onboarding==="complete"?"Edit your calculator profile":"Set up your calculator profile"}</a></p></div><div class="card"><h3>Your performance to date</h3>${perf}</div></div>
<p style="margin-top:16px"><a class="add" href="performance.html">See charts and history</a><button class="add ghosta" data-ci>Daily check-in</button><button class="add ghosta" id="aso">Sign out</button></p>`;
$("aso").onclick=()=>window.dispatchEvent(new Event("lp-signout"))}
window.addEventListener("lp-auth",draw);draw();
})();
(function(){
const hero=document.getElementById("hero1");
if(!hero)return;
const welcome=hero.innerHTML;
const tools=document.querySelectorAll(".home-tools");
const plusHome=document.getElementById("home-plus");
const homeLoading=document.getElementById("home-loading");
let authReady=!!window.__lpUser;
const tabs=plusHome?[...plusHome.querySelectorAll('[role="tab"]')]:[];
const trackingView=document.getElementById("home-tracking-view");
let dashboardUid=null;
let lastDashboard="";
function selectTab(next){
  if(trackingView)trackingView.value=next.id;
  tabs.forEach(tab=>{
    const selected=tab===next;
    tab.setAttribute("aria-selected",String(selected));
    tab.tabIndex=selected?0:-1;
    tab.classList.toggle("on",selected);
    document.getElementById(tab.getAttribute("aria-controls")).hidden=!selected;
  });
  if(next.id==="plus-tab-history")window.dispatchEvent(new Event("lp-show-history"));
}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>selectTab(tab);
  tab.onkeydown=event=>{
    const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  };
});
if(trackingView)trackingView.onchange=()=>selectTab(document.getElementById(trackingView.value));
function draw(){
  const user=window.__lpUser;
  const plan=homePlan();
  const pending=!!homeLoading&&((!authReady&&!!ld("lp_prof"))||(!!user&&!plan));
  hero.hidden=pending;
  if(homeLoading)homeLoading.hidden=!pending;
  hero.classList.toggle("signed-in-dashboard",!!user);
  $("bandsec").hidden=pending||!!user||appShell.active;
  for(const section of tools)section.hidden=pending||!!user||appShell.active;
  const paid=!!plusHome&&!!user&&plan?.uid===user.uid&&plan.exp>Date.now();
  if(plusHome)plusHome.hidden=!paid;
  if(!paid){
    dashboardUid=null;
  }else if(dashboardUid!==user.uid){
    dashboardUid=user.uid;
    selectTab(tabs[0]);
    renderPlan();
    renderWk();
  }
  hero.classList.toggle("plus-dashboard",paid);
  if(pending)return;
  if(!user){
    const guest=appShell.active?`<div class="app-start">
      <h1>Your day starts here</h1>
      <p>Track meals, movement and progress.</p>
      <button type="button" class="add" id="app-start-signin">Sign in</button>
      <button type="button" class="menu" id="app-start-signup">Create an account</button>
      ${appShell.websiteLink}
    </div>`:welcome;
    if(!hero.querySelector(appShell.active?".app-start":".home-cover")||lastDashboard){
      hero.innerHTML=guest;
      lastDashboard="";
      hero.querySelector("#app-start-signin")?.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("lp-open",{detail:"in"})));
      hero.querySelector("#app-start-signup")?.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("lp-open",{detail:"up"})));
    }
    return;
  }

  const totals=tot();
  const history=ld("lp2_h")||{};
  const number=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  const weekday=new Intl.DateTimeFormat(undefined,{weekday:"short"});
  const dateLabel=new Intl.DateTimeFormat(undefined,{weekday:"long",month:"short",day:"numeric"}).format(new Date());
  const name=(user.displayName||"").trim().split(/\s+/)[0];
  const complete=S.onboarding==="complete"||(S.onboarding===undefined&&S.done);
  const hasTarget=complete&&Number.isFinite(cur.k)&&cur.k>0;
  const logged=D.log.length>0;
  const days=LPdays(7).map((day,index)=>{
    const label=weekday.format(new Date(day+"T12:00:00"));
    const tracked=index===6?logged:history[day]?.k>0;
    return {label,tracked};
  });
  const loggedDays=days.filter(day=>day.tracked).length;
  const week=days.map(({label,tracked},index)=>
    `<li class="${tracked?"logged":""}" ${index===6?'aria-current="date"':""} aria-label="${esc(label)}, ${tracked?"food logged":"no food logged"}"><span aria-hidden="true">${esc(label)}</span><i aria-hidden="true">${tracked?"✓":"–"}</i></li>`).join("");
  const progress=hasTarget?Math.min(100,Math.max(0,totals.k/cur.k*100)):0;
  const macros=foodMacros.map(([label,key])=>{
    const target=hasTarget?cur[key]:null;
    const percent=Number.isFinite(target)&&target>0?Math.min(100,Math.max(0,totals[key]/target*100)):0;
    return `<div class="dashboard-macro"><dt>${label}</dt><dd><strong>${number.format(totals[key])} g</strong>${Number.isFinite(target)?`<span> / ${number.format(target)} g</span>`:""}</dd>
    <span class="dashboard-meter" aria-hidden="true"><span style="width:${percent}%;background:var(--${key})"></span></span></div>`;
  }).join("");
  const foodAction=paid?'<button type="button" class="add" data-dashboard-tab="today" data-dashboard-focus="food">Log food</button>':'<a class="add" href="food.html">Log food</a>';
  const shortcut=(label,url,tab,focus="")=>paid&&tab
    ? `<button type="button" data-dashboard-tab="${tab}" data-dashboard-focus="${focus}">${label}<span aria-hidden="true">↗</span></button>`
    : `<a href="${url}">${label}<span aria-hidden="true">↗</span></a>`;
  if(appShell.active){
    const today=`<div class="app-today-header"><div><p class="dashboard-date">${esc(dateLabel)}</p><h1>Today</h1></div>
      <div class="app-today-tools">${appShell.websiteLink}<button type="button" class="menu" data-ci>Check in</button></div></div>
    <section class="app-today-nutrition" aria-labelledby="app-nutrition-title">
      <div class="app-today-balance"><div><h2 id="app-nutrition-title">Calories logged</h2>
        <strong>${Math.round(totals.k).toLocaleString()}</strong> <span>kcal</span>
        ${hasTarget?`<p>Estimated target ${cur.k.toLocaleString()} kcal</p>`:S.onboarding==="skipped"?'':'<p><a href="setup.html">Finish setup</a></p>'}
      </div>${hasTarget?`<div class="dashboard-ring" style="--progress:${progress}%" aria-hidden="true"></div>`:''}</div>
      <dl class="dashboard-macros">${macros}</dl>
      ${foodAction}
    </section>
    <div class="app-today-actions">
      <a href="food.html?view=today#water"><strong>${number.format(D.water||0)}<small> / 8</small></strong><span>Water</span></a>
      <a href="progress.html#steps"><strong>Steps</strong><span>View or log</span></a>
      <a href="move.html"><strong>${(D.wk||[]).length}</strong><span>Workouts</span></a>
    </div>
    <div class="app-today-links">
      <a href="meals.html">Meal plans <span aria-hidden="true">›</span></a>
      <a href="food.html?view=history">Food history <span aria-hidden="true">›</span></a>
      <a href="account.html">My account <span aria-hidden="true">›</span></a>
    </div>`;
    if(today!==lastDashboard){
      hero.innerHTML=today;
      lastDashboard=today;
    }
    return;
  }
  const dashboard=`<div class="dashboard-heading">
    <div><p class="dashboard-date">${esc(dateLabel)}</p><h1>${name?`Welcome, ${esc(name)}`:"Your dashboard"}</h1></div>
    <button type="button" class="menu dashboard-check-in" data-ci>Daily check-in</button>
  </div>
  <div class="dashboard-grid">
    <section class="dashboard-panel dashboard-today" aria-labelledby="dashboard-nutrition">
      <div class="dashboard-panel-heading"><h2 id="dashboard-nutrition">Today’s nutrition</h2>
        ${hasTarget?'<a href="setup.html">Edit plan</a>':S.onboarding==="skipped"?'':'<a href="setup.html">Finish setup</a>'}
      </div>
      <div class="dashboard-calories">
        <div class="dashboard-ring" style="--progress:${progress}%" aria-hidden="true"></div>
        <div><strong>${Math.round(totals.k).toLocaleString()}</strong><p>kcal logged${hasTarget?` of ${cur.k.toLocaleString()} kcal target`:""}</p></div>
      </div>
      <dl class="dashboard-macros">${macros}</dl>
      <div class="dashboard-primary">${foodAction}<a href="food.html?view=history">Food history</a></div>
    </section>
    <nav class="dashboard-shortcuts" aria-label="Dashboard shortcuts">
    ${shortcut("Meal plans","meals.html","meals")}
    ${shortcut("Workouts","move.html","move")}
    ${shortcut("Steps","progress.html#steps","progress","steps")}
    ${shortcut("Weight and measurements","progress.html#body-measurements","")}
    </nav>
    <section class="dashboard-panel dashboard-week" aria-labelledby="dashboard-week-heading">
      <div class="dashboard-panel-heading"><h2 id="dashboard-week-heading">Last 7 days</h2><a href="performance.html">View progress</a></div>
      <p><strong>${loggedDays} of 7</strong> days with food logged</p>
      <ol class="dash-week" aria-label="Food logging over the last seven days">${week}</ol>
      <dl class="dashboard-tallies"><div><dt>Water today</dt><dd>${number.format(D.water||0)}<span> / 8 glasses</span></dd></div>
        <div><dt>Workouts today</dt><dd>${(D.wk||[]).length}</dd></div></dl>
    </section>
  </div>`;
  if(dashboard!==lastDashboard){
    hero.innerHTML=dashboard;
    lastDashboard=dashboard;
  }
}

hero.addEventListener("click",event=>{
  const button=event.target.closest("[data-dashboard-tab]");
  if(!button||plusHome.hidden)return;
  const tab=document.getElementById("plus-tab-"+button.dataset.dashboardTab);
  if(!tab)return;
  selectTab(tab);
  const panel=document.getElementById(tab.getAttribute("aria-controls"));
  if(button.dataset.dashboardFocus==="food"){
    plusHome.querySelector(".home-add-food").open=true;
    document.getElementById("fs").focus();
  }else if(button.dataset.dashboardFocus==="steps"){
    panel.querySelector("#manual-step-form input")?.focus();
  }else panel.focus();
});

window.addEventListener("lp-auth",()=>{authReady=true;gate();draw()});
if(homeLoading&&ld("lp_prof")){
  setTimeout(()=>{
    if(authReady)return;
    authReady=true;
    draw();
  },5000);
}
window.addEventListener("lp-render",draw);
window.addEventListener("lp-shell-changed",draw);
draw();
})();

// ---- signed-in vs signed-out layer on every page ----
function bumpFav(n,k,p,c,f,measure=null){try{const F=ld("lp2_fav")||{};F[n]=F[n]||{k:k,p:p,c:c,f:f,n:0};if(measure)F[n].measure=measure;F[n].n++;const ks=Object.keys(F).sort((x,y)=>F[y].n-F[x].n);ks.slice(30).forEach(x=>delete F[x]);sv("lp2_fav",F);localStorage.setItem("lp2_u",String(Date.now()))}catch(e){}}
const siteHeader=document.querySelector(".wrap > nav");
if(siteHeader){
  const links=document.createElement("div");
  links.className="nav-shortcuts";
  for(const [slug,label] of [["calculator","Calculator"],["food","Food log"],["guide","How-to guides"]]){
    const link=document.createElement("a");
    link.href=slug+".html";
    link.textContent=label;
    if(document.body.dataset.p===slug)link.setAttribute("aria-current","page");
    links.append(link);
  }
  siteHeader.querySelector(".logo")?.after(links);
}
const learnMenu=[...document.querySelectorAll("#menud h3")].find(title=>title.textContent==="Learn");
if(learnMenu){
  const link=document.createElement("a");
  link.href="guide.html";
  link.innerHTML="<b>How-to guides</b><span>Step-by-step help</span>";
  if(document.body.dataset.p==="guide")link.setAttribute("aria-current","page");
  learnMenu.after(link);
}
const LPin=()=>!!(window.__lpUser||ld("lp_prof"));
const NOBAR=["privacy-policy","terms-and-conditions","cancellation-and-refund","shipping-and-exchange","contact-us","suggestions","index","setup","guide"],GUEST=["calculator","food","move","meals","progress","performance"];
function LPlayer(){const inn=LPin(),slug=document.body.dataset.p||"",main=document.getElementById("top");
document.body.classList.toggle("in",inn);document.body.classList.toggle("out",!inn);if(!main)return;
let bar=document.getElementById("lpbar");if(!bar){bar=document.createElement("div");bar.id="lpbar";main.before(bar)}
const u=window.__lpUser||ld("lp_prof")||{},nm=esc((u.displayName||u.name||"there").split(" ")[0]);
if(inn&&!NOBAR.includes(slug)){bar.hidden=false;const st=LPstats(7),t=tot(),pct=Math.min(100,t.k/((cur&&cur.k)||1)*100);
bar.className="lpbar";bar.innerHTML=`<span>Hi, <b>${nm}</b></span><span><b>${st.streak}</b>-day streak</span><span class="meter"><span class="small">Today ${Math.round(t.k).toLocaleString()} / ${((cur&&cur.k)||0).toLocaleString()} kcal</span><i><b style="width:${pct}%"></b></i></span><span>Water <b>${D.water}</b>/8</span><a href="account.html">My account</a>`}
else if(!inn&&GUEST.includes(slug)){bar.hidden=false;bar.className="lpguest";bar.innerHTML='<span>Save your progress and see it on every device.</span><button class="add" id="gsu">Sign up free</button>';
$("gsu").onclick=()=>window.dispatchEvent(new CustomEvent("lp-open",{detail:"up"}))}
else bar.hidden=true;
const h=main.querySelector("h1");if(h&&slug==="calculator"){if(!h.dataset.o)h.dataset.o=h.textContent;h.textContent=inn?"Your plan, "+(u.displayName||u.name||"there").split(" ")[0]:h.dataset.o}
const fv=document.getElementById("fav");if(fv&&inn){const F=ld("lp2_fav")||{},ks=Object.keys(F).sort((x,y)=>F[y].n-F[x].n).slice(0,6);
fv.innerHTML=ks.length?'<div class="small" style="color:var(--mut)">Your usual foods</div>'+ks.map((n,i)=>`<div class="fr"><b>${esc(n)}</b><b>${Math.round(F[n].k)} kcal</b><form class="food-entry" data-food="${i}">${servingControls(n,favoriteMeasure(n,F[n]))}</form></div>`).join(""):"";
fv.onsubmit=e=>{
  e.preventDefault();
  const form=e.target,n=ks[Number(form.dataset.food)],x=F[n];
  logFoodForm(form,n,x.k,x.p,x.c,x.f,favoriteMeasure(n,x));
};}}
window.addEventListener("lp-auth",LPlayer);window.addEventListener("lp-render",LPlayer);LPlayer();

// Standalone presentation only. Keep the original controls, handlers and records.
;(() => {
  const root = document.documentElement;
  if (root.dataset.shell !== 'app' || !document.querySelector('.app-navigation')) return;
  const sheet = document.createElement('style');
  sheet.textContent = `
html[data-shell=app] { --dock-space: calc(72px + env(safe-area-inset-bottom, 0px)); scroll-padding-block: 12px var(--dock-space); }
html[data-shell=app] body:has(.app-navigation:not([hidden])) { padding-bottom: var(--dock-space); }
html[data-shell=app] .app-navigation { padding-block: 5px max(6px,env(safe-area-inset-bottom)); }
html[data-shell=app] .app-navigation a { min-height:44px; border-radius:10px; }
html[data-shell=app] .wrap > nav { min-height:52px; padding-block:4px; }
html[data-shell=app] .wrap > nav .logo { width:46px; height:36px; }
html[data-shell=app] .wrap > nav .menu { min-height:44px; }
html[data-shell=app] body #lpbar.lpbar { margin:6px 0 0; padding:7px 9px; gap:4px 10px; background:transparent; color:var(--mut); font-size:.8rem; border-radius:0; border-bottom:1px solid var(--line); }
html[data-shell=app] #lpbar.lpbar b { font:inherit; color:var(--ink); font-weight:700; }
html[data-shell=app] #lpbar.lpbar .meter { flex:1 1 auto; min-width:0; text-align:center; }
html[data-shell=app] #lpbar.lpbar .meter .small { font-size:inherit; }
html[data-shell=app] #lpbar.lpbar .meter i { display:none; }
html[data-shell=app] #lpbar.lpbar a { color:var(--ink); }
html[data-shell=app] body:not(.setup-active) .wrap > main { padding-top:12px; }
html[data-shell=app] body[data-p=index] .wrap > main { padding-top:0; }
html[data-shell=app] body[data-p=index] #hero1:has(.app-today-header) { gap:10px; padding-block:12px 0; }
html[data-shell=app] .app-today-header .dashboard-date { margin:0; font-size:.8rem; }
html[data-shell=app] .app-today-header h1 { font-size:1.6rem; line-height:1.15; }
html[data-shell=app] .app-today-nutrition { padding:14px; border-radius:18px; }
html[data-shell=app] .app-today-nutrition .dashboard-macro { border:0; background:none; box-shadow:none; padding:4px 2px; }
html[data-shell=app] .app-today-nutrition .dashboard-macros { margin:10px 0 14px; }
html[data-shell=app] .app-today-actions { gap:0; border-block:1px solid var(--line); }
html[data-shell=app] .app-today-actions a { min-height:52px; padding:8px 3px; border:0; background:transparent; }
html[data-shell=app] .app-today-links a { min-height:44px; justify-content:center; text-align:center; font-size:.81rem; padding:4px; }
html[data-shell=app] .app-today-links span[aria-hidden] { display:none; }
html[data-shell=app] body[data-p=index] #home-plus { padding-block:0 16px; margin-top:4px; }
.lp-tools-toggle { display:none; }
html[data-shell=app] #home-plus > .lp-tools-toggle { display:flex; align-items:center; justify-content:space-between; width:100%; min-height:48px; padding:10px 14px; margin:0 0 10px; border:1px solid var(--line); border-radius:12px; background:var(--surf); color:var(--ink); font:inherit; font-weight:700; }
html[data-shell=app] #home-plus > .lp-tools-toggle[aria-expanded=false] ~ :is(.home-plus-navigation,.home-plus-panel) { display:none!important; }
html[data-shell=app] .food-log-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 8px; flex-wrap:wrap; }
html[data-shell=app] .food-log-heading h1 { margin:0; }
html[data-shell=app] .food-log-heading p { margin:0; font-size:0; max-width:100%; min-width:0; width:max-content; }
html[data-shell=app] .food-log-heading p a { font-size:.875rem; display:inline-flex; align-items:center; min-height:44px; text-transform:capitalize; max-width:100%; overflow-wrap:anywhere; }
html[data-shell=app] .food-log .tabbar { margin-block:0 12px; gap:4px; }
html[data-shell=app] .food-log .tabbar button { flex:1; padding:7px 6px; min-height:44px; }
html[data-shell=app] .food-log-catalogue > label[for=fs] { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
html[data-shell=app] .food-log #cats { margin-block:8px; }
html[data-shell=app] .food-log #cats select { min-height:44px; }
html[data-shell=app] .food-log #flist { padding:0; box-shadow:none; background:transparent; border:0; }
html[data-shell=app] .food-log #flist .fr { padding-block:14px; }
@media(max-width:700px){
  html[data-shell=app] body:not([data-p=index]) main h1 { font-size:1.55rem; line-height:1.15; margin-block:0 6px; }
  html[data-shell=app] body:not(.setup-active) main .lead { margin:6px 0 14px; font-size:.95rem; line-height:1.45; }
  html[data-shell=app] main .card { padding:14px; border-radius:16px; box-shadow:none; }
  html[data-shell=app] main .card .card { box-shadow:none; }
  html[data-shell=app] main :is(input:not([type]),input[type=text],input[type=search],input[type=number],select,textarea) { font-size:max(1rem,16px); }
  html[data-shell=app] main :is(h2,h3) { text-wrap:balance; }
}
`;
  document.head.append(sheet);
  const plus = document.getElementById('home-plus');
  if (!plus || !plus.querySelector('.home-plus-navigation')) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'lp-tools-toggle';
  toggle.innerHTML = 'Plus tracking tools <span aria-hidden="true"></span>';
  const setOpen = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.lastChild.textContent = open ? '−' : '+';
  };
  setOpen(Boolean(location.hash));
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  plus.prepend(toggle);
  document.addEventListener('click', event => {
    if (event.target.closest('[data-dashboard-tab]')) setOpen(true);
  }, true);
  window.addEventListener('hashchange', () => {
    if (location.hash) setOpen(true);
  });
})();
