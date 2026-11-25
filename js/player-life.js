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
function setupPlayerLife(){setupAgricultureUI();setupFreightUI(); $('giftResident').onclick=giftResident;$('donateResource').onclick=donateResource; $('acceptCommission').onclick=acceptCommission;$('deliverCommission').onclick=deliverCommission;$('cancelCommission').onclick=cancelCommission;$('talkResident').onclick=()=>talkToResident()}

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

function agricultureSelect(id,entries,value,onchange){
 const select=document.createElement('select');select.id=id;select.setAttribute('aria-label',id.startsWith('crop')?'種植作物':'飼養動物');
 for(const [key,d] of Object.entries(entries)){const option=document.createElement('option');option.value=key;option.textContent=d.name;select.append(option)}
 select.value=value;select.onchange=()=>onchange(select.value);return select;
}
function setupAgricultureUI(){
 const section=document.createElement('section');section.className='agriculture-panel';section.id='agriculturePanel';
 section.innerHTML='<h3>田園與牧場</h3><p id="agricultureReport" class="report"></p><details><summary>管理作物與牲畜</summary><div id="agricultureChoices" class="agriculture-choices"></div><p id="cropDescription" class="muted"></p><button id="placePasture">選擇位置建造牧場</button><p id="pastureCost" class="muted"></p><label>本城牧場<select id="pastureSelect" aria-label="本城牧場"></select></label><p id="pastureReport" class="report"></p><div class="agriculture-actions"><button id="locatePasture">查看牧場</button><button id="feedPasture">餵養</button><button id="collectPasture">收取畜產</button><button id="cullPasture">出欄一隻成畜</button></div><p class="muted">降臨後走到牧場入口旁操作，每次消耗2體力。牧草供應飼料；不足時可用糧食。出欄保留一對成年種畜。</p></details><p id="agricultureMessage" role="status"></p>';
 const panel=$('panel-economy');if(panel.prepend)panel.prepend(section);else panel.append(section);
 const feed=document.createElement('option');feed.value='feed';feed.textContent='飼料';$('tradeGood').append(feed);
 const brand=document.querySelector?.('.brand p');if(brand)brand.textContent='文明起源 ／ 農牧生活 · v0.10';
 $('placePasture').onclick=()=>{if(mode!=='god'||jumping)return;tool='pasture';controls();$('hint').textContent='請點同城2×2空地的左下角建造'+GenesisAgriculture.livestock[player.livestockChoice].building+'。'};
 $('pastureSelect').onchange=()=>renderAgriculture();
 $('locatePasture').onclick=()=>{const p=selectedPasture();if(p&&mode==='god'){cam.x=p.x+.5;cam.y=p.y+.5;cam.z=Math.max(1,cam.z)}};
 for(const [id,kind] of [['feedPasture','feed'],['collectPasture','collect'],['cullPasture','cull']])$(id).onclick=()=>{playerPastureAction(kind);renderAgriculture()};
}
function addAgricultureControls(){
 if(room||!player)return;
 const crop=agricultureSelect('cropTool',GenesisAgriculture.crops,player.cropChoice,key=>{player.cropChoice=key;renderAgriculture()});
 $('tools').append(crop);
 if(mode==='god')$('tools').append(agricultureSelect('livestockTool',GenesisAgriculture.livestock,player.livestockChoice,key=>{player.livestockChoice=key;renderAgriculture()}));
}
function selectedPasture(){const id=mode==='god'?selectedCity:playerCity().id;return agricultureOverview(id).pens.find(p=>p.tile.ranch.id===$('pastureSelect').value)||null}
let agricultureChoicesPlayer=null;
function renderAgriculture(){
 if(!player||!cities.capital)return;
 const id=mode==='god'?selectedCity:playerCity().id,c=cities[id],a=GenesisAgriculture.ensureCity(c),data=agricultureOverview(id);
 if(agricultureChoicesPlayer!==player){
  agricultureChoicesPlayer=player;$('agricultureChoices').replaceChildren();
  $('agricultureChoices').append(agricultureSelect('cropChoice',GenesisAgriculture.crops,player.cropChoice,key=>{player.cropChoice=key;controls();renderAgriculture()}),agricultureSelect('livestockChoice',GenesisAgriculture.livestock,player.livestockChoice,key=>{player.livestockChoice=key;controls();renderAgriculture()}));
 }
 for(const key of ['cropChoice','cropTool']){const select=$(key);if(select)select.value=player.cropChoice;}
 for(const key of ['livestockChoice','livestockTool']){const select=$(key);if(select)select.value=player.livestockChoice;}
 const d=GenesisAgriculture.crop(player.cropChoice),species=GenesisAgriculture.livestock[player.livestockChoice],counts=Object.entries(data.counts).map(([k,n])=>GenesisAgriculture.crop(k).name+' '+n).join('、');
 $('agricultureReport').textContent=c.name+'｜農田 '+data.farms+' 塊｜牧場 '+data.pens.length+' 座\n'+(counts||'尚無農田')+'\n城市飼料 '+a.feed.toFixed(1)+'｜牲畜 '+data.pens.reduce((n,p)=>n+p.tile.ranch.animals.length,0)+' 隻\n累計：蛋 '+a.production.eggs+'、奶 '+a.production.milk+'、羊毛 '+a.production.wool+'、肉 '+a.production.meat+(mode==='player'?'\n背包飼料 '+(player.feed||0).toFixed(1):'');
 $('cropDescription').textContent=d.name+'：'+(d.feed?'收成為飼料，供牲畜使用。':'收成納入糧食，產量倍率 '+d.yield+'。')+'生長速度 '+d.rate+' 倍，隨季節'+(d.water?'與灌溉':'')+'變化。選定作物用於新農田，既有農田保留原種植。';
 $('pastureCost').textContent=species.building+'：2×2空地，木材24＋支路每格1、公庫'+species.price*2+'G、初始飼料'+Math.ceil(species.feed*4)+'；購入一對成年種畜，最多'+species.capacity+'隻。';
 $('placePasture').disabled=mode!=='god'||jumping||transitioning;
 const previous=$('pastureSelect').value,signature=id+'|'+data.pens.map(p=>p.tile.ranch.id+':'+p.tile.ranch.animals.length).join('|');
 if($('pastureSelect').dataset.signature!==signature){$('pastureSelect').dataset.signature=signature;$('pastureSelect').replaceChildren();for(const p of data.pens){const option=document.createElement('option'),pen=p.tile.ranch;option.value=pen.id;option.textContent=GenesisAgriculture.livestock[pen.species].building+' ('+p.x+','+p.y+') · '+pen.animals.length+'隻';$('pastureSelect').append(option)}$('pastureSelect').value=data.pens.some(p=>p.tile.ranch.id===previous)?previous:data.pens[0]?.tile.ranch.id||''}
 const point=selectedPasture(),pen=point?.tile.ranch;
 $('pastureReport').textContent=pen?GenesisAgriculture.livestock[pen.species].name+' '+pen.animals.length+'隻｜成年 '+pen.animals.filter(an=>an.age>=GenesisAgriculture.livestock[pen.species].mature).length+'隻\n飼槽 '+pen.feed.toFixed(1)+'｜每日需 '+GenesisAgriculture.dailyFeed(pen).toFixed(1)+'\n待收：'+Object.entries(pen.products).map(([k,n])=>GenesisAgriculture.productNames[k]+' '+n).join('、')+'\n'+(pen.animals.length?'平均健康 '+Math.round(pen.animals.reduce((n,an)=>n+an.health,0)/pen.animals.length)+'%｜平均飢餓 '+Math.round(pen.animals.reduce((n,an)=>n+an.hunger,0)/pen.animals.length)+'%':'牧場目前沒有牲畜。'):'本城尚無牧場。居民會在糧食、建材及人力足夠時自動發展畜牧。';
 const nearby=nearbyPasture(),enabled=mode==='player'&&!room&&!jumping&&!transitioning&&player.energy>=2&&!!nearby;
 $('locatePasture').disabled=mode!=='god'||!point;
 for(const key of ['feedPasture','collectPasture','cullPasture'])$(key).disabled=!enabled;
 $('agricultureMessage').textContent=agricultureMessage;
}

