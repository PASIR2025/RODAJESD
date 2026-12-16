import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../control.html',import.meta.url),'utf8');
const code=source.slice(source.indexOf('  const logoMaps='),source.indexOf('  function logoFields('));
const api=vm.runInNewContext(code+';({controllerTerms,logoSupplyOk,logoPrimaryOk,logoMaps})',{
  controllerInputs:e=>Array.from({length:e.type==='logo_dm8'?4:8},(_,i)=>'I'+(i+1)),
  controllerOutputs:()=>['Q1','Q2','Q3','Q4'],
  logoAM2Addressing:()=>[{n:1,ai:'AI1'},{n:2,ai:'AI2'}],
  logoAM2AQAddressing:()=>[{n:1,aq:'AQ1'},{n:2,aq:'AQ2'}]
});
const sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
for(const file of [...Object.keys(api.logoMaps).map(k=>k+'.png'),'power.svg']){
  assert(existsSync(new URL('../assets/logo/'+file,import.meta.url)));
  assert(sw.includes('./assets/logo/'+file));
}
for(const type of ['plc_logo8','logo_dm8'])for(const logoGeneration of [8,9]){
  const e={type,logoGeneration,w:410,h:451};
  const low=api.controllerTerms(e);
  assert.equal(low.length,type==='plc_logo8'?19:14);
  assert.equal(new Set(low.map(t=>t.id)).size,low.length);
  assert.equal(low.filter(t=>t.kind==='q').length,8);
  assert(api.logoSupplyOk(e,{voltage:12,kind:'DC'}));
  assert(api.logoSupplyOk(e,{voltage:24,kind:'DC'}));
  assert(!api.logoSupplyOk(e,{voltage:24,kind:'DC',polarity:'-/+'}));
  assert(!api.logoSupplyOk(e,{voltage:230,kind:'AC'}));
  e.logoVoltage='230';
  const high=api.controllerTerms(e);
  if(type==='plc_logo8')for(const pins of [low,high]){
    assert.equal(pins[1].x-pins[0].x,41);
    assert.equal(pins[0].id,'L+');
    assert.equal(pins[1].id,'M');
  }
  assert.deepEqual(high.map(t=>t.id),low.map(t=>t.id));
  assert.equal(high[0].label,'L');
  assert.equal(high[1].label,'N');
  assert(api.logoSupplyOk(e,{voltage:220,kind:'AC'}));
  assert(!api.logoSupplyOk(e,{voltage:24,kind:'DC'}));
  for(const t of [...low,...high])assert(t.x>=0&&t.x<=410&&t.y>=0&&t.y<=451);
}
assert(api.logoPrimaryOk({type:'logo_power'},{kind:'AC',voltage:230}));
assert(!api.logoPrimaryOk({type:'logo_power'},{kind:'AC',voltage:24}));
for(const mode of ['current','voltage']){
  const t=api.controllerTerms({type:'logo_am4',logoSignal:mode,w:410,h:451});
  assert.equal(t.length,18);
  assert.equal(t.filter(x=>x.kind==='analog-'+mode).length,2);
  assert.equal(t.filter(x=>x.kind==='analog-output-'+mode).length,2);
}
console.log('OK · LOGO! 8/9, alimentación, bornes, módulos y caché');

const state={elements:[]};
const dock=vm.runInNewContext(source.slice(source.indexOf('  function logoModule('),source.indexOf('  function elementSnapPosition('))+
  source.match(/  function controllerPowerMapFromSets.*$/m)[0]+';({logoDock,linkLogo,logoOwner,power:controllerPowerMapFromSets})',{
  state,W:5000,snapRadius:()=>12,part:type=>({type,special:'controller',expansion:type.startsWith('logo_')}),
  isPremiumLockedElement:()=>false,controllerConfig:()=>({}),nodeKey:id=>id,
  electricalSupplyBetween:(g,id)=>g[id],logoKey:()=>true,logoSupplyOk:(_,s)=>!!s
});
const a={type:'plc_logo8',x:20,y:50,w:410,id:'a'},b={...a,id:'b',y:600,logoGeneration:9};
state.elements.push(a,b);
let left=b;
const supply={a:true};
for(const type of ['logo_dm8','logo_am2','logo_dm16','logo_am4','logo_am2_rtd','logo_am2_aq']){
  const m={id:type,type,w:205};
  const hit=dock.logoDock(m,left.x+left.w-10,left.y+9);
  assert.equal(hit.x,left.x+left.w);
  assert.equal(hit.y,b.y);
  Object.assign(m,hit);
  dock.linkLogo(m);
  state.elements.push(m);
  assert.equal(dock.logoOwner(m),b);
  assert(m.coupled);
  if(type==='logo_dm8')assert.equal(m.logoGeneration,9);
  supply[m.id]=true;
  assert.equal(dock.power(null,null,supply)[m.id],false);
  assert.equal(dock.power(null,null,{...supply,b:true})[m.id],true);
  left=m;
}
left.x+=80;
dock.linkLogo(left);
assert.equal(left.coupled,false);
console.log('OK · alineación, cadena de ampliaciones y alimentación independiente de dos CPU');
