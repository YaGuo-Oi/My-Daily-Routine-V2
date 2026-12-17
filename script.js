// D3 loads the CSV and binds one record to each calendar cell.
const months = ['September','October','November','December'];
const metrics = [{key:'sleep',label:'Sleep Duration',max:600,symbol:'☾'},{key:'walk',label:'Dog Walking',max:150,symbol:'paw'}];
let month=10, selected='2026-11-18', filter='all', records=new Map();
const keyFor=(m,d)=>`2026-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const format=v=>v===null?'No record':`${Math.floor(v/60)}h ${String(v%60).padStart(2,'0')}m`;
const dateLabel=k=>new Date(k+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
const value=v=>v===''?null:Number(v);
// Prefer a day with both activities, then a day with one, then any recorded day.
function defaultDay(m){
 const days=[...records.values()].filter(r=>r.date.startsWith(keyFor(m,1).slice(0,7)));
 return (days.find(r=>r.sleep!==null&&r.walk!==null&&r.status!=='invalid')
 ||days.find(r=>r.sleep!==null||(r.walk!==null&&r.status!=='invalid'))
 ||days[0])?.date || keyFor(m,1);
}
// Calculate monthly totals, daily averages and recording coverage.
function monthlyStats(rows, key){
 const valid=rows.filter(r=>Number.isFinite(r[key])&&r[key]>=0&&(key!=='walk'||r.status!=='invalid'));
 const total=valid.reduce((sum,r)=>sum+r[key],0);
 return {total:valid.length?total:null,average:valid.length?Math.round(total/valid.length):null,valid:valid.length,unavailable:rows.length-valid.length,days:rows.length};
}
function renderSummary(){
 const rows=[...records.values()].filter(r=>r.date.startsWith(keyFor(month,1).slice(0,7)));
 const last=rows.at(-1)?.date;
 const period=rows.length?months[month-8]+' '+Number(rows[0].date.slice(-2))+'–'+Number(last.slice(-2))+', 2026 · '+rows.length+' days in collection period':'No dates in collection period';
 d3.select('#summary-period').text(period);
 const data=metrics.map(m=>({...m,...monthlyStats(rows,m.key)}));
 const cards=d3.select('#summary-cards').selectAll('.summary-card').data(data,d=>d.key).join('article').attr('class',d=>'summary-card '+d.key);
 cards.each(function(d){
  const card=d3.select(this);
  card.selectAll('*').remove();
  card.append('h3').text(d.label);
  const numbers=card.append('div').attr('class','summary-numbers');
  [{label:'Total recorded',value:d.total},{label:'Average per recorded day',value:d.average}].forEach(item=>{
   const block=numbers.append('div');
   block.append('div').attr('class','summary-label').text(item.label);
   block.append('div').attr('class','summary-value').text(item.value===null?'—':format(item.value));
  });
  const coverage=card.append('div').attr('class','summary-coverage');
  coverage.append('div').attr('class','coverage-label').text(d.valid+' of '+d.days+' days recorded');
  const track=coverage.append('div').attr('class','coverage-track').attr('role','img').attr('aria-label',d.valid+' of '+d.days+' days have valid records');
  track.append('div').attr('class','coverage-valid').style('width',(d.days?d.valid/d.days*100:0)+'%');
  coverage.append('div').attr('class','coverage-unavailable').text(d.unavailable+' unavailable '+(d.unavailable===1?'day':'days'));
 });
}

function render(){
 renderSummary();
 d3.select('#months').selectAll('button').data(months).join('button').text(d=>d).attr('class',(d,i)=>i+8===month?'active':null).attr('aria-pressed',(d,i)=>i+8===month).on('click',(e,d)=>{month=months.indexOf(d)+8;selected=defaultDay(month);render();});
 d3.select('#filters').selectAll('button').data([{id:'all',name:'All'},{id:'sleep',name:'Sleep'},{id:'walk',name:'Walking'}]).join('button').text(d=>d.name).attr('class',d=>d.id===filter?'active':null).attr('aria-pressed',d=>d.id===filter).on('click',(e,d)=>{filter=d.id;render();});
 d3.select('#month-title').text(months[month-8]+' 2026');
 const offset=new Date(2026,month,1).getDay(), count=new Date(2026,month+1,0).getDate();
 const cells=[...Array(offset).fill(null),...d3.range(1,count+1).map(day=>({day,key:keyFor(month,day),record:records.get(keyFor(month,day))}))];
 const grid=d3.select('#calendar');grid.selectAll('*').remove();
 cells.forEach(c=>{if(!c){grid.append('div').attr('class','blank');return;}
 const b=grid.append('button').attr('class','day'+(c.key===selected?' selected':'')).attr('aria-pressed',c.key===selected).attr('aria-label',dateLabel(c.key)+(c.record?`, sleep ${format(c.record.sleep)}, walking ${c.record.status==='invalid'?'invalid record':format(c.record.walk)}`:', outside recording period')).property('disabled',!c.record).on('click',()=>{selected=c.key;render();grid.selectAll('button').filter(function(){return this.getAttribute('aria-pressed')==='true';}).node()?.focus();});
 b.append('span').attr('class','day-number').text(c.day);if(!c.record)return;
 const bars=b.append('div').attr('class','bars');metrics.filter(m=>filter==='all'||m.key===filter).forEach(m=>{const v=c.record[m.key];bars.append('div').attr('class','track').append('div').attr('class','bar '+(v===null?'missing':m.key)).style('width',v===null?'100%':d3.scaleLinear().domain([0,m.max]).range([0,100]).clamp(true)(v)+'%');});
 });
 d3.select('#day-title').text(dateLabel(selected));const r=records.get(selected);const details=d3.select('#details');details.selectAll('*').remove();if(!r)return;
 metrics.forEach(m=>{const v=r[m.key],invalid=m.key==='walk'&&r.status==='invalid';const card=details.append('div').attr('class','detail '+(v===null?'unavailable':m.key));const symbol=card.append('span').attr('class','symbol').attr('aria-hidden','true');
 if(m.key==='walk'){
 const svg=symbol.append('svg').attr('viewBox','0 0 24 24').attr('width',24).attr('height',24).attr('fill','currentColor');
 svg.append('path').attr('d','M12 11c-2.2 0-3.4 2.4-5.4 4.3C3.8 18 6 21 9 20c2-.7 4-.7 6 0 3 1 5.2-2 2.4-4.7C15.4 13.4 14.2 11 12 11Z');
 [[5,9,-25],[9.5,5.5,-10],[14.5,5.5,10],[19,9,25]].forEach(([x,y,a])=>svg.append('ellipse').attr('cx',x).attr('cy',y).attr('rx',2.1).attr('ry',3).attr('transform',`rotate(${a} ${x} ${y})`));
 }else{symbol.text(m.symbol);}card.append('div').attr('class','detail-label').text(m.label);card.append('div').attr('class','detail-value').text(invalid?'Invalid record':format(v));card.append('p').text(invalid?'Suspected timer error':v===null?'Not recorded':m.key==='sleep'?'Recorded time asleep':'Recorded outdoor walking');});
}
async function init(){try{if(typeof d3==='undefined')throw Error('D3 could not load. Check your internet connection.');const rows=await d3.csv('data.csv',d=>({date:d.date,sleep:value(d.sleep_minutes),walk:value(d.dog_walking_minutes),status:d.walking_status}));records=new Map(rows.map(d=>[d.date,d]));selected=defaultDay(month);render();}catch(e){document.querySelector('#error').textContent='Unable to load the calendar. Open this project using Live Server and check your internet connection. '+e.message;}}
init();
