'use strict';
function playerCity(){return cities[room?(shops[room.id].city||'capital'):cityAt(player.x,player.y)]||cities.capital}
function nearPlayerTiles(){return [[0,0],...moves].map(([dx,dy])=>({x:player.x+dx,y:player.y+dy})).filter(p=>inside(p.x,p.y)).sort((a,b)=>a.y*W+a.x-b.y*W-b.x).map(p=>({...p,t:at(p.x,p.y)}))}
function atCommissionBoard(){const city=playerCity();if(room)return kind(room.id)==='market'&&atCounter()&&ownerPresent(room.id);return Math.abs(player.x-city.x)+Math.abs(player.y-city.y)<=2||nearPlayerTiles().some(p=>p.t.type==='hall'||p.t.type==='building-part'&&at(p.t.anchorX,p.t.anchorY)?.type==='hall')}
function expirePlayerContract(){if(!player?.contract)return;syncCity();if(GenesisContracts.settle(player,cities,minutes())){loadCity(cities[activeCity]);note('市民委託已到期，預留酬金退回城市')}}
function acceptCommission(){if(mode!=='player'||jumping||transitioning||!atCommissionBoard())return;syncCity();const city=playerCity(),pop=npcs.filter(n=>(n.city||'capital')===city.id).length,offer=GenesisContracts.offers(city,pop,time).find(o=>o.key===$('commissionGood').value);const ok=GenesisContracts.accept(player,city,offer,minutes());loadCity(cities[activeCity]);$('lifeMessage').textContent=ok?'已接受委託，兩天內帶物資回來交付。':'目前沒有可接受的委託、今日已領取，或城市公庫不足。';renderPlayerLife()}
function deliverCommission(){if(mode!=='player'||!atCommissionBoard()||player.contract?.city!==playerCity().id)return;syncCity();const ok=GenesisContracts.settle(player,cities,minutes(),true);loadCity(cities[activeCity]);$('lifeMessage').textContent=ok?'交付完成，已取得酬金與城市聲望。':'物資不足或委託已到期。';renderPlayerLife()}
function cancelCommission(){syncCity();if(GenesisContracts.cancel(player,cities)){loadCity(cities[activeCity]);$('lifeMessage').textContent='委託已取消，酬金退回城市。'}renderPlayerLife()}
function talkToResident(n=null){if(mode!=='player'||jumping||transitioning)return;if(!n)n=interactionResident();if(!n){$('lifeMessage').textContent='請走近居民，或到商鋪櫃台與店主交談。';return}const today=Math.floor(minutes()/1440);if(n.lastPlayerTalkDay!==today){n.playerAffinity=Math.min(100,(n.playerAffinity||0)+1);n.lastPlayerTalkDay=today}selected=n;art.trigger(player,'talk',n,1400);art.trigger(n,'talk',player,1400);const city=cities[n.city||'capital'];const hint=coldWeather()?'天冷了，記得去裁縫店買外套。':city.waterSupply<40?'城裡缺水，請留意健康和診所。':city.wood<50?'城裡正缺建材，可以到市民委託看看。':'我正在'+n.action+'。';GenesisVillage.ensure(n,seed);const personal=n.age<6?'我想和家人待在一起。':n.age<18?'希望今天能學到新東西，也能和朋友玩。':n.age>=65?'有空來坐坐，聊聊村裡的近況吧。':({diligent:'我喜歡把今天的工作做好。',social:'傍晚有空，來和鄰居聊聊吧。',family:'忙完以後，我想回家陪伴家人。',curious:'我想多學一點，有空就去圖書館。'})[n.personality];$('lifeMessage').textContent=n.name+'（'+n.job+'）：'+personal+'\n'+hint+'\n熟悉度 '+(n.playerAffinity||0)+(n.playerAffinity>=20?'・朋友':n.playerAffinity>=5?'・熟人':'');note('與 '+n.name+' 交談');renderPlayerLife()}
let commissionMenuSignature='';
function renderPlayerLife(){if(!player||!cities.capital)return;syncCity();const c=playerCity(),order=player.contract,pop=npcs.filter(n=>(n.city||'capital')===c.id).length,offers=GenesisContracts.offers(c,pop,time),signature=c.id+'|'+offers.map(o=>o.key+o.quantity+o.reward+(c.treasury>=o.reward)).join('|');if(signature!==commissionMenuSignature){const previous=$('commissionGood').value;commissionMenuSignature=signature;$('commissionGood').replaceChildren();for(const o of offers){const op=document.createElement('option');op.value=o.key;op.textContent=GenesisContracts.names[o.key]+' '+o.quantity+' → '+o.reward+' G'+(c.treasury<o.reward?'（公庫不足）':'');op.disabled=c.treasury<o.reward;$('commissionGood').append(op)}if(offers.some(o=>o.key===previous))$('commissionGood').value=previous}
 $('lifeReport').textContent=c.name+'｜聲望 '+(player.reputation?.[c.id]||0)+'\n背包：糧食 '+player.food+'、木材 '+player.wood+'、礦石 '+(player.ore||0)+'、纖維 '+player.fiber+'\n金幣 '+player.gold+' G｜體力 '+Math.round(player.energy)+'｜健康 '+Math.round(player.health??100)+'\n'+(order?'委託：'+cities[order.city].name+' 需要 '+GenesisContracts.names[order.key]+' '+order.quantity+'｜酬金 '+order.reward+' G\n剩餘 '+Math.max(0,order.expires-minutes())+' 遊戲分鐘':'目前沒有承接委託。'+(!offers.length?'本城物資充足，暫無採購需求。':''));
 const enabled=mode==='player'&&!jumping&&!transitioning,board=atCommissionBoard();$('acceptCommission').disabled=!enabled||!board||!!order||!offers.some(o=>o.key===$('commissionGood').value&&c.treasury>=o.reward)||c.lastContractDay===Math.floor(minutes()/1440);$('deliverCommission').disabled=!enabled||!board||!order||order.city!==c.id;$('cancelCommission').disabled=!order||jumping;$('talkResident').disabled=!enabled;const recipient=interactionResident(),giftDone=recipient?.lastGiftDay===Math.floor(minutes()/1440);$('giftResident').disabled=!enabled||!recipient||player.food<1||giftDone;$('giftResident').textContent=giftDone?'今天已送過禮物':'贈送附近居民 1 份糧食';$('donateResource').disabled=!enabled||!board;renderNearbyContext();$('boardHint').textContent=mode!=='player'?'降臨世界後可接取委託與交談。':board?'可在此辦理委託。':'到城市中心、議事廳旁或市集櫃台辦理委託。';}
