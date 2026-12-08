
'use strict';
const BANK=[];
let reportCSS="";
let questionSnapshot=[];
const FORMAT_VERSION=2, KEY='mechatronics-skills-assessment-v1';
const LEVELS=[['none','None'],['some','Some'],['extensive','Extensive']];
let total=0;
const ids=new Set();
const skillIndex=new Map();
const $=id=>document.getElementById(id);
const dateToday=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const fresh=()=>({schema:'mechatronics-skills-assessment',formatVersion:FORMAT_VERSION,name:'',date:'',answers:{},examples:Array.from({length:3},()=>({description:'',skillIds:[]})),additional:''});
let state=fresh();
function normalize(data){
 if(!data||data.schema!==state.schema||data.formatVersion!==FORMAT_VERSION||!data.answers||typeof data.answers!=='object'||Array.isArray(data.answers))throw Error('Invalid assessment data.');
 const next=fresh();next.name=typeof data.name==='string'?data.name:'';next.date=typeof data.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)?data.date:'';
 for(const [id,value] of Object.entries(data.answers))if(/^[a-z]+-\d+$/.test(id)&&LEVELS.some(l=>l[0]===value))next.answers[id]=value;
 next.examples=next.examples.map((_,i)=>{
 const example=data.examples?.[i];
 return {description:typeof example?.description==='string'?example.description:'',skillIds:Array.isArray(example?.skillIds)?[...new Set(example.skillIds.filter(id=>typeof id==='string'&&/^[a-z]+-\d+$/.test(id)))]:[]};
 });
 next.additional=typeof data.additional==='string'?data.additional:'';
 return next;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));$('status').textContent=''}catch{$('status').textContent='Browser storage unavailable. Download your assessment to keep your work.'}}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function evidenceLinks(questionId){
 const links=state.examples.flatMap((example,i)=>example.skillIds.includes(questionId)?['<a href="#report-example-'+(i+1)+'">Example '+(i+1)+'</a>']:[]);
 return links.length?'<div class="evidence-reference">Referenced in '+links.join(', ')+'</div>':'';
}
function rows(section,report=false){return section.questions.map(q=>'<div class="question"'+(report?' data-level="'+(state.answers[q.id]||'unanswered')+'"':'')+'><div>'+esc(q.text)+(report?evidenceLinks(q.id):'')+'</div><div class="choices" role="group" aria-label="'+esc(q.text)+'">'+LEVELS.map(([v,l])=>'<'+(report?'span':'label')+' class="choice '+(state.answers[q.id]===v?'selected '+v:'')+'">'+(report?'':'<input type="radio" name="'+q.id+'" value="'+v+'" '+(state.answers[q.id]===v?'checked':'')+'>')+l+'</'+(report?'span':'label')+'>').join('')+'</div></div>').join('')}
function counts(section){return ['extensive','some','none','unanswered'].map(v=>section.questions.filter(q=>(state.answers[q.id]||'unanswered')===v).length)}
function categorySummary(section,number=null){
 const c=counts(section);
 const title=(number===null?'':number+'. ')+esc(section.title);
 const countLabel=c[0]+' extensive · '+c[1]+' some · '+c[2]+' none · '+c[3]+' unanswered';
 return '<div class="summary-row"><div class="summary-label"><strong>'+title+'</strong><small>'+countLabel+'</small></div><div class="bar" role="img" aria-label="'+countLabel+'">'+c.map((n,i)=>'<span class="swatch '+['extensive','some','none','unanswered'][i]+'" style="width:'+n/section.questions.length*100+'%"></span>').join('')+'</div></div>';
}
function summary(){return '<div class="legend">'+[['extensive','Extensive'],['some','Some'],['none','None'],['unanswered','Unanswered']].map(([v,l])=>'<span><i class="swatch '+v+'"></i>'+l+'</span>').join('')+'</div>'+BANK.map(s=>categorySummary(s)).join('')}
function reportSection(section,i){
 return '<details class="report-category" open><summary>'+categorySummary(section,i+1)+'</summary>'+rows(section,true)+'</details>';
}
const reportCategoryCSS='.report-category summary{display:list-item;padding:14px 18px;cursor:pointer}.report-category summary .summary-row{display:inline-block;vertical-align:middle;width:calc(100% - 24px);margin:0 0 0 4px}.report-category summary .summary-label{margin-bottom:6px}.report-category summary .bar span{float:none;display:block}.report-category summary:focus-visible{outline-offset:2px}.evidence-reference{font-size:12px;color:#526171;margin-top:3px}.evidence-reference a{color:#286b9c;text-decoration:underline;text-underline-offset:2px}.report .project-example:target{outline:2px solid #286b9c;outline-offset:6px;scroll-margin-top:16px}';
function refresh(){const n=[...ids].filter(id=>state.answers[id]).length;$('count').textContent=n+' of '+total+' skills answered';$('progress').style.width=n/total*100+'%';BANK.forEach(s=>{$('count-'+s.id).textContent=(s.questions.length-counts(s)[3])+' / '+s.questions.length});$('summary').innerHTML=summary()}
function orderedSkills(example){
 return [...example.skillIds].sort((a,b)=>(skillIndex.get(a)?.order??Infinity)-(skillIndex.get(b)?.order??Infinity)||a.localeCompare(b));
}
function chips(example,i,report=false){
 return orderedSkills(example).map(id=>{
 const skill=skillIndex.get(id);
 const label=skill?'<strong>'+esc(skill.category)+':</strong> '+esc(skill.text):esc(id);
 return '<span class="chip">'+label+(report?'':'<button type="button" data-example="'+i+'" data-remove="'+esc(id)+'" aria-label="Remove '+esc(skill?.text||id)+'">×</button>')+'</span>';
 }).join('');
}
function options(example){
 return '<option value="">Select a related skill…</option>'+BANK.map(s=>'<optgroup label="'+esc(s.title)+'">'+s.questions.map(q=>'<option value="'+esc(q.id)+'" '+(example.skillIds.includes(q.id)?'disabled':'')+'>'+esc(q.text)+'</option>').join('')+'</optgroup>').join('');
}
function exampleFields(example,i){
 return '<div class="project-example"><h3>Example '+(i+1)+' (optional)</h3><label for="skill-'+i+'">Related skills (optional)</label><select class="skill-select" id="skill-'+i+'">'+options(example)+'</select><div class="chips" id="chips-'+i+'">'+chips(example,i)+'</div><label for="example-'+i+'">Project description and supporting evidence (optional)</label><textarea id="example-'+i+'" placeholder="Project, personal contribution and evidence">'+esc(example.description)+'</textarea></div>';
}
function updateSkills(i){
 $('skill-'+i).innerHTML=options(state.examples[i]);
 $('chips-'+i).innerHTML=chips(state.examples[i],i);
 save();
}
function render(){const open=new Set([...document.querySelectorAll('details[open]')].map(d=>d.id));$('name').value=state.name;$('date').value=state.date;$('additional').value=state.additional;$('questions').innerHTML=BANK.map((s,i)=>'<details id="'+s.id+'" '+(open.has(s.id)||(!open.size&&i===0)?'open':'')+'><summary>'+ (i+1)+'. '+esc(s.title)+' <span id="count-'+s.id+'"></span></summary>'+rows(s)+'</details>').join('');$('notes').innerHTML=state.examples.map(exampleFields).join('');refresh()}
$('questions').addEventListener('change',e=>{if(e.target.type!=='radio'||!ids.has(e.target.name))return;state.answers[e.target.name]=e.target.value;const group=e.target.closest('.choices');group.querySelectorAll('.choice').forEach(l=>{l.className='choice'+(l.firstElementChild.checked?' selected '+l.firstElementChild.value:'')});refresh();save()});
for(const key of ['name','date','additional'])$(key).addEventListener('input',e=>{state[key]=e.target.value;save()});
$('notes').addEventListener('input',e=>{if(!e.target.id.startsWith('example-'))return;const i=Number(e.target.id.split('-')[1]);if(i>=0&&i<3){state.examples[i].description=e.target.value;save()}});
$('expand').onclick=()=>document.querySelectorAll('details').forEach(d=>d.open=true);
$('collapse').onclick=()=>document.querySelectorAll('details').forEach(d=>d.open=false);
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const next=readAssessment(await f.text());if((state.name||Object.keys(state.answers).length||state.examples.some(x=>x.description||x.skillIds.length)||state.additional)&&!confirm('Replace the current assessment with the imported file? Download your current assessment first if you need it.'))return;state=next;render();save();$('status').textContent=''}catch(err){$('status').textContent='Import failed: '+err.message}finally{e.target.value=''}};
function readAssessment(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const payload=doc.getElementById('assessment-data');
 if(!payload||payload.tagName!=='SCRIPT'||payload.type!=='application/json')throw Error('This file does not contain assessment data.');
 const data=JSON.parse(payload.textContent);
 if(!Array.isArray(data.questionBank))throw Error('Missing question bank.');
 return normalize(data.assessment);
}
function download(content,extension,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=(state.name.trim().replace(/[^\p{L}\p{N}_-]+/gu,'_')||'assessment')+'_'+(state.date||dateToday())+'.'+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

function renderStandaloneReport(){
 const total=BANK.reduce((n,s)=>n+s.questions.length,0);
 const answered=BANK.reduce((n,s)=>n+s.questions.filter(q=>state.answers[q.id]).length,0);
 const filters=[['none','None'],['some','Some'],['extensive','Extensive'],['unanswered','Unanswered']];
 const filterHTML='<fieldset class="panel no-print"><legend>Show experience levels</legend><div class="report-filters">'+filters.map(([id,label])=>'<label><input type="checkbox" value="'+id+'" checked> <span class="choice selected '+id+'">'+label+'</span></label>').join('')+'</div><div class="actions"><button id="report-expand">Expand all</button><button id="report-collapse">Collapse all</button></div><p id="filter-count" aria-live="polite"></p></fieldset>';
 const definitions=document.getElementById('report-definitions').innerHTML;
 document.getElementById('report').innerHTML=
 '<header><h1>Mechatronics Skills Self-Assessment</h1><p>'+esc(state.name||'Unnamed applicant')+' · '+esc(state.date||'Date unspecified')+'</p></header>'+
 '<h2>1. Skills and experience</h2>'+definitions+'<p>'+answered+' of '+total+' skills answered</p>'+filterHTML+
 BANK.map(reportSection).join('')+
 '<h2>2. Summary of experience</h2><section>'+summary()+'</section>'+
 '<h2>3. Selected project experience</h2><section>'+state.examples.map((v,i)=>'<div class="project-example" id="report-example-'+(i+1)+'"><h3>Example '+(i+1)+'</h3><div class="chips">'+chips(v,i,true)+'</div><p class="example">'+esc(v.description||'—')+'</p></div>').join('')+
 '<h3>Additional information</h3><p class="example">'+esc(state.additional||'—')+'</p></section>';
 const inputs=[...document.querySelectorAll('.report-filters input')];
 const questions=[...document.querySelectorAll('.report-category .question')];
 function applyFilters(){
  const selected=new Set(inputs.filter(input=>input.checked).map(input=>input.value));
  let visible=0;
  for(const q of questions){q.hidden=!selected.has(q.dataset.level);if(!q.hidden)visible++}
  document.getElementById('filter-count').textContent='Showing '+visible+' of '+total+' skills';
 }
 inputs.forEach(input=>input.addEventListener('change',applyFilters));
 document.getElementById('report-expand').onclick=()=>document.querySelectorAll('.report-category').forEach(d=>d.open=true);
 document.getElementById('report-collapse').onclick=()=>document.querySelectorAll('.report-category').forEach(d=>d.open=false);
 applyFilters();
}
function exportAssessment(){
 const payload={assessment:state,questionBank:questionSnapshot};
 const embeddedJSON=JSON.stringify(payload).replace(/</g,'\\u003c');
 // The same rendering helpers are embedded in every standalone report.
 const helpers=[esc,evidenceLinks,rows,counts,categorySummary,summary,reportSection,orderedSkills,chips].map(fn=>fn===esc?'const esc='+fn.toString()+';':fn.toString()).join('\n');
 const runtime=helpers+'\n'+renderStandaloneReport.toString()+'\nrenderStandaloneReport();';
 // Helpers close over the report data within a single function scope.
 const reportRuntime='(function(){const payload=JSON.parse(document.getElementById("assessment-data").textContent);const state=payload.assessment;const BANK=payload.questionBank.map(s=>({...s,questions:s.questions.filter(q=>q.active!==false)})).filter(s=>s.questions.length);const LEVELS='+JSON.stringify(LEVELS)+';const skillIndex=new Map();for(const s of payload.questionBank)for(const q of s.questions)skillIndex.set(q.id,{category:s.title,text:q.text,order:skillIndex.size});'+runtime+'})();';
 const definitions=document.querySelector('.definitions').outerHTML;
 const styles=reportCSS+reportCategoryCSS+'.report-filters{display:flex;gap:12px;flex-wrap:wrap}.report-filters label{display:flex;gap:5px;align-items:center}.report-filters .choice{padding:4px 10px}.report-filters .unanswered{background:#e3e8ed;color:#465362}.report .question[hidden]{display:none}';
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mechatronics Skills Assessment Report</title><style>'+styles+'</style></head><body><main class="report" id="report"></main><template id="report-definitions">'+definitions+'</template><script type="application/json" id="assessment-data">'+embeddedJSON+'</script><script>'+reportRuntime+'</script><noscript>Enable JavaScript to view the assessment report.</noscript></body></html>';
 download(html,'html','text/html');
}
$('html').onclick=exportAssessment;
$('notes').addEventListener('change',e=>{
 if(!e.target.id.startsWith('skill-'))return;
 const i=Number(e.target.id.split('-')[1]),id=e.target.value;
 if(ids.has(id)&&!state.examples[i].skillIds.includes(id)){state.examples[i].skillIds.push(id);updateSkills(i)}
});
$('notes').addEventListener('click',e=>{
 const button=e.target.closest('button[data-remove]');
 if(!button)return;
 const i=Number(button.dataset.example);
 state.examples[i].skillIds=state.examples[i].skillIds.filter(id=>id!==button.dataset.remove);
 updateSkills(i);$('skill-'+i).focus();
});
async function init(){
 for(const id of ['name','date','additional','import','html'])$(id).disabled=true;
 try{
 const [bankResponse,cssResponse]=await Promise.all([fetch('questions.json'),fetch('styles.css')]);
 if(!bankResponse.ok||!cssResponse.ok)throw Error('Unable to load assessment files.');
 const all=await bankResponse.json();questionSnapshot=all;reportCSS=await cssResponse.text();
 for(const section of all){
  for(const q of section.questions){skillIndex.set(q.id,{category:section.title,text:q.text,order:skillIndex.size})}
  const questions=section.questions.filter(q=>q.active!==false);
  if(questions.length)BANK.push({...section,questions});
 }
 for(const section of BANK)for(const q of section.questions)ids.add(q.id);
 total=ids.size;
 try{const stored=localStorage.getItem(KEY);if(stored)state=normalize(JSON.parse(stored))}catch{$('status').textContent='Local assessment could not be restored. You can import a previous HTML assessment.'}
 render();$('questions').setAttribute('aria-busy','false');
 for(const id of ['name','date','additional','import','html'])$(id).disabled=false;
 }catch(err){$('status').textContent=err.message;$('questions').textContent='The assessment could not be loaded. Reload the page to try again.';for(const id of ['import','html'])$(id).disabled=true}
}
init();
