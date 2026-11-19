(function(root){
'use strict';
const zones={auto:{name:'自動規劃',color:'#a8b49b'},residential:{name:'住宅',color:'#6fa876'},agriculture:{name:'農業',color:'#d7ba61'},commercial:{name:'商業',color:'#7d9ed4'},industry:{name:'工坊',color:'#ba8f68'},public:{name:'公共設施',color:'#b18bca'},green:{name:'保留綠地',color:'#42855d'}};
const zoneFor=type=>type==='house'?'residential':type==='farm'?'agriculture':type==='smith'||type==='tailor'?'industry':['hall','library','school','clinic'].includes(type)?'public':'commercial';
function preferred(x,y){if(y<10)return 'agriculture';if(y>14)return 'residential';return x>30?'industry':'commercial'}
function accepts(tile,type){return !tile.zone||tile.zone==='auto'||tile.zone===zoneFor(type)}
function daily(shops,treasury,policy){let tax=0,spent=0;const rate={low:.05,normal:.12,high:.22}[policy.tax]??.12,budget={low:0,normal:5,high:12}[policy.services]??5;
 for(const sh of Object.values(shops)){
  const sales=sh.sales||0,delta=Math.max(0,sales-(sh.previousSales||0));sh.previousSales=sales;
  const stock=Object.values(sh.stock).reduce((a,b)=>a+b,0);sh.priceFactor=Math.max(.8,Math.min(1.2,(sh.priceFactor||1)+(delta>8?.03:stock>8?-.03:0)));
  const levy=Math.floor(Math.max(0,sh.cash-40)*rate);sh.cash-=levy;treasury+=levy;tax+=levy;
  if(['school','clinic','library'].includes(sh.type)){const grant=Math.min(budget,treasury);treasury-=grant;sh.cash+=grant;spent+=grant;const upkeep=Math.min(2,sh.cash);sh.cash-=upkeep;}
 }
 return {treasury,tax,spent};
}
root.GenesisCity={zones,zoneFor,preferred,accepts,daily};
})(typeof window==='undefined'?globalThis:window);