function setupPlayerLife(){ $('giftResident').onclick=giftResident;$('donateResource').onclick=donateResource; $('acceptCommission').onclick=acceptCommission;$('deliverCommission').onclick=deliverCommission;$('cancelCommission').onclick=cancelCommission;$('talkResident').onclick=()=>talkToResident()}

function interactionResident(){
 if(room)return atCounter()&&ownerPresent(room.id)?npcIndex.get(shops[room.id].owner):null;
 if(selected&&!indoorNPC(selected)&&adjacent(player,selected))return selected;
 return npcs.find(n=>!indoorNPC(n)&&adjacent(player,n))||null;
}
function giftResident(){
 if(mode!=='player'||jumping||transitioning)return;
 const resident=interactionResident(),today=Math.floor(minutes()/1440);
 if(!resident||player.food<1){$('lifeMessage').textContent='帶著糧食走近居民，或到店鋪櫃台贈禮。';return}
 if(resident.lastGiftDay===today){$('lifeMessage').textContent=resident.name+' 今天已收過禮物。';return}
 player.food--;resident.hunger=Math.max(0,resident.hunger-12);resident.playerAffinity=Math.min(100,(resident.playerAffinity||0)+2);resident.lastGiftDay=today;selected=resident;art.trigger(resident,'eat',player,1200);
 $('lifeMessage').textContent=resident.name+' 收下糧食，飢餓減少。\n熟悉度 '+resident.playerAffinity+'（每日可送一次）';renderPlayerLife();
}
function donateResource(){
 if(mode!=='player'||jumping||transitioning||!atCommissionBoard())return;
 const key=$('donationGood').value,quantity=Number($('donationQuantity').value);
 if(!Object.hasOwn(GenesisContracts.names,key)||!Number.isInteger(quantity)||quantity<1||quantity>100||(player[key]||0)<quantity){$('lifeMessage').textContent='請輸入 1–100 的整數，並確認背包物資足夠。';return}
 syncCity();const city=playerCity(),today=Math.floor(minutes()/1440);
 player[key]-=quantity;city[key]+=quantity;player.lastDonationDay??={};player.reputation??={};
 if(quantity>=5&&player.lastDonationDay[city.id]!==today){player.lastDonationDay[city.id]=today;player.reputation[city.id]=(player.reputation[city.id]||0)+1}
 loadCity(cities[activeCity]);$('lifeMessage').textContent='已捐助 '+city.name+' '+GenesisContracts.names[key]+' '+quantity+'，納入城市庫存供居民使用。';renderPlayerLife();
}
function renderNearbyContext(){
 if(mode!=='player'){$('nearbyReport').textContent='降臨後可用 WASD 移動，E 互動；走近居民交談、贈禮，或到市集與城市中心參與生活。';return}
 const resident=interactionResident(),buildings=room?[def(room.id).name]:nearPlayerTiles().map(p=>p.t.type==='building-part'?at(p.t.anchorX,p.t.anchorY).type:p.t.type).filter(type=>type==='house'||type==='hall'||isShop(type));
 const names=buildings.map(type=>shopDefs[type]?.name||({'house':'住宅','hall':'議事廳'})[type]||type);
 $('nearbyReport').textContent=(resident?'附近居民：'+resident.name+'｜'+resident.action+'\n':'')+(names.length?'附近建築：'+[...new Set(names)].join('、')+'\n':'')+(room?'櫃台前 E 交易，門口 E 離開。':'城市中心／議事廳可交委託與捐助；營業商鋪旁 E 進入。');
}
function renderAssetStatus(){
 const status=assets.audit(),coverage=assets.coverage();
 const note=status.error?'素材載入異常，使用備援圖形。':status.waiting?'未通過驗收的素材保留既有圖形。':status.loading?'正在載入本版素材。':'本版正式角色、地形與建築已載入。';
 $('assetReport').textContent='已載入 '+status.ready+'｜載入中 '+status.loading+'｜待素材接收／驗收 '+status.waiting+'｜錯誤 '+status.error+'\n正式圖格 '+coverage.formalReady+'｜待完整美術驗收 '+coverage.formalWaiting+'\n'+note+'正式美術由 ChatGPT 製作；載入成功不代表全部製作清單完成。';
}
function setArtIcon(node,id,group='ui'){
 if(!node?.dataset||!GENESIS_ASSETS[group]?.[id])return;
 node.dataset.artIcon=id;node.dataset.artGroup=group;
 if(!node.style?.setProperty)return;
 const asset=assets.get(group,id);if(!asset)return;
 const d=asset.def,key=d.src+':'+(d.sourceX||0)+':'+(d.sourceY||0);
 if(node.dataset.artPainted===key)return;
 const scale=18/d.frameWidth;
 node.style.setProperty('--art-src','url("'+new URL(d.src,document.baseURI).href+'")');
 node.style.setProperty('--art-size',(d.imageWidth??d.frameWidth*d.columns)*scale+'px '+(d.imageHeight??d.frameHeight*d.rows)*scale+'px');
 node.style.setProperty('--art-position',-(d.sourceX||0)*scale+'px '+-(d.sourceY||0)*scale+'px');
 node.classList.add('art-icon-label');node.dataset.artPainted=key;
}
function refreshArtUI(){
 const icons={openSaves:'save',save:'save',load:'load',exportSave:'export',acceptCommission:'commission',deliverCommission:'deliver',
  talkResident:'talk',giftResident:'gift',donateResource:'donate',locateResident:'inspect',foundCity:'city',festival:'festival',
  'tab-people':'people','tab-economy':'economy','tab-cities':'city','tab-research':'research','tab-life':'reputation','tab-policy':'policy',pause:paused?'play':'pause'};
 for(const [id,icon] of Object.entries(icons))setArtIcon($(id),icon);
 if($('importSave')?.closest)setArtIcon($('importSave').closest('label'),'import');
 const target=cities[selectedCity]?.research?.target;
 if(target)setArtIcon($('researchReport'),({agriculture:'irrigation',roads:'logistics'})[target]||target);
 setArtIcon($('weatherStatus'),'weather');
 for(const node of document.querySelectorAll('[data-art-icon]'))setArtIcon(node,node.dataset.artIcon,node.dataset.artGroup);
}