const freightResourceNames={food:'糧食',wood:'木材',ore:'礦石',fiber:'纖維',feed:'飼料'};
function setupFreightUI(){
 const section=document.createElement('section');section.className='agriculture-panel';section.id='freightPanel';
 section.innerHTML='<h3>倉庫與貨運</h3><p id="freightReport" class="report"></p><details><summary>倉庫管理與現場交易</summary><button id="buildWarehouse">選位置建造倉庫</button><p class="muted">2×2工坊空地，木材48、礦石4、公庫40G；新增支路每格1木材。倉庫容量320，貨物由運輸員實際搬運。</p><label>本城倉庫<select id="warehouseSelect" aria-label="本城倉庫"></select></label><p id="warehouseReport" class="report"></p><div class="agriculture-actions"><button id="locateWarehouse">查看倉庫</button><button id="restockWarehouse">安排補貨</button><button id="toggleWarehouse">暫停新訂單</button></div><p id="freightTasks" class="report"></p><label>現場物資<select id="warehouseGood" aria-label="倉庫交易物資"></select></label><label>數量<input id="warehouseQuantity" type="number" min="1" max="100" value="5" inputmode="numeric"></label><div class="agriculture-actions"><button id="depositWarehouse">捐入倉庫</button><button id="buyWarehouse">購買物資</button></div><p class="muted">降臨後走到倉庫入口旁操作。捐入實扣背包；購買由倉庫出貨、金幣付入當地公庫，每次成功操作消耗2體力。</p></details><p id="freightMessage" role="status"></p>';
 const panel=$('panel-economy');if(panel.prepend)panel.prepend(section);else panel.append(section);
 for(const [key,name]of Object.entries(freightResourceNames)){const option=document.createElement('option');option.value=key;option.textContent=name;$('warehouseGood').append(option)}
 $('warehouseSelect').onchange=renderFreight;
 $('buildWarehouse').onclick=()=>{if(mode!=='god'||jumping)return;tool='warehouse';controls();$('hint').textContent='請點2×2工坊空地的左下角，南側入口必須連通城市。'};
 $('locateWarehouse').onclick=()=>{const wh=selectedWarehouse();if(wh&&mode==='god'){cam.x=wh.x+.5;cam.y=wh.y+.5;cam.z=Math.max(1,cam.z)}};
 $('restockWarehouse').onclick=()=>{if(mode!=='god'||jumping)return;const wh=selectedWarehouse();if(wh)withCity(selectedCity,()=>{orderWarehouseSupplies(wh);logisticsMessage='已依城市可用儲備安排補貨，等待運輸員取貨。'});renderFreight()};
 $('toggleWarehouse').onclick=()=>{const wh=selectedWarehouse();if(wh&&mode==='god'&&!jumping){wh.enabled=!wh.enabled;renderFreight()}};
 $('depositWarehouse').onclick=()=>playerWarehouseTrade('deposit');$('buyWarehouse').onclick=()=>playerWarehouseTrade('buy');
 const brand=document.querySelector?.('.brand p');if(brand)brand.textContent='文明起源 ／ 物流與商業 · v0.11';
}
function selectedWarehouse(){const city=cities[mode==='god'?selectedCity:playerCity().id];return GenesisLogistics.ensure(city).warehouses.find(w=>w.id===$('warehouseSelect').value)||null}
function nearbyWarehouse(){
 for(const [dx,dy]of [[0,0],...moves]){const x=player.x+dx,y=player.y+dy;if(!inside(x,y))continue;const t=at(x,y);if(t.type==='warehouse'){const city=cities[t.city||cityAt(x,y)],wh=GenesisLogistics.ensure(city).warehouses.find(w=>w.id===t.warehouseId);if(wh)return {wh,city}}}
 return null;
}
function playerWarehouseTrade(action){
 if(mode!=='player'||room||jumping||transitioning)return false;
 const site=nearbyWarehouse(),key=$('warehouseGood').value,quantity=Number($('warehouseQuantity').value);
 if(!site||player.energy<2||!Object.hasOwn(freightResourceNames,key)||!Number.isInteger(quantity)||quantity<1||quantity>100){logisticsMessage='請到倉庫入口旁，選1–100份物資並保留2體力。';renderFreight();return false}
 const {wh,city}=site,state=GenesisLogistics.ensure(city),unitPrice=GenesisLogistics.prices[key]+1;
 if(action==='deposit'){
  if((player[key]||0)<quantity||GenesisLogistics.space(state,wh)<quantity){logisticsMessage='背包物資不足，或倉庫沒有足夠空位。';renderFreight();return false}
  player[key]-=quantity;wh.stock[key]+=quantity;logisticsMessage='已捐入'+freightResourceNames[key]+quantity+'份。';
 }else{
  if(wh.stock[key]<quantity||player.gold<quantity*unitPrice){logisticsMessage='倉庫庫存或金幣不足；單價'+unitPrice+'G。';renderFreight();return false}
  wh.stock[key]-=quantity;player[key]=(player[key]||0)+quantity;player.gold-=quantity*unitPrice;withCity(city.id,()=>treasury+=quantity*unitPrice);logisticsMessage='購入'+freightResourceNames[key]+quantity+'份，共'+quantity*unitPrice+'G。';
 }
 player.energy-=2;art.trigger(player,'trade',{x:wh.x,y:wh.y});note(logisticsMessage);renderFreight();return true;
}
function renderFreight(){
 if(!player||!cities.capital)return;
 const id=mode==='god'?selectedCity:playerCity().id,city=cities[id],state=GenesisLogistics.ensure(city),warehouses=state.warehouses,total=warehouses.reduce((n,w)=>n+GenesisLogistics.sum(w.stock),0),capacity=warehouses.reduce((n,w)=>n+w.capacity,0),carrying=state.shipments.filter(s=>s.status==='carrying').length;
 $('freightReport').textContent=city.name+'｜倉庫 '+warehouses.length+' 座｜庫存 '+total+' / '+capacity+'\n待運 '+(state.shipments.length-carrying)+' 批｜運送中 '+carrying+' 批\n累計送達 '+state.stats.deliveredUnits+' 份｜退回 '+state.stats.returnedUnits+' 份\n城市儲備與倉庫分開保管，貨物抵達才入庫。';
 const select=$('warehouseSelect'),previous=select.value,signature=id+'|'+warehouses.map(w=>w.id).join('|');
 if(select.dataset.signature!==signature){select.dataset.signature=signature;select.replaceChildren();for(const wh of warehouses){const option=document.createElement('option');option.value=wh.id;option.textContent='倉庫 ('+wh.x+','+wh.y+')';select.append(option)}select.value=warehouses.some(w=>w.id===previous)?previous:warehouses[0]?.id||''}
 const wh=selectedWarehouse();$('warehouseReport').textContent=wh?Object.entries(wh.stock).map(([key,q])=>freightResourceNames[key]+' '+q).join('、')+'\n新訂單 '+(wh.enabled?'開放':'暫停')+'｜已預留入庫 '+GenesisLogistics.incoming(state,wh.id)+' 份':'尚無倉庫，城市有人力與足夠資源時會自行籌建。';
 $('freightTasks').textContent=state.shipments.slice(0,6).map(s=>(s.returning?'退貨':s.status==='carrying'?'運送中':s.retryAt>time?'等道路':'待取貨')+'｜'+Object.entries(s.goods).map(([key,q])=>freightResourceNames[key]+q).join('、')+'｜'+(s.carrier==null?'等待運輸員':npcIndex.get(s.carrier)?.name||'待接手')).join('\n');
 const god=mode==='god'&&!jumping&&!transitioning;$('buildWarehouse').disabled=!god;$('locateWarehouse').disabled=!god||!wh;$('restockWarehouse').disabled=!god||!wh||!wh.enabled;$('toggleWarehouse').disabled=!god||!wh;if(wh)$('toggleWarehouse').textContent=wh.enabled?'暫停新訂單':'恢復新訂單';
 const enabled=mode==='player'&&!room&&!jumping&&!transitioning&&player.energy>=2&&!!nearbyWarehouse();$('depositWarehouse').disabled=!enabled;$('buyWarehouse').disabled=!enabled;$('freightMessage').textContent=logisticsMessage;
}
