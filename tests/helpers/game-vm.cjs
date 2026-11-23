const fs=require('node:fs'),vm=require('node:vm');
module.exports=function(seed=7){
 let random=seed;const math=Object.create(Math);math.random=()=>((random=(random*1664525+1013904223)>>>0)/4294967296);
 const ctx=new Proxy({measureText:()=>({width:0})},{get:(t,p)=>t[p]||(()=>{})}),els={};let serial=0;
 function el(id){return els[id]??={id,textContent:'',value:'10',options:[],hidden:true,disabled:false,open:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,addEventListener(){},append(){},replaceChildren(){},setAttribute(){},focus(){},showModal(){this.open=true},close(){this.open=false},getBoundingClientRect(){return {left:0,top:0,width:960,height:576}}}}
 const document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el('generated-'+serial++),activeElement:null};
 const sandbox={document,window:{addEventListener(){}},Image:function(){},performance:{now:()=>Date.now()},setInterval(){},requestAnimationFrame(){},setTimeout,localStorage:{data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]||null}},confirm:()=>true,console,Math:math,Map,Set,Int32Array,Promise};
 sandbox.window.window=sandbox.window;vm.createContext(sandbox);
 for(const f of ['assets/manifest.js','js/assets.js','js/art.js','js/motion.js','js/clock.js','js/worldgen.js','js/city.js','js/storage.js','js/world-index.js','js/simulation.js','js/input.js','js/contracts.js','js/player-life.js','js/village.js','js/chunks.js','js/civilization.js','js/regions.js','js/economy.js','js/render.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox,{filename:f});
 Object.assign(sandbox,sandbox.window);
 for(const f of ['js/game.js','js/scenes.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox,{filename:f});
 const run=code=>vm.runInContext(code,sandbox);run('startGame()');return {run,el,sandbox};
};
