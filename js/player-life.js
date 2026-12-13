'use strict';
function playerCity(){return cities[room?(shops[room.id].city||'capital'):cityAt(player.x,player.y)]||cities.capital}
function nearPlayerTiles(){return [[0,0],...moves].map(([dx,dy])=>({x:player.x+dx,y:player.y+dy})).filter(p=>inside(p.x,p.y)).sort((a,b)=>a.y*W+a.x-b.y*W-b.x).map(p=>({...p,t:at(p.x,p.y)}))}
function atCommissionBoard(){const city=playerCity();if(room)return kind(room.id)==='market'&&atCounter()&&ownerPresent(room.id);return Math.abs(player.x-city.x)+Math.abs(player.y-city.y)<=2||nearPlayerTiles().some(p=>p.t.type==='hall'||p.t.type==='building-part'&&at(p.t.anchorX,p.t.anchorY)?.type==='hall')}
function expirePlayerContract(){if(!player?.contract)return;syncCity();if(GenesisContracts.settle(player,cities,minutes())){loadCity(cities[activeCity]);note('市民委託已到期，預留酬金退回城市')}}
function acceptCommission(){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}if(mode!=='player'||jumping||transitioning||!atCommissionBoard())return;syncCity();const city=playerCity(),pop=npcs.filter(n=>(n.city||'capital')===city.id).length,offer=GenesisContracts.offers(city,pop,time).find(o=>o.key===$('commissionGood').value);const ok=GenesisContracts.accept(player,city,offer,minutes());loadCity(cities[activeCity]);$('lifeMessage').textContent=ok?'已接受委託，兩天內帶物資回來交付。':'目前沒有可接受的委託、今日已領取，或城市公庫不足。';renderPlayerLife()}
function deliverCommission(){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}if(mode!=='player'||!atCommissionBoard()||player.contract?.city!==playerCity().id)return;syncCity();const ok=GenesisContracts.settle(player,cities,minutes(),true);loadCity(cities[activeCity]);$('lifeMessage').textContent=ok?'交付完成，已取得酬金與城市聲望。':'物資不足或委託已到期。';renderPlayerLife()}
function cancelCommission(){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}syncCity();if(GenesisContracts.cancel(player,cities)){loadCity(cities[activeCity]);$('lifeMessage').textContent='委託已取消，酬金退回城市。'}renderPlayerLife()}
function talkToResident(n=null){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}if(mode!=='player'||jumping||transitioning)return;if(!n)n=interactionResident();if(!n){$('lifeMessage').textContent='請走近居民，或到商鋪櫃台與店主交談。';return}const today=Math.floor(minutes()/1440);if(n.lastPlayerTalkDay!==today){n.playerAffinity=Math.min(100,(n.playerAffinity||0)+1);n.lastPlayerTalkDay=today}selected=n;art.trigger(player,'talk',n,1400);art.trigger(n,'talk',player,1400);const city=cities[n.city||'capital'];const hint=coldWeather()?'天冷了，記得去裁縫店買外套。':city.waterSupply<40?'城裡缺水，請留意健康和診所。':city.wood<50?'城裡正缺建材，可以到市民委託看看。':'我正在'+n.action+'。';GenesisVillage.ensure(n,seed);const personal=n.age<6?'我想和家人待在一起。':n.age<18?'希望今天能學到新東西，也能和朋友玩。':n.age>=65?'有空來坐坐，聊聊村裡的近況吧。':({diligent:'我喜歡把今天的工作做好。',social:'傍晚有空，來和鄰居聊聊吧。',family:'忙完以後，我想回家陪伴家人。',curious:'我想多學一點，有空就去圖書館。'})[n.personality];$('lifeMessage').textContent=n.name+'（'+n.job+'）：'+personal+'\n'+hint+'\n熟悉度 '+(n.playerAffinity||0)+(n.playerAffinity>=20?'・朋友':n.playerAffinity>=5?'・熟人':'');note('與 '+n.name+' 交談');openDialogue(n);renderPlayerLife()}
let commissionMenuSignature='';
function renderPlayerLife(){if(!player||!cities.capital)return;renderDialogue();syncCity();const c=playerCity(),order=player.contract,pop=npcs.filter(n=>(n.city||'capital')===c.id).length,offers=GenesisContracts.offers(c,pop,time),signature=c.id+'|'+offers.map(o=>o.key+o.quantity+o.reward+(c.treasury>=o.reward)).join('|');if(signature!==commissionMenuSignature){const previous=$('commissionGood').value;commissionMenuSignature=signature;$('commissionGood').replaceChildren();for(const o of offers){const op=document.createElement('option');op.value=o.key;op.textContent=GenesisContracts.names[o.key]+' '+o.quantity+' → '+o.reward+' G'+(c.treasury<o.reward?'（公庫不足）':'');op.disabled=c.treasury<o.reward;$('commissionGood').append(op)}if(offers.some(o=>o.key===previous))$('commissionGood').value=previous}
 $('lifeReport').textContent=c.name+'｜聲望 '+(player.reputation?.[c.id]||0)+'\n背包：糧食 '+player.food+'、木材 '+player.wood+'、礦石 '+(player.ore||0)+'、纖維 '+player.fiber+'\n金幣 '+player.gold+' G｜體力 '+Math.round(player.energy)+'｜健康 '+Math.round(player.health??100)+'\n'+(order?'委託：'+cities[order.city].name+' 需要 '+GenesisContracts.names[order.key]+' '+order.quantity+'｜酬金 '+order.reward+' G\n剩餘 '+Math.max(0,order.expires-minutes())+' 遊戲分鐘':'目前沒有承接委託。'+(!offers.length?'本城物資充足，暫無採購需求。':''));
 const enabled=mode==='player'&&!animalActive()&&!jumping&&!transitioning,board=atCommissionBoard();$('acceptCommission').disabled=!enabled||!board||!!order||!offers.some(o=>o.key===$('commissionGood').value&&c.treasury>=o.reward)||c.lastContractDay===Math.floor(minutes()/1440);$('deliverCommission').disabled=!enabled||!board||!order||order.city!==c.id;$('cancelCommission').disabled=!order||jumping;$('talkResident').disabled=!enabled;const recipient=interactionResident(),giftDone=recipient?.lastGiftDay===Math.floor(minutes()/1440);$('giftResident').disabled=!enabled||!recipient||player.food<1||giftDone;$('giftResident').textContent=giftDone?'今天已送過禮物':'贈送附近居民 1 份糧食';$('donateResource').disabled=!enabled||!board;renderNearbyContext();$('boardHint').textContent=mode!=='player'?'降臨世界後可接取委託與交談。':board?'可在此辦理委託。':'到城市中心、議事廳旁或市集櫃台辦理委託。';}
function setupPlayerLife(){setupVillageGuide();setupUrbanTownUI();setupChronicleUI();setupPopulationUI();setupCitizenObservationUI();setupAgricultureUI();setupFreightUI();setupCommerceUI();setupDialogueUI();setupGovernanceUI();setupWorldScaleUI();setupOfflineUI();setupAudioUI();setupVisualUI();setupWorldEventsUI();setupGrowthPlanningUI();setupAnimalUI(); $('giftResident').onclick=giftResident;$('donateResource').onclick=donateResource; $('acceptCommission').onclick=acceptCommission;$('deliverCommission').onclick=deliverCommission;$('cancelCommission').onclick=cancelCommission;$('talkResident').onclick=()=>talkToResident()}

function interactionResident(){
 if(animalActive())return null;
 if(room)return atCounter()&&ownerPresent(room.id)?npcIndex.get(shops[room.id].owner):null;
 if(selected&&!indoorNPC(selected)&&adjacent(player,selected))return selected;
 return npcs.find(n=>!indoorNPC(n)&&adjacent(player,n))||null;
}
function giftResident(){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}
 if(mode!=='player'||jumping||transitioning)return;
 const resident=interactionResident(),today=Math.floor(minutes()/1440);
 if(!resident||player.food<1){$('lifeMessage').textContent='帶著糧食走近居民，或到店鋪櫃台贈禮。';return}
 if(resident.lastGiftDay===today){$('lifeMessage').textContent=resident.name+' 今天已收過禮物。';return}
 player.food--;resident.hunger=Math.max(0,resident.hunger-12);resident.playerAffinity=Math.min(100,(resident.playerAffinity||0)+2);resident.lastGiftDay=today;selected=resident;art.trigger(resident,'eat',player,1200);
 $('lifeMessage').textContent=resident.name+' 收下糧食，飢餓減少。\n熟悉度 '+resident.playerAffinity+'（每日可送一次）';renderPlayerLife();
}
function donateResource(){if(animalActive()){animalFeedback('鴨子不能使用人類背包或辦理交易；恢復人類後再操作。');return;}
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
 $('nearbyReport').textContent=(resident?'附近居民：'+resident.name+'｜'+resident.action+'\n':'')+(names.length?'附近建築：'+[...new Set(names)].join('、')+'\n':'')+(room?'櫃台前 E 交易，門口 E 離開。':shopEntryInfo()?.message||shopDoorHint()||'城市中心／議事廳可交委託與捐助；營業商鋪旁 E 進入。');
}
function renderAssetStatus(){
 const status=assets.audit(),coverage=assets.coverage();
 const note=status.error?'素材載入異常，使用備援圖形。':status.waiting?'未通過驗收的素材保留既有圖形。':status.loading?'正在載入本版素材。':'本版正式角色、地形與建築已載入。';
 $('assetReport').textContent='已載入 '+status.ready+'｜載入中 '+status.loading+'｜待素材接收／驗收 '+status.waiting+'｜錯誤 '+status.error+'\n正式圖格 '+coverage.formalReady+'｜待完整美術驗收 '+coverage.formalWaiting+'\n'+note+'正式美術由 ChatGPT 製作；載入成功不代表全部製作清單完成。';
}
function setArtIcon(node,id,group='ui'){
 if(!node?.dataset||!GENESIS_ASSETS[group]?.[id])return;
 if(node.dataset.artIcon!==id)node.dataset.artIcon=id;if(node.dataset.artGroup!==group)node.dataset.artGroup=group;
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
 section.innerHTML='<h3>田園與牧場</h3><p id="agricultureReport" class="report"></p><details><summary>管理作物與牲畜</summary><div id="agricultureChoices" class="agriculture-choices"></div><p id="cropDescription" class="muted"></p><button id="placePasture">選擇位置建造牧場</button><p id="pastureCost" class="muted"></p><label>本城牧場<select id="pastureSelect" aria-label="本城牧場"></select></label><p id="pastureReport" class="report"></p><div class="agriculture-actions"><button id="locatePasture">查看牧場</button><button id="expandPasture">擴建為4×4</button><button id="feedPasture">餵養</button><button id="collectPasture">收取畜產</button><button id="cullPasture">出欄一隻成畜</button></div><p class="muted">降臨後走到牧場入口旁操作，每次消耗2體力。牧草供應飼料；不足時可用糧食。出欄保留一對成年種畜。</p></details><p id="agricultureMessage" role="status"></p>';
 const panel=$('panel-economy');if(panel.prepend)panel.prepend(section);else panel.append(section);
 const feed=document.createElement('option');feed.value='feed';feed.textContent='飼料';$('tradeGood').append(feed);
 const brand=document.querySelector?.('.brand p');if(brand)brand.textContent='文明起源 ／ 每個世界都有不同的開端 · v'+GENESIS_VERSION;
 $('placePasture').onclick=()=>{if(mode!=='god'||jumping)return;tool='pasture';controls();$('hint').textContent='請點同城4×4空地的左下角建造'+GenesisAgriculture.livestock[player.livestockChoice].building+'。'};
 $('pastureSelect').onchange=()=>renderAgriculture();
 $('expandPasture').onclick=()=>{const p=selectedPasture();if(mode!=='god'||jumping||transitioning||simulationBusy||!p)return;withCity(p.tile.city||'capital',()=>expandPasture(p));renderAgriculture()};
 $('locatePasture').onclick=()=>{const p=selectedPasture();if(p&&mode==='god'){cam.x=p.x+.5;cam.y=p.y+.5;cam.z=Math.max(1,cam.z)}};
 for(const [id,kind] of [['feedPasture','feed'],['collectPasture','collect'],['cullPasture','cull']])$(id).onclick=()=>{playerPastureAction(kind);renderAgriculture()};
}
function addAgricultureControls(){
 if(room||!player||animalActive())return;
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
 $('pastureCost').textContent=species.building+'：4×4空地，木材24＋支路每格1、公庫'+species.price*2+'G、初始飼料'+Math.ceil(species.feed*4)+'；購入一對成年種畜，最多'+species.capacity+'隻。';
 $('placePasture').disabled=mode!=='god'||jumping||transitioning;
 const previous=$('pastureSelect').value,signature=id+'|'+data.pens.map(p=>p.tile.ranch.id+':'+p.tile.ranch.animals.length).join('|');
 if($('pastureSelect').dataset.signature!==signature){$('pastureSelect').dataset.signature=signature;$('pastureSelect').replaceChildren();for(const p of data.pens){const option=document.createElement('option'),pen=p.tile.ranch;option.value=pen.id;option.textContent=GenesisAgriculture.livestock[pen.species].building+' ('+p.x+','+p.y+') · '+pen.animals.length+'隻';$('pastureSelect').append(option)}$('pastureSelect').value=data.pens.some(p=>p.tile.ranch.id===previous)?previous:data.pens[0]?.tile.ranch.id||''}
 const point=selectedPasture(),pen=point?.tile.ranch;
 $('pastureReport').textContent=pen?'場地 '+point.tile.footprint+'×'+point.tile.footprint+'（舊2×2可用24木材＋支路費擴建，需周圍空地）\n'+GenesisAgriculture.livestock[pen.species].name+' '+pen.animals.length+'隻｜成年 '+pen.animals.filter(an=>an.age>=GenesisAgriculture.livestock[pen.species].mature).length+'隻\n飼槽 '+pen.feed.toFixed(1)+'｜每日需 '+GenesisAgriculture.dailyFeed(pen).toFixed(1)+'\n待收：'+Object.entries(pen.products).map(([k,n])=>GenesisAgriculture.productNames[k]+' '+n).join('、')+'\n'+(pen.animals.length?'平均健康 '+Math.round(pen.animals.reduce((n,an)=>n+an.health,0)/pen.animals.length)+'%｜平均飢餓 '+Math.round(pen.animals.reduce((n,an)=>n+an.hunger,0)/pen.animals.length)+'%':'牧場目前沒有牲畜。'):'本城尚無牧場。居民會在糧食、建材及人力足夠時自動發展畜牧。';
 const nearby=nearbyPasture(),enabled=mode==='player'&&!animalActive()&&!room&&!jumping&&!transitioning&&player.energy>=2&&!!nearby;
 $('locatePasture').disabled=mode!=='god'||!point;
 $('expandPasture').disabled=mode!=='god'||jumping||transitioning||simulationBusy||!point||point.tile.footprint!==2;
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
 if(animalActive())return false;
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
 player.energy-=2;gainCareer('trade');art.trigger(player,'trade',{x:wh.x,y:wh.y});note(logisticsMessage);renderFreight();return true;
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
 const enabled=mode==='player'&&!animalActive()&&!room&&!jumping&&!transitioning&&player.energy>=2&&!!nearbyWarehouse();$('depositWarehouse').disabled=!enabled;$('buyWarehouse').disabled=!enabled;$('freightMessage').textContent=logisticsMessage;
}

function setupCommerceUI(){
 const brand=document.querySelector?.('.brand p');if(brand)brand.textContent='文明起源 ／ 城鎮生活 · v'+GENESIS_VERSION;
 const section=document.createElement('section');section.id='businessPanel';section.className='agriculture-panel';section.innerHTML='<h3>商業收支</h3><p id="businessOverview" class="report"></p><details><summary>店鋪經營與重整</summary><label>本城店鋪<select id="businessSelect" aria-label="經營店鋪"></select></label><p id="businessReport" class="report"></p><button id="reopenBusiness">投入40G重新開張</button><p class="muted">持續沒有生意且現金不足的私人商鋪會停業，保留庫存與資金；學校、診所、圖書館保留公共服務。停業分店不會立即反覆新建。</p></details><p id="businessMessage" role="status"></p>';
 const panel=$('panel-economy');if(panel.prepend)panel.prepend(section);else panel.append(section);$('businessSelect').onchange=renderBusiness;$('reopenBusiness').onclick=()=>{$('businessMessage').textContent=reopenBusiness($('businessSelect').value)?'重整資金已支付，商鋪重新營業。':'需上帝模式、公庫40G，並選擇停業店鋪。';renderBusiness()};
}
function renderBusiness(){
 if(!player||!cities.capital)return;
 const id=mode==='god'?selectedCity:playerCity().id,city=cities[id],ids=Object.keys(shops).filter(key=>(shops[key].city||'capital')===id),finance=ensureCityFinance(city),closed=ids.filter(key=>shops[key].commerce?.status==='closed').length;
 $('businessOverview').textContent=city.name+'｜店鋪 '+ids.length+' 間｜停業 '+closed+' 間\n外商資金 '+finance.externalGold+'G｜累計出口收入 '+finance.exportRevenue+'G\n外商先取得資金才能採購；物資充足時居民會減少多餘生產。';
 const select=$('businessSelect'),previous=select.value,signature=id+'|'+ids.join('|');if(select.dataset.signature!==signature){select.dataset.signature=signature;select.replaceChildren();for(const key of ids){const option=document.createElement('option');option.value=key;option.textContent=shopDefs[shops[key].type].name+' ('+shops[key].x+','+shops[key].y+')';select.append(option)}select.value=ids.includes(previous)?previous:ids[0]||''}
 const sh=shops[select.value],c=sh?GenesisCommerce.ensure(sh,time):null,last=c?.history.at(-1);
 $('businessReport').textContent=sh?shopDefs[sh.type].name+'｜'+({open:'正常經營',at_risk:'收支吃緊',closed:'暫停營業'})[c.status]+'\n現金 '+sh.cash+'G｜交易 '+sh.sales+' 次\n'+(last?'上次日結：收入 '+last.income+'G、支出 '+last.expenses+'G、現金流 '+last.cashFlow+'G\n其中跨城顧客收入 '+last.foreignRevenue+'G':'尚無日結紀錄。')+'\n'+c.history.slice(-4).map(d=>'第'+(d.day+1)+'天：'+(d.cashFlow>=0?'+':'')+d.cashFlow+'G').join('\n'):'本城尚無店鋪。';
 $('reopenBusiness').disabled=mode!=='god'||jumping||transitioning||!sh||c.status!=='closed'||city.treasury<40;
}

let dialogueSession=null;
const careerNames={farming:'農耕',gathering:'採集',mining:'採礦',husbandry:'畜牧',trade:'交易'};
function setupDialogueUI(){
 const section=document.createElement('section');section.id='dialoguePanel';section.className='agriculture-panel';section.innerHTML='<h3>居民交談與職涯</h3><p id="careerReport" class="report"></p><p id="dialogueText" class="report"></p><div id="dialogueChoices" class="agriculture-actions"></div>';$('panel-life').append(section);
}
function openDialogue(n){dialogueSession={npcId:n.id,node:'greeting'};renderDialogue()}
function dialogueAction(action){
 if(animalActive())return;
 const n=interactionResident();if(mode!=='player'||jumping||transitioning||!n||n.id!==dialogueSession?.npcId)return;
 if(action==='goodbye'){dialogueSession=null;renderDialogue();return}
 if(action==='meal'){
  const previous=player.food;giftResident();dialogueSession.node=previous>player.food?'thanks':'help';
 }else if(action==='training'){
  const today=Math.floor(minutes()/1440);
  if(n.age<18||n.age>=65||(n.playerAffinity||0)<5||n.skill<10||player.gold<2||n.lastTrainingDay===today){dialogueSession.node='trainingUnavailable'}
  else{player.gold-=2;n.money+=2;n.lastTrainingDay=today;player.knowledge++;const key=({'農夫':'farming','伐木工':'gathering','採集者':'gathering','礦工':'mining','畜牧人':'husbandry'})[n.job]||'trade';gainCareer(key);dialogueSession.node='trained';art.trigger(player,'read',n);note('向'+n.name+'學習'+careerNames[key]+'，支付2G。')}
 }else dialogueSession.node=action;
 renderDialogue();
}
function renderDialogue(){
 if(!player)return;$('careerReport').textContent=Object.entries(careerNames).map(([key,name])=>name+' '+['起步','熟練','資深','精通'][careerRank(key)]+'（'+(player.career?.[key]||0)+'）').join('、')+'\n成功工作才累積經驗；熟練農耕增加採收，資深採礦提高效率。';
 const n=interactionResident();$('dialogueChoices').replaceChildren();
 if(!dialogueSession||!n||dialogueSession.npcId!==n.id){$('dialogueText').textContent='走近居民或到櫃台，按交談後可聊工作、家庭與城鎮近況。';return}
 const node=dialogueSession.node,city=cities[n.city||'capital'],partner=npcIndex.get(n.partnerId),children=npcs.filter(p=>p.parents?.includes(n.id)),guardians=(n.guardianIds||[]).map(id=>npcIndex.get(id)?.name).filter(Boolean),rank=['見習','熟練','資深','專家','大師'][n.profession?.rank||0];
 let line='',options=[];
 if(node==='greeting'){line=n.name+'：'+({diligent:'今天還有不少事要做，有什麼想聊的？',social:'你好，最近過得如何？',family:'忙完工作，最想和家人聚一聚。',curious:'我剛想到一個新方法，你想聽聽嗎？'})[n.personality];options=[['work',n.age<18?'聊學習':'聊工作'],['family','聊家庭'],['town','聊城鎮'],['help','能幫上忙嗎？'],['goodbye','道別']]}
 else if(node==='work'){line=n.age<18?n.name+'：我會去學校學習，也想多認識朋友。':n.name+'：我是'+rank+n.job+'，目前在'+n.action+'。'+(n.decision?'因為'+n.decision.reason+'。':'');options=[['help','問問需要什麼'],...(n.age>=18&&n.age<65?[['training','請教工作技巧（2G）']]:[]),['greeting','再聊別的']]}
 else if(node==='family'){line=n.age<18?n.name+'：'+(guardians.length?'現在由'+guardians.join('、')+'照顧我。':'我希望找到可以安心住下的地方。'):n.name+'：'+(partner?'我與'+partner.name+'一起生活。':n.widowedDay!=null?'我仍記得以前一起生活的家人。':'我與鄰居互相照應。')+(children.length?'我有'+children.length+'位孩子。':'');options=[['town','聊聊附近生活'],['greeting','再聊別的']]}
 else if(node==='town'){line=n.name+'：'+(city.waterSupply<40?'最近供水不足，要多留意診所。':city.food<npcs.filter(p=>(p.city||'capital')===city.id).length*4?'城裡需要更多糧食，幫忙耕作會很有用。':!city.logistics?.warehouses.length?'有一座倉庫會讓大家搬運更方便。':'糧食與工作讓聚落慢慢安定下來。');options=[['help','我可以做什麼？'],['greeting','再聊別的']]}
 else if(node==='help'){line=n.name+'：帶一份糧食來，可以讓我歇一歇。若要幫助更多人，也可以到市集或議事廳看看委託。';options=[['meal','送一份糧食'],['greeting','再聊別的']]}
 else if(node==='thanks'){line=n.name+'：謝謝你，這份心意我記住了。';options=[['greeting','繼續交談'],['goodbye','道別']]}
 else if(node==='trained'){line=n.name+'：工作要看清楚需求，做好每一次實際操作。你學到了一些訣竅。';options=[['greeting','繼續交談']]}
 else{line=n.name+'：先熟悉彼此，並準備2G吧。我需要有工作經驗，且每天只能指導一次。';options=[['greeting','返回']]}
 $('dialogueText').textContent=line;
 for(const [key,label]of options){const button=document.createElement('button');button.textContent=label;button.onclick=()=>dialogueAction(key);$('dialogueChoices').append(button)}
}

function setupGovernanceUI(){
 const section=document.createElement('section');section.id='governancePanel';section.className='agriculture-panel';section.innerHTML='<h3>民生與自主治理</h3><label>管理方式<select id="governanceMode" aria-label="城市管理方式"><option value="auto">城市自主調整</option><option value="manual">由玩家設定</option></select></label><p id="wellbeingReport" class="report"></p><p id="governanceReason" class="report"></p><p class="muted">自主模式每日依糧食、健康、住房、商業與公庫調整政策及工程優先序。手動修改稅率或補助會切換為玩家設定。</p>';$('panel-policy').append(section);$('governanceMode').onchange=()=>{if(mode==='god'&&!simulationBusy&&!jumping)setGovernanceMode(selectedCity,$('governanceMode').value);renderGovernance()};
}
function renderGovernance(){
 if(!player||!cities.capital)return;const id=mode==='god'?selectedCity:playerCity().id,c=cities[id],g=GenesisCivic.ensure(c,true),m=cityWellbeing(id);$('governanceMode').value=g.mode;$('governanceMode').disabled=mode!=='god'||jumping;
 $('wellbeingReport').textContent=c.name+'｜糧食約 '+m.foodDays.toFixed(1)+' 天\n平均健康 '+Math.round(m.health)+'%｜飢餓 '+m.hungry+' 人\n住房 '+m.population+' / '+m.capacity+'｜無住所 '+m.homeless+' 人\n工作成年居民 '+m.working+' / '+m.adults+'｜營業店鋪 '+m.openShops+'\n公庫 '+Math.floor(m.treasury)+'G';
 const careClinics=Object.values(shops).filter(sh=>sh.type==='clinic'&&(sh.city||'capital')===id),careCredit=careClinics.reduce((sum,sh)=>sum+(sh.publicCareCredit||0),0),careVisits=careClinics.reduce((sum,sh)=>sum+(sh.publicCareVisits||0),0);$('wellbeingReport').textContent+='\n健康偏低、需要照護 '+m.careNeed+' 人\n公費照護：已付服務額度 '+careCredit+' G｜完成 '+careVisits+' 人次\n需要就醫但私款不足的本城居民，可由診所已收補助補足療程費用。';
 $('wellbeingReport').textContent+='\n學齡居民 '+m.students+' 人｜營運資金不足的學校 '+m.unfundedSchools+' 所\n昨日學校補助 '+(c.budgetReport.schoolGrants||0)+' G，撥入 '+(c.budgetReport.schoolsSupported||0)+' 所學校。\n自主治理先以實收收入保留學校營運，再分配其他服務；沒有經費或教師到校時無法上課。';
 $('governanceReason').textContent='目前優先：'+({balanced:'平穩發展',food:'農業與補給',health:'醫療照護',housing:'住宅',finance:'公庫與必要支出'})[g.priority]+'\n'+(g.reasons.length?g.reasons.join('；'):g.mode==='manual'?'保留玩家的政策設定。':'等待下一次城市日結。');
}

// Runtime adapter: extracted without changing function bodies or shared state.
function refreshWeatherStatus() {
  const season=seasonNames[Math.floor(minutes()/43200)%4];
  const end=weatherOverride?.until;
  const summary=season+'｜'+weatherNames[weather]+(end
    ?'・手動至第 '+(Math.floor(end/1440)+1)+' 天 '+String(Math.floor(end%1440/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')
    :'・自動');
  const status=$('weatherStatus');
  if(status.textContent!==summary)status.textContent=summary;
}

function addWeatherControls() {
  const group=document.createElement('div');
  group.className='weather-controls';
  const select=document.createElement('select');
  select.setAttribute('aria-label','選擇天氣');
  for(const [value,name] of [['auto','自動'],...Object.entries(weatherNames)]){
    const option=document.createElement('option');
    option.value=value;
    option.textContent=name;
    select.append(option);
  }
  select.value=weatherOverride?.type||'auto';
  const hours=document.createElement('input');
  hours.type='number';hours.min=1;hours.max=2160;hours.step=1;hours.value=24;
  hours.setAttribute('aria-label','天氣持續遊戲小時');
  const label=document.createElement('label');
  label.append(hours,' 遊戲小時');
  const apply=document.createElement('button');
  apply.textContent='套用天氣';
  apply.onclick=()=>{
    const duration=Number(hours.value);
    if(select.value!=='auto'&&(!Object.hasOwn(weatherNames,select.value)||!Number.isInteger(duration)||duration<1||duration>2160)){
      $('hint').textContent='請輸入 1–2160 個遊戲小時。';
      return;
    }
    weatherOverride=select.value==='auto'?null:{type:select.value,until:minutes()+duration*60};
    updateWeather();
    refreshWeatherStatus();
    note(weatherOverride?'指定天氣：'+weatherNames[weather]+'（'+duration+' 小時）':'恢復自動天氣');
  };
  group.append(select,label,apply);
  $('tools').append(group);
}

let summarySignature='';

function commercePanel(){let ids=Object.keys(shops),sig=ids.join('|');if(sig!==branchListSignature){branchListSignature=sig;let select=$('branchSelect');select.replaceChildren();for(let id of ids){let op=document.createElement('option');op.value=id;op.textContent=(cities[shops[id].city||'capital']?.name||'主城')+' · '+def(id).name+(id.includes('-')?' #'+id.split('-').pop():'')+' ('+shops[id].x+','+shops[id].y+')';select.append(op)}if(!ids.includes(branchKey))branchKey=ids[0]||'';select.value=branchKey}
const city=cities[selectedCity]||cities.capital;
const residents=npcs.filter(n=>(n.city||'capital')===city.id).length;
const rows=Object.entries(shopDefs).map(([type,d])=>{
  const group=ofType(type),local=group.filter(id=>(shops[id].city||'capital')===city.id);
  const staffed=local.filter(id=>npcIndex.has(shops[id].owner));
  const open=staffed.filter(shopOpen).length;
  const detail=local.length
    ?'本城 '+local.length+' 間・'+open+' 開｜全域 '+group.length+(local.length>staffed.length?'｜待店主 '+(local.length-staffed.length):'')
    :('本城 '+(shopBlocker(type,city,residents)||(shopSiteFailures.has(city.id+':'+type)?'缺合適店址':'可籌建'))+(group.length?'｜全域 '+group.length+' 間':''));
  return [d.name,detail];
});
const signature=rows.flat().join('|');
if(signature!==summarySignature){
  summarySignature=signature;
  const summary=$('commerce');
  summary.replaceChildren();
  for(const [name,detail] of rows){
    const line=document.createElement('div'), title=document.createElement('span'), info=document.createElement('b');
    line.className='commerceType';
    title.textContent=name;
    info.textContent=detail;
    line.append(title,info);
    summary.append(line);
  }
}
let sh=shops[branchKey];$('branchInfo').textContent=sh?def(branchKey).name+'｜'+(shopOpen(branchKey)?'營業中':'休息中')+'\n店主 '+(npcIndex.get(sh.owner)?.name||'待分配')+'｜交易 '+sh.sales+' 次\n資金 '+sh.cash+' G\n'+def(branchKey).goods.map(g=>g.name+' '+sh.stock[g.key]).join(' / ')+'\n原料 '+JSON.stringify(sh.materials||{})+'\n'+(GenesisLogistics.ensure(cities[sh.city||'capital']).shipments.some(s=>s.to.kind==='shop'&&s.to.id===branchKey)?'實體配送中｜待運輸員交貨':sh.delivery?'舊版配送中｜約 '+Math.max(0,sh.delivery.arrives-time)*10+' 分鐘後到貨':'無配送')+'\n價格係數 '+(sh.priceFactor||1).toFixed(2):'尚無設施';$('locateBranch').disabled=!sh||mode!=='god'||jumping||transitioning;$('redistribute').disabled=!ids.length||mode!=='god'||jumping||transitioning;
}

function renderPopulationStats(){let child=npcs.filter(n=>n.age<18).length,elder=npcs.filter(n=>n.age>=65).length,student=npcs.filter(n=>n.age<18&&n.age>=6).length,health=npcs.length?Math.round(npcs.reduce((a,n)=>a+n.health,0)/npcs.length):0;$('socialStats').textContent='孩童 '+child+'｜成人 '+(npcs.length-child-elder)+'｜長者 '+elder+'\n學齡 '+student+'｜平均健康 '+health+'%\n出生 '+census.births+'｜移入 '+census.arrivals+'｜離世 '+census.departures+'\n課程 '+census.lessons+'｜照護 '+census.treatments}

let lastWorldStats = '';

function renderWorldStats() {
  const entries = [
    '全域人口 '+npcs.length, '主城糧食 '+food, '木材 '+wood, '糧價 '+price+' G',
    '礦石 '+ore, weatherNames[weather], '纖維 '+fiber, '公庫 '+treasury+' G', '文明 '+stage()
  ];
  const signature = entries.join('|');
  if (signature === lastWorldStats) return;
  lastWorldStats = signature;
  $('stats').replaceChildren(...entries.map(value => {
    const entry = document.createElement('span');
    entry.textContent = value;const icon=['people','food','wood','gold','ore','weather','fiber','gold','culture'][entries.indexOf(value)];if(icon)setArtIcon(entry,icon,GENESIS_ASSETS.items[icon]?'items':'ui');
    return entry;
  }));
}

function managementVisible(id){return !$(id)?.hidden}
function setupUrbanTownUI(){
 const section=document.createElement('section');section.id='urbanTownPanel';section.className='agriculture-panel';
 section.innerHTML='<h3>城鎮街坊</h3><p id="urbanTownReport" class="report"></p><label>公共中心 <select id="urbanHubSelect"></select></label><button id="urbanHubLocate" type="button">定位公共中心</button><button id="urbanForestLocate" type="button" hidden>查看保留林帶</button><details id="urbanHistory"><summary>老街與城鎮紀錄</summary><p id="urbanHistoryReport" class="report"></p></details>';
 $('panel-cities').append(section);
 $('urbanHubLocate').onclick=()=>{const hub=cities[selectedCity]?.urbanPlan?.hubs.find(h=>h.id===$('urbanHubSelect').value);if(hub&&mode==='god'){cam.x=hub.x+.5;cam.y=hub.y+.5;cam.z=Math.max(.85,cam.z)}};
 $('urbanForestLocate').onclick=()=>{const points=cities[selectedCity]?.urbanPlan?.forestReserve?.points.filter(p=>protectedWoodlandTree(at(p.x,p.y)))||[];if(mode==='god'&&!jumping&&!transitioning&&points.length){cam.x=points.reduce((s,p)=>s+p.x+.5,0)/points.length;cam.y=points.reduce((s,p)=>s+p.y+.5,0)/points.length;cam.z=Math.max(1.1,cam.z)}};
 $('urbanHistory').addEventListener?.('toggle',()=>{if($('urbanHistory').open)renderUrbanTown()});
}
function renderUrbanTown(){
 const c=cities[selectedCity],p=c?.urbanPlan;if(!p)return;
 const hubs=p.hubs.filter(urbanHubOpen),yards=p.blocks.reduce((sum,b)=>sum+b.yards.filter(y=>at(y.x,y.y)?.urbanRole==='yard').length,0);
 $('urbanTownReport').textContent=GenesisUrban.forms[p.form]+'｜公共中心 '+hubs.length+' 處｜住宅街坊 '+p.blocks.filter(b=>b.homes.some(h=>at(h.x,h.y)?.type==='house')).length+' 組｜共同前院 '+yards+' 處\n主街 '+p.streets.length+' 段｜街區建設 '+p.woodSpent+' 木材｜保留作物遷田 '+p.farmsMoved+' 次\n'+hubs.map(h=>(h.historicAt!=null?'老市集 · ':'')+h.name+'：實際休憩 '+h.visits+'、市集採買 '+h.marketVisits+' 次').join('\n')+'\n'+p.status+(p.forestReserve?'\n成熟林帶 '+p.forestReserve.points.filter(q=>protectedWoodlandTree(at(q.x,q.y))).length+' / '+p.forestReserve.points.length+' 格保留；居民在其他林地作業。手動改地或分區可調整保留範圍。':'');
 const select=$('urbanHubSelect'),signature=hubs.map(h=>h.id+':'+h.name).join('|');
 if(select.dataset.signature!==signature){const previous=select.value;select.replaceChildren();for(const h of hubs){const o=document.createElement('option');o.value=h.id;o.textContent=h.name;select.append(o)}if(hubs.some(h=>h.id===previous))select.value=previous;select.dataset.signature=signature}
 $('urbanHubLocate').disabled=mode!=='god'||!hubs.length;
 $('urbanForestLocate').hidden=!p.forestReserve;$('urbanForestLocate').disabled=mode!=='god'||jumping||transitioning||!p.forestReserve?.points.some(q=>protectedWoodlandTree(at(q.x,q.y)));
 if($('urbanHistory').open)$('urbanHistoryReport').textContent=p.history.map(e=>'第'+(Math.floor((480+e.tick*10)/1440)+1)+'天：'+e.text).join('\n')||'重要建設會在此留下紀錄。';
}
let chronicleView={world:null,key:'',cities:'',page:0};
function setupChronicleUI(){
 const section=document.createElement('section');section.id='majorEventsPanel';section.className='agriculture-panel';
 section.innerHTML='<h3>城市重大事件</h3><div class="major-event-filters"><label>城市<select id="majorEventCity" aria-label="重大事件城市"></select></label><label>事件<select id="majorEventKind" aria-label="重大事件類型"><option value="all">全部事件</option><option value="health">疫情</option><option value="city">建城</option><option value="research">科技</option><option value="bridge">跨水拓殖</option><option value="center">公共中心</option></select></label></div><p id="majorEventSummary" class="muted"></p><ol id="majorEventList" class="major-event-list" aria-label="城市重大事件紀錄" aria-live="polite"></ol><div class="button-row"><button id="majorEventNewer" type="button">較新紀錄</button><button id="majorEventOlder" type="button">較早紀錄</button></div><p class="muted">重大事件與目前世界一同存檔，保留最近1000筆。舊檔沒有保存的日期會標示時間未記錄。</p>';
 $('panel-cities').append(section);$('majorEventKind').value='all';
 for(const id of ['majorEventCity','majorEventKind'])$(id).onchange=()=>{chronicleView.page=0;renderChronicle(true)};
 $('majorEventNewer').onclick=()=>{chronicleView.page=Math.max(0,chronicleView.page-1);renderChronicle(true)};
 $('majorEventOlder').onclick=()=>{chronicleView.page++;renderChronicle(true)};
}
function chronicleTime(minute){return minute===null?'時間未記錄':'第'+(Math.floor(minute/1440)+1)+'天 '+String(Math.floor(minute%1440/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')}
function renderChronicle(force=false){
 if(!chronicle)return;
 if(chronicleView.world!==chronicle){chronicleView.world=chronicle;chronicleView.key='';chronicleView.cities='';chronicleView.page=0}
 const select=$('majorEventCity'),cityKey=Object.values(cities).map(c=>c.id+':'+c.name).join('|');
 if(cityKey!==chronicleView.cities){const previous=select.value,options=[{id:'all',name:'全部城市'},...Object.values(cities)];select.replaceChildren();for(const c of options){const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.append(o)}select.value=options.some(c=>c.id===previous)?previous:'all';chronicleView.cities=cityKey}
 const kind=$('majorEventKind').value||'all',city=select.value||'all',key=[chronicle.nextId,cityKey,city,kind,chronicleView.page,mode,jumping].join('|');if(!force&&chronicleView.key===key)return;chronicleView.key=key;
 const health=new Set(['outbreak','recovery','event-ended']),rows=chronicle.entries.filter(e=>(city==='all'||e.cityId===null||e.cityId===city)&&(kind==='all'||kind==='health'&&health.has(e.kind)||kind==='city'&&['city-founded','city-known'].includes(e.kind)||e.kind===kind)).sort((a,b)=>(b.minute??-1)-(a.minute??-1)||b.id-a.id);
 chronicleView.page=Math.min(chronicleView.page,Math.max(0,Math.ceil(rows.length/20)-1));const visible=rows.slice(chronicleView.page*20,chronicleView.page*20+20),nodes=[];
 for(const e of visible){const item=document.createElement('li'),meta=document.createElement('small'),text=document.createElement('p');item.dataset.kind=e.kind;meta.textContent=chronicleTime(e.minute)+' · '+e.cityName+' · '+GenesisChronicle.kinds[e.kind];text.textContent=e.summary;item.append(meta,text);
  if(e.x!==null&&inside(e.x,e.y)){const locate=document.createElement('button');locate.type='button';locate.textContent='查看地點';locate.disabled=mode!=='god'||jumping;locate.onclick=()=>{if(mode==='god'&&!jumping&&!simulationBusy){cam.x=e.x+.5;cam.y=e.y+.5;cam.z=Math.max(.85,cam.z)}};item.append(locate)}nodes.push(item)}
 if(!nodes.length){const empty=document.createElement('li');empty.textContent='目前沒有符合條件的重大事件。';nodes.push(empty)}
 $('majorEventList').replaceChildren(...nodes);$('majorEventSummary').textContent='共 '+rows.length+' 筆｜第 '+(chronicleView.page+1)+' / '+Math.max(1,Math.ceil(rows.length/20))+' 頁'+(chronicle.omitted?'｜較早 '+chronicle.omitted+' 筆已超出保留範圍':'');$('majorEventNewer').disabled=chronicleView.page===0;$('majorEventOlder').disabled=(chronicleView.page+1)*20>=rows.length;
}
function setupPopulationUI(){
 const details=document.createElement('details');details.id='populationDetails';details.innerHTML='<summary>人口增長原因</summary><p id="populationReport" class="report"></p><p class="muted">每8個遊戲小時評估移民與出生；每批人數依空房、城鎮規模及糧食餘裕決定。居民每3個遊戲日增加1歲，退休與離世會分別統計。人口沒有固定500人上限。</p>';$('panel-people').append(details);details.addEventListener?.('toggle',()=>{if(details.open)renderPopulation()});
 const section=document.createElement('section');section.className='agriculture-panel';section.id='treasuryPanel';section.innerHTML='<h3>公庫與城市發展</h3><p id="treasuryReport" class="report"></p><details id="treasuryDistribution"><summary>資金分布與回流</summary><p id="treasuryDistributionReport" class="report"></p></details><p class="muted">公庫是本城共同基金，用於城市工作薪資、公共服務補助、部分建設與新城啟動。收入來自商鋪稅收、維護費、公共糧食交易及對外銷售；居民錢包、商鋪資金和物資庫存分開記帳。</p>';$('panel-policy').append(section);
}
function populationOverview(id){
 const c=cities[id],residents=npcs.filter(n=>(n.city||'capital')===id),index=ensureWorldIndex();let capacity=0;
 for(const i of index.cells('house')){const t=world[i];if((t.city||cityAt(i%W,Math.floor(i/W)))===id)capacity+=homeCap({x:i%W,y:Math.floor(i/W)})}
 const road=index.cells('road').some(i=>(world[i].city||cityAt(i%W,Math.floor(i/W)))===id&&Math.abs(i%W-c.x)+Math.abs(Math.floor(i/W)-c.y)<8),parents=GenesisLife.parents(residents,homeCap),blocked=[];
 if(capacity<=residents.length)blocked.push('住房已滿，先等住宅升級或新增可達建地');if(c.food<4*(residents.length+1))blocked.push('糧食不足以維持新增居民後的4倍儲備');if(!road)blocked.push('城心附近缺少居民抵達用的道路');
 return {city:c,population:residents.length,capacity,foodRequired:4*(residents.length+1),growthWave:road?GenesisVillage.growthWave(residents.length,capacity,c.food):0,eligibleParents:parents.length===2,adultSettlers:residents.filter(n=>n.age>=18&&n.age<65&&!n.shop).length,blocked};
}
function renderPopulation(){
 if(!player||!cities.capital)return;syncCity();const id=mode==='god'?selectedCity:playerCity().id,m=populationOverview(id),c=m.city;
 $('populationReport').textContent=c.name+'｜人口 '+m.population+'／住房容量 '+m.capacity+'，空位 '+Math.max(0,m.capacity-m.population)+'\n'+(m.blocked.length?'目前受阻：'+m.blocked.join('；'):'移民基本條件已具備，等待下一次評估。')+'\n每8小時本批可增加 '+m.growthWave+' 人｜糧食 '+Math.floor(c.food)+'，至少需 '+m.foodRequired+'\n出生家庭：'+(m.eligibleParents?'已有合適伴侶、健康及同住空位':'暫無同時符合成年伴侶、健康與同住空位的家庭')+'\n新城準備：公庫 '+Math.floor(c.treasury)+'/200 G、木材 '+Math.floor(c.wood)+'/126、糧食 '+Math.floor(c.food)+'/120、合適成年人 '+m.adultSettlers+'/8；仍需連通道路及可建新址。\n'+(c.constructionStatus||'尚無近期工程紀錄')+'\n全域開局至今：出生 '+census.births+'、移入 '+census.arrivals+'、離世 '+census.departures+'。';
}
function renderTreasurySummary(){
 if(!player||!cities.capital)return;const c=cities[mode==='god'?selectedCity:playerCity().id],r=c.budgetReport;
 renderTreasuryDistribution(c);
 $('treasuryReport').textContent=c.name+'｜公庫餘額 '+Math.floor(c.treasury)+' G\n昨日店鋪稅 '+r.tax+' G｜昨日公共補助 '+r.spent+' G\n其他交易、薪資與建設直接計入公庫餘額。\n新城啟動需200 G：'+(c.treasury>=200?'資金足夠，另需物資、人員及新址。':'尚差 '+Math.ceil(200-c.treasury)+' G；物資充足也需要籌備這筆資金。');
}
function refresh(){
 syncCity();const people=managementVisible('panel-people'),economy=managementVisible('panel-economy'),city=managementVisible('panel-cities'),research=managementVisible('panel-research'),policyVisible=managementVisible('panel-policy');
 if(city||research)renderCivilization();
 if(economy){renderAgriculture();renderFreight();renderBusiness();commercePanel()}
 if(policyVisible){renderGovernance();renderWorldScale();renderOffline();renderTreasurySummary();$('simulationQuality').value=simulationMode;$('simulationReport').textContent=simulationMode==='full'?'所有城市維持完整規劃。':'近景與貨運逐分鐘行走；遠城共用路線、每10分鐘整批結算位置與民生，例行工作每40分鐘評估。庫存與居民保留，定位城市後恢復細節。';$('taxPolicy').value=(cities[selectedCity]?.policy||policy).tax;$('servicePolicy').value=(cities[selectedCity]?.policy||policy).services;$('cityReport').textContent='世界種子 '+seed+'\n昨日稅收 '+cities[selectedCity].budgetReport.tax+' G｜公共補助 '+cities[selectedCity].budgetReport.spent+' G\n配送中 '+Object.values(shops).filter(s=>s.delivery).length+' 筆\n分區：住宅綠、農業黃、商業藍、工坊棕、公共紫；選停止繪製返回原工具；自動規劃可清除手繪分區。';renderAssetStatus()}
 if(managementVisible('panel-life'))renderPlayerLife();
 refreshWeatherStatus();renderWorldStats();$('clock').textContent='第 '+day()+' 天　'+stamp()+'　'+phase();
 if(city){$('log').textContent=logs.join('\n');$('log').style.whiteSpace='pre-line';const next=Object.keys(shopDefs).find(k=>!shops[k]);$('growth').textContent='地圖 '+W+' × '+H+'｜商鋪 '+Object.keys(shops).length+' 間\n住宅 '+homeList().length+' 棟｜容量 '+housingCapacity()+' 人｜主城農田 '+targets('farm').length+' 塊\n'+(next?'下一設施：'+shopDefs[next].name+'（人口 '+shopDefs[next].pop+'、木材 '+shopDefs[next].cost+'）':'商鋪持續按人口需求擴展')}
 if(people){renderPopulationStats();if(selected)$('inspect').textContent=selected.name+'｜'+selected.job+'｜'+selected.action+'｜飢餓 '+Math.round(selected.hunger)+'｜體力 '+Math.round(selected.energy)+'｜金錢 '+selected.money+' G\n年齡 '+selected.age+'｜健康 '+Math.round(selected.health)+'%'+(selected.sickUntil>time?'・生病':'')+'｜住所 '+(selected.home?selected.home.x+','+selected.home.y:'無')+'\n家庭：'+(selected.parents.map(id=>npcIndex.get(id)?.name||'未知').join('、')||'無紀錄')+'\n教育 '+selected.learn+'｜好友 '+(npcIndex.get(selected.friend)?.name||'尚無')+' ('+(selected.affinity||0)+')';renderSelectedLife()}
 if(people)renderCitizenObservation();
 if(people||city)renderVillageOverview(true);
 if(people&&$('populationDetails')?.open)renderPopulation();
 if(policyVisible)renderWorldEventsUI();if(city){renderGrowthPlanningUI();renderUrbanTown();renderChronicle()}refreshTerrainEditorUI();refreshArtUI();renderPlayerExperienceUI();$('sceneBadge').textContent=room?def(room.id).name+' · '+(shopOpen(room.id)?'營業中':'休息中'):(cities[mode==='god'?selectedCity:cityAt(player.x,player.y)]?.name||'翠河城')+' · '+(mode==='god'?'上帝模式':'降臨模式')+(cities.capital.origin?.generation===5&&terrainVersion>=5?' · '+cities.capital.origin.label:'');drawMini();
 if(mode==='player')$('hint').textContent=(room?(roomMessage||'WASD 移動至櫃台前按 E；走到門口按 E 離開。')+'\n':'WASD / 方向鍵移動。'+(shopEntryInfo()?.message||shopDoorHint()||'靠近商鋪，看到「E 進入」提示後按 E。')+'\n')+'背包：糧食 '+player.food+'、木材 '+player.wood+'、金幣 '+player.gold+'、麵包 '+player.bread+'、纖維 '+player.fiber+'、礦石 '+(player.ore||0)+'\n飢餓 '+Math.round(player.hunger)+'%｜體力 '+Math.round(player.energy)+'%｜健康 '+Math.round(player.health??100)+'%｜知識 '+player.knowledge+'｜工具 '+([player.hoe?'鋤頭':'',player.axe?'採集斧':'',player.coat?'外套':''].filter(Boolean).join('、')||'無');renderAnimalUI();
}

function renderSelectedLife(){
 if(!selected)return;const n=selected,partner=npcIndex.get(n.partnerId),guardians=(n.guardianIds||[]).map(id=>npcIndex.get(id)?.name).filter(Boolean);
 $('inspect').textContent+='\n'+(n.age<18?'監護：'+(guardians.join('、')||'等待安排'):'職涯：'+['見習','熟練','資深','專家','大師'][n.profession?.rank||0]+'｜成功工作 '+(n.profession?.actions||0)+' 次')+'\n'+(n.age<18?'家庭：與監護人共同生活':partner?'伴侶：'+partner.name:n.widowedDay!=null?'家庭：記念已故伴侶':'家庭：尚未建立伴侶家庭')+(n.decision?'\n最近自主評估（'+chronicleTime(n.decision.tick*10)+'）：'+n.decision.reason:'')+(n.lastPublicCare!=null?'\n最近公費照護：'+chronicleTime(n.lastPublicCare*10)+'｜已獲支持 '+n.publicCareVisits+' 次':'');
}


function setupWorldScaleUI(){
 const origin=document.createElement('section');origin.id='worldOriginPanel';origin.className='agriculture-panel';origin.innerHTML='<h3>這次的世界</h3><p id="worldOriginReport" class="report"></p><p class="muted">每次開啟與建立新世界都重新隨機。地形與聚落會影響可用土地、採集距離和拓城路線；讀取存檔會回到原世界。</p>';$('panel-policy').append(origin);
 const section=document.createElement('section');section.id='worldScalePanel';section.className='agriculture-panel';section.innerHTML='<h3>世界探索</h3><button id="enableStreaming">啟用分區載入</button><p id="worldScaleReport" class="report"></p><p class="muted">啟用後，往東或南移動鏡頭即可繼續探索。未改造地形按需載入，建築、農田、庫存與河網保留；大型地圖會自動啟用。小地圖深色為尚未載入區域。</p>';$('panel-policy').append(section);$('enableStreaming').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping&&!transitioning){enableStreamWorld();renderWorldScale()}};
}
function renderWorldScale(){
 const origin=cities.capital?.origin;
 $('worldOriginReport').textContent=origin?.generation===5&&terrainVersion>=5?origin.label+'｜世界種子 '+seed+'\n開局全圖：水域 '+origin.initialResources.water+' 格、森林 '+origin.initialResources.tree+' 格、礦地 '+origin.initialResources.rock+' 格\n起始聚落依地形選址；上述是開局分布，並非目前可用庫存。':'世界種子 '+seed+'｜原有世界\n保留存檔中的地圖、居民與發展進度。';
 const store=GenesisStream.store(world);$('enableStreaming').disabled=!!store||mode!=='god'||jumping;
 $('worldScaleReport').textContent=store?'分區載入中｜地圖 '+W+' × '+H+'\n已載入 '+store.chunks.size+' / '+store.stats.limit+' 區｜本次已卸載 '+store.stats.evictions+' 區':'目前地圖 '+W+' × '+H+'，保持原地形。';
}


function setupOfflineUI(){
 const section=document.createElement('section');section.id='offlinePanel';section.className='agriculture-panel';section.innerHTML='<h3>離線世界</h3><label><input type="checkbox" id="offlineEnabled"> 啟用關閉後演化</label><p class="muted">從最後儲存時間計算，現實1秒對應遊戲1分鐘。讀檔後由你決定模擬、停止後續跑或略過；未啟用的舊存檔保持原時間。</p><p id="offlinePending" class="report"></p><label>本次最多模擬幾分鐘<input id="offlineMinutes" type="number" min="1" value="1440" step="1"></label><div class="button-row"><button id="resumeOffline">模擬離線進度</button><button id="skipOffline">略過離線進度</button><button id="cancelOffline" hidden>停止並保存</button></div><p id="offlineStatus" role="status"></p>';$('panel-policy').append(section);$('offlineEnabled').onchange=()=>{if(jumping)return;offlineState.enabled=$('offlineEnabled').checked;renderOffline()};$('resumeOffline').onclick=runOfflineProgress;$('skipOffline').onclick=skipOfflineProgress;$('cancelOffline').onclick=()=>{cancelOffline=true};
}
function renderOffline(){
 $('offlineEnabled').checked=offlineState.enabled;$('offlineEnabled').disabled=!saveStore.atomic||offlineRunning;
 $('offlinePending').textContent=saveStore.atomic?'待模擬 '+offlineState.pendingMinutes+' 分鐘（'+(offlineState.pendingMinutes/1440).toFixed(2)+' 天）':'此瀏覽器使用備援存檔；啟用離線演化需要IndexedDB。';
 $('resumeOffline').disabled=$('skipOffline').disabled=!saveStore.atomic||!offlineState.pendingMinutes||!offlineSession||offlineRunning||jumping;
}


function setupAudioUI(){
 const section=document.createElement('section');section.id='audioPanel';section.className='agriculture-panel';section.innerHTML='<h3>聲音</h3><label><input id="audioEnabled" type="checkbox"> 開啟音效與環境聲</label><label>音量<input id="audioVolume" type="range" min="0" max="100" value="20" aria-label="音量"></label><label><input id="audioMuted" type="checkbox"> 靜音</label><p id="audioStatus" class="muted">首次操作後開始播放；暫停、背景與跳越會停止環境聲。</p>';$('panel-policy').append(section);
 const preferences=sound.preferences;$('audioEnabled').checked=preferences.enabled;$('audioMuted').checked=preferences.muted;$('audioVolume').value=String(Math.round(preferences.volume*100));
 $('audioEnabled').onchange=async()=>{sound.configure({enabled:$('audioEnabled').checked});if($('audioEnabled').checked)$('audioStatus').textContent=await sound.arm()?'聲音已啟用，可隨時靜音或調整音量。':'此瀏覽器目前未啟用聲音。'};
 $('audioMuted').onchange=()=>sound.configure({muted:$('audioMuted').checked});$('audioVolume').oninput=()=>sound.configure({volume:Number($('audioVolume').value)/100});
 const gesture=()=>{if(sound.preferences.enabled&&!sound.context)sound.arm()};window.addEventListener('pointerdown',gesture);window.addEventListener('keydown',gesture);
 const trigger=art.trigger;art.trigger=(entity,kind,...args)=>{trigger(entity,kind,...args);if(entity===player)sound.effect(kind,performance.now())};
}

// Display preferences belong to this browser, not to the simulated world.
function setupVisualUI(){
 try{const saved=JSON.parse(localStorage.getItem('genesis-visual-style'));if(saved?.ground==='classic'||saved?.ground==='meadow')visualPreferences.ground=saved.ground;if(typeof saved?.revealCanopy==='boolean')visualPreferences.revealCanopy=saved.revealCanopy}catch{}
 const section=document.createElement('section');section.id='visualStylePanel';section.className='agriculture-panel';
 section.innerHTML='<h3>畫面風格</h3><label>地表風格<select id="groundStyle"><option value="meadow">柔和田園</option><option value="classic">原有草地</option></select></label><label><input id="revealCanopy" type="checkbox"> 自動淡化擋住角色的樹木與建築</label><p class="muted">降臨者或選取的居民走到樹木或建築後時，仍能看清位置。地表風格可隨時切換比較。</p>';$('panel-policy').append(section);
 $('groundStyle').value=visualPreferences.ground;$('revealCanopy').checked=visualPreferences.revealCanopy;
 const apply=()=>{visualPreferences.ground=$('groundStyle').value==='classic'?'classic':'meadow';visualPreferences.revealCanopy=$('revealCanopy').checked;try{localStorage.setItem('genesis-visual-style',JSON.stringify(visualPreferences))}catch{}invalidateRenderTerrain();draw()};
 $('groundStyle').onchange=apply;$('revealCanopy').onchange=apply;
}


function setupWorldEventsUI(){
 const section=document.createElement('section');section.id='worldEventPanel';section.className='agriculture-panel';
 section.innerHTML='<h3>世界事件</h3><label><input id="autoWorldEvents" type="checkbox"> 自動發生世界事件</label><p class="muted">50人起，每新增50人僅以5%機率判定一次；落空不發生，人口回升或讀檔不重抽。事件結束後至少恢復30天，自動事件僅溫和流感潮或未知熱症。</p><div class="agriculture-choices"><label>事件<select id="worldEventKind"><option value="influenza">流感潮</option><option value="fever">未知熱症</option><option value="plague">瘟疫</option></select></label><label>影響程度<select id="worldEventStrength"><option value="1">溫和</option><option value="2">嚴峻</option><option value="3">嚴重</option></select></label><label>持續天數<input id="worldEventDays" type="number" min="1" max="14" step="1" value="3"></label></div><div class="button-row"><button id="triggerWorldEvent">引發世界事件</button><button id="stopWorldEvent">轉入復原期</button></div><p id="worldEventReport" class="report"></p><h3>城市應對</h3><p id="eventCityName"></p><label>應對方式<select id="eventResponse"><option value="routine">日常應對</option><option value="care">加強照護</option><option value="distance">減少聚集</option></select></label><p id="eventResponseReport" class="report"></p><p class="muted">加強照護由公庫支付照護支援，缺錢時不會免費生效。減少聚集會安排部分工作輪休。生病與缺勤會減少供應，影響真實售價與居民支出。</p><p id="worldEventNotice" role="status"></p>';
 $('panel-policy').append(section);$('worldEventKind').value='influenza';$('worldEventStrength').value='1';$('worldEventDays').value='3';
 $('autoWorldEvents').onchange=()=>{if(mode==='god'&&!simulationBusy&&!jumping)worldEvents.auto=$('autoWorldEvents').checked;renderWorldEventsUI()};
 $('triggerWorldEvent').onclick=()=>{if(!beginWorldEvent($('worldEventKind').value,Number($('worldEventStrength').value),Number($('worldEventDays').value)))worldEventMessage='目前事件尚在進行，或設定不符；持續天數請填1–14的整數。';renderWorldEventsUI()};
 $('stopWorldEvent').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping&&GenesisWorldEvents.stop(worldEvents,time)){worldEventMessage='已轉入復原期；現有居民繼續休養，供應壓力及價格會隨時間逐步回穩。';note(worldEventMessage);observeChronicleEvent()}renderWorldEventsUI()};
 $('eventResponse').onchange=()=>{const city=cities[selectedCity],value=$('eventResponse').value;if(mode==='god'&&!simulationBusy&&!jumping&&city&&GenesisWorldEvents.responses[value])GenesisWorldEvents.ensureCity(city).response=value;renderWorldEventsUI()};
}
function renderWorldEventsUI(){
 if(!cities?.[selectedCity])return;const active=worldEvents.active,locked=mode!=='god'||simulationBusy||jumping||transitioning;
 $('autoWorldEvents').checked=worldEvents.auto;$('autoWorldEvents').disabled=locked;$('triggerWorldEvent').disabled=locked||!!active;$('stopWorldEvent').disabled=locked||!active||active.phase==='recovery';$('eventResponse').disabled=locked;
 const lottery=worldEvents.populationChecks;const lines=[active?GenesisWorldEvents.kinds[active.kind].name+'｜'+(active.phase==='outbreak'?'事件持續中':'復原期')+'｜累計病例 '+active.cases+' 人':'目前沒有世界事件'];
 if(lottery)lines.push('下次人口判定 '+lottery.next+' 人｜機率5%｜已判定 '+lottery.evaluated+' 次'+(time<worldEvents.cooldownUntil?'｜恢復緩衝中':''));
 for(const city of Object.values(cities)){const m=worldEvents.markets[city.id];if(!m)continue;lines.push(city.name+'：生病 '+m.ill+' 人、觀察 '+m.exposed+' 人、工作休養 '+m.absent+' 人｜供應壓力 '+Math.round(m.pressure*100)+'%','糧食 '+Math.round(city.price)+' G／份（同庫存參考價 '+m.basePrice+' G）；累計少出勤 '+Math.round(m.workMissed/6)+' 小時')}
 if(worldEvents.history[0])lines.push('上次事件：'+GenesisWorldEvents.kinds[worldEvents.history[0].kind].name+'，累計病例 '+worldEvents.history[0].cases+' 人，已復原');
 $('worldEventReport').textContent=lines.join('\n');$('worldEventNotice').textContent=worldEventMessage;
 const city=cities[selectedCity],health=city.publicHealth||{response:'routine',fundedUntil:0,spent:0};$('eventCityName').textContent='目前城市：'+city.name;$('eventResponse').value=health.response;
 $('eventResponseReport').textContent='累計照護支援 '+health.spent+' G（公庫移轉給居民）'+(health.response==='care'?'\n'+(health.fundedUntil>time?'照護已支付，剩餘約 '+Math.ceil((health.fundedUntil-time)/6)+' 小時':'尚待支付；每4小時至少1 G，人口每50人增加1 G'):health.response==='distance'?'\n部分居民輪休，降低聚集也會減少生產。':'');
}
function setupGrowthPlanningUI(){
 const section=document.createElement('section');section.id='cityGrowthPanel';section.className='agriculture-panel';
 section.innerHTML='<h3>城市自然成長</h3><div class="growth-demand"><label>住宅需求<meter id="growthHousing" min="0" max="100"></meter></label><label>糧食生產<meter id="growthProduction" min="0" max="100"></meter></label><label>建材工坊<meter id="growthIndustry" min="0" max="100"></meter></label><label>公共服務<meter id="growthServices" min="0" max="100"></meter></label></div><p id="cityGrowthReport" class="report"></p><div class="button-row"><button id="paintResidential">規劃住宅區</button><button id="paintCommercial">規劃商業區</button><button id="paintIndustry">規劃工坊區</button></div><p class="muted">先畫分區與道路，再讓居民按需求發展。道路會繞過障礙接到已有街道，新增支路每格仍消耗1木材；河流與保留綠地會影響可用建地。</p>';
 $('panel-cities').append(section);
 for(const [id,zone]of [['paintResidential','residential'],['paintCommercial','commercial'],['paintIndustry','industry']])$(id).onclick=()=>{if(mode!=='god'||simulationBusy||jumping)return;$('tab-policy').click();$('zonePaint').value=zone;$('zonePaint').onchange();$('terrainNotice').textContent='正在規劃'+GenesisCity.zones[zone].name+'；可直接在地圖拖曳，並使用復原。'};
}
function renderGrowthPlanningUI(){
 const city=cities[selectedCity];if(!city)return;const g=city.growth;
 for(const [id,key]of [['growthHousing','housing'],['growthProduction','production'],['growthIndustry','industry'],['growthServices','services']]){$(id).value=g?.[key]||0;$(id).setAttribute('aria-label',({housing:'住宅需求',production:'糧食生產需求',industry:'建材工坊需求',services:'公共服務需求'})[key]+' '+(g?.[key]||0)+'%')}
 $('cityGrowthReport').textContent=city.name+'｜'+(g?.reason||'正在觀察居民需求')+'\n'+(city.constructionStatus||'居民將依建材、空地與需求安排建設')+'\n追蹤後新增支路 '+(g?.roadsBuilt||0)+' 格';
 for(const id of ['paintResidential','paintCommercial','paintIndustry'])$(id).disabled=mode!=='god'||simulationBusy||jumping;
}

// Presentation-only wayfinding. It neither moves actors nor changes a save.
const villageGuide={world:null,target:null,menu:[],menuKey:'',menuWorld:null,menuShops:null,route:null,routeKey:'',routeStats:{searches:0,visited:0},message:''};
function resetVillageGuide(){villageGuide.world=null;villageGuide.target=null;villageGuide.menu=[];villageGuide.menuKey='';villageGuide.route=null;villageGuide.routeKey='';villageGuide.message=''}
function resolveVillageDestination(target){
 if(!target)return null;
 if(target.kind==='shop'){const s=shops[target.shopId];return s?{...target,x:s.x,y:s.y,city:s.city||'capital',name:def(target.shopId).name}:null}
 const city=cities[target.city];if(!city)return null;
 if(target.kind==='hub'){const hub=city.urbanPlan?.hubs.find(h=>h.id===target.hubId&&urbanHubOpen(h));return hub?{...target,x:hub.x,y:hub.y,size:hub.size,name:hub.name}:null}
 return {...target,x:city.x,y:city.y,name:city.name+' · 委託與捐助'};
}
function villageDestinations(){
 if(villageGuide.world!==world){resetVillageGuide();villageGuide.world=world}
 const city=cities[mode==='god'?selectedCity:cityAt(player.x,player.y)]||cities.capital;
 if(!city)return [];
 const point=mode==='god'?city:player,key=city.id+'|'+Math.floor(point.x/4)+','+Math.floor(point.y/4)+'|'+worldRevision+'|'+Math.floor(minutes()/10);
 if(villageGuide.menuWorld===world&&villageGuide.menuShops===shops&&villageGuide.menuKey===key)return villageGuide.menu;
 const distance=p=>Math.abs(point.x-p.x)+Math.abs(point.y-p.y),hubs=(city.urbanPlan?.hubs||[]).filter(urbanHubOpen).sort((a,b)=>Number(b.primary)-Number(a.primary)||distance(a)-distance(b));
 const menu=hubs.slice(0,3).map(h=>({id:'hub:'+h.id,kind:'hub',hubId:h.id,city:city.id,x:h.x,y:h.y,size:h.size,name:h.name,label:(h.primary?'城鎮核心':'街坊廣場')+' · '+h.name}));
 menu.push({id:'board:'+city.id,kind:'board',city:city.id,x:city.x,y:city.y,name:city.name+' · 委託與捐助',label:'市民委託與捐助'});
 const best={};
 for(const id of Object.keys(shops)){
  const s=shops[id];if((s.city||'capital')!==city.id)continue;
  const score=distance(s)+(shopOpen(id)?0:10000)+(ownerPresent(id)?0:5000)+(s.commerce?.status==='closed'?20000:0);
  if(!best[s.type]||score<best[s.type].score)best[s.type]={id,score};
 }
 for(const type of Object.keys(shopDefs))if(best[type]){const id=best[type].id,s=shops[id];menu.push({id:'shop:'+id,kind:'shop',shopId:id,city:city.id,x:s.x,y:s.y,name:def(id).name,label:def(id).name+' · '+(shopOpen(id)?ownerPresent(id)?'營業中':'店主未到':'暫未營業')})}
 const marked=resolveVillageDestination(villageGuide.target);if(marked&&!menu.some(t=>t.id===marked.id))menu.push({...marked,label:marked.name+' · 已標記'});
 villageGuide.menuKey=key;villageGuide.menuWorld=world;villageGuide.menuShops=shops;villageGuide.menu=menu;return menu;
}
function villageDestinationReached(point,target){
 if(target.kind==='shop'){const entry=buildingAccess(target)?.entry;if(entry)return sameHome(point,entry)}
 const d=Math.abs(point.x-target.x)+Math.abs(point.y-target.y);
 return d<=(target.kind==='board'?2:target.kind==='hub'?Math.max(1,(target.size||3)-1):1);
}
function findVillageRoute(start,target,budget=4096){
 // Budget applies to actual visited land, including streamed worlds. No virtual
 // W*H array, world expansion, terrain edits, production or world RNG here.
 if(!inside(start.x,start.y)||!walk(start.x,start.y))return {status:'blocked',path:[],visited:0};
 const queue=[{x:start.x,y:start.y,parent:-1}],seen=new Set([start.x+','+start.y]);let head=0;
 while(head<queue.length&&head<budget){const point=queue[head];
  if(villageDestinationReached(point,target)){
   const path=[];for(let i=head;i>=0;i=queue[i].parent)path.push({x:queue[i].x,y:queue[i].y});return {status:'ready',path:path.reverse(),visited:head+1};
  }
  for(const [dx,dy]of moves){const x=point.x+dx,y=point.y+dy,key=x+','+y;if(!seen.has(key)&&inside(x,y)&&walk(x,y)){seen.add(key);queue.push({x,y,parent:head})}}
  head++;
 }
 return {status:head>=budget?'far':'blocked',path:[],visited:head};
}
function villageRoute(){
 if(villageGuide.world!==world){resetVillageGuide();villageGuide.world=world}
 const target=resolveVillageDestination(villageGuide.target);if(!target||mode!=='player'||room)return null;
 const key=worldRevision+'|'+target.id+'|'+target.x+','+target.y+'|'+player.x+','+player.y;
 if(villageGuide.routeKey===key)return villageGuide.route;
 const previous=villageGuide.route,oldKey=villageGuide.routeKey.split('|'),sameTerrain=oldKey[0]===String(worldRevision)&&oldKey[1]===target.id&&oldKey[2]===target.x+','+target.y;
 let result=null;
 if(previous?.status==='ready'&&sameTerrain){const i=previous.path.findIndex(p=>p.x===player.x&&p.y===player.y);if(i>=0)result={...previous,path:previous.path.slice(i)}}
 if(!result){result=findVillageRoute(player,target);villageGuide.routeStats.searches++;villageGuide.routeStats.visited=result.visited}
 villageGuide.routeKey=key;villageGuide.route=result;return result;
}
function markVillageDestination(id){
 if(jumping||transitioning||room||$('shop').open||$('saveManager').open)return false;
 const target=villageDestinations().find(t=>t.id===id);if(!target)return false;
 villageGuide.target={...target};villageGuide.routeKey='';villageGuide.message='';
 if(mode==='god'){cam.x=target.x+.5;cam.y=target.y+.5;cam.z=Math.max(1,cam.z)}
 canvas.scrollIntoView?.({block:'center',behavior:'auto'});canvas.focus({preventScroll:true});renderVillageGuide();return true;
}
function villageNextActivity(menu){if(animalActive())return {text:'先標記成熟農作物或麵包，靠近按 E 叼起；嘎叫會讓附近居民回應，再帶著物品游泳上岸。',label:'查看鴨子願望',action:'animal'};
 const shop=type=>menu.find(t=>t.kind==='shop'&&kind(t.shopId)===type&&shopOpen(t.shopId)&&ownerPresent(t.shopId));
 if(mode==='god')return {text:'先觀察城鎮核心與街道，再降臨成為其中一員。新設施會由居民依需求建立。',label:'降臨開始生活',action:'descent'};
 if(room)return {text:atCounter()?ownerPresent(room.id)?'櫃台前按 E 購物或供應原料；收購依本店需求與現金付款。':'店主暫時不在櫃台，可稍候或從下方門口離開。':atDoor()?'門口按 E 返回室外。':'沿中央通道走到櫃台前按 E；下方門口可離開。',label:'查看生活與委託',action:'life'};
 if(player.hunger>=50&&(player.bread>0||player.food>0))return {text:'先吃背包裡的'+(player.bread>0?'麵包':'糧食')+'補充飽足，再繼續工作與交易。',label:player.bread>0?'吃麵包':'吃糧食',action:player.bread>0?'eat':'meal'};
 const supply=[];
 for(const target of menu)if(target.kind==='shop')for(const key of Object.keys(localMaterialTargets[kind(target.shopId)]||{})){
  const offer=shopSupplyQuote(target.shopId,key);if(offer.quantity>0)supply.push({target,offer,distance:Math.abs(player.x-target.x)+Math.abs(player.y-target.y)});
 }
 supply.sort((a,b)=>a.distance-b.distance);
 if(supply.length){const {target,offer}=supply[0];return {text:target.name+'需要'+freightResourceNames[offer.key]+'。帶到店內櫃台，可供應 '+offer.quantity+' 份、收到 '+offer.quantity*offer.unitPrice+' G；店主會用收到的原料製作商品。',label:'前往供應'+freightResourceNames[offer.key],target:target.id}}
 if(player.bread>0||player.food>0)return {text:'背包已有食物。可以認識居民、學習手藝，或到市集出售材料；先保存這個世界，稍後可讀回續玩。',label:'保存目前世界',action:'save'};
 const bakery=shop('bakery');if(bakery&&shops[bakery.shopId].stock.bread>0&&player.gold>=itemPrice(bakery.shopId,'bread'))return {text:'先找到營業中的麵包店，走近按 E 進門，再到櫃台購買食物。麵包 '+itemPrice(bakery.shopId,'bread')+' G；你有 '+player.gold+' G。',label:'尋找麵包店',target:bakery.id};
 const market=shop('market');if(market&&shops[market.shopId].stock.food>0&&player.gold>=itemPrice(market.shopId,'food'))return {text:'市集有糧食出售，價格 '+itemPrice(market.shopId,'food')+' G。進店到櫃台購買，離開後可用「吃糧食」進食。',label:'尋找市集',target:market.id};
 for(const target of menu)if(target.kind==='shop'&&workingShopOwner(target.shopId)){
  const key=Object.keys(localMaterialTargets[kind(target.shopId)]||{}).find(key=>shopMaterialNeed(target.shopId,key)>0&&shops[target.shopId].cash>=GenesisLogistics.prices[key]);
  if(key&&['wood','ore','fiber'].includes(key))return {text:target.name+'缺少'+freightResourceNames[key]+'。'+(key==='ore'?'走到岩石旁使用「採礦」。':'走到樹木旁使用「採集」，可取得木材與纖維。')+'將原料帶到店內櫃台供應，收入來自店鋪現金；製成的商品也會供居民購買。',label:'查看缺料商店',target:target.id};
 }
 const library=shop('library');if(library)return {text:'城市暫無採購需求時，仍可去圖書館、認識居民或累積工作經驗；參與生活會留下真實結果。',label:'尋找圖書館',target:library.id};
 return {text:'服務正在形成，或店主尚未就位。可以先採集、照料農田、認識居民，再到生活面板查看本城需求與委託。',label:'查看生活與委託',action:'life'};
}
function setupVillageGuide(){
 const section=document.createElement('section');section.id='villageGuide';section.className='village-guide';section.setAttribute('aria-labelledby','villageGuideTitle');
 section.innerHTML='<div class="village-guide-heading"><strong id="villageGuideTitle">村莊導覽</strong><span id="villageGuideSummary"></span></div><div class="village-guide-controls"><label for="villageDestination">目的地</label><select id="villageDestination"></select><button id="villageTrack" type="button">標出路線</button><button id="villageClear" type="button">取消標記</button></div><p id="villageGuideStatus" role="status"></p><div class="village-guide-next"><p id="villageNextStep"></p><button id="villageAction" type="button"></button></div>';
 $('weatherStatus').before?.(section);
 $('villageTrack').onclick=()=>markVillageDestination($('villageDestination').value);
 $('villageClear').onclick=()=>{villageGuide.target=null;villageGuide.route=null;villageGuide.routeKey='';canvas.focus({preventScroll:true});renderVillageGuide()};
 $('villageAction').onclick=()=>{
  if(jumping||transitioning)return;const activity=villageNextActivity(villageDestinations());
  if(activity.target){$('villageDestination').value=activity.target;markVillageDestination(activity.target)}
  else if(activity.action==='descent'){canvas.scrollIntoView?.({block:'center',behavior:'auto'});$('mode').click?.()}
  else if(activity.action==='eat'||activity.action==='meal'){act(activity.action);canvas.focus({preventScroll:true});renderVillageGuide()}
  else if(activity.action==='save')$('openSaves').click?.();else if(activity.action==='animal')$('animalPanel').scrollIntoView?.({block:'nearest',behavior:'auto'});
  else{$('tab-life').click?.();$('panel-life').scrollIntoView?.({block:'nearest',behavior:'auto'})}
 };
}
function renderVillageGuide(){
 if(!player||!cities.capital)return;
 const menu=villageDestinations(),city=cities[mode==='god'?selectedCity:cityAt(player.x,player.y)]||cities.capital,select=$('villageDestination');
 const set=(id,text)=>{const e=$(id);if(e.textContent!==text)e.textContent=text};
 const signature=menu.map(t=>t.id+':'+t.label).join('|');
 if(select.dataset.signature!==signature){const previous=select.value;select.replaceChildren();for(const t of menu){const option=document.createElement('option');option.value=t.id;option.textContent=t.label;select.append(option)}select.value=menu.some(t=>t.id===previous)?previous:menu[0]?.id||'';select.dataset.signature=signature}
 const hubs=(city.urbanPlan?.hubs||[]).filter(urbanHubOpen);set('villageGuideSummary',city.name+' · '+(hubs.length?'核心與廣場 '+hubs.length+' 處':'聚落正在形成'));
 set('villageTrack',mode==='god'?'標記並定位':'標出路線');$('villageTrack').disabled=jumping||transitioning||!!room||!menu.length;$('villageClear').disabled=!villageGuide.target;
 const target=resolveVillageDestination(villageGuide.target),route=villageRoute();
 let status='選擇核心、廣場或附近服務；標記只會指路，不會自動移動角色。';
 if(villageGuide.target&&!target){status='原目的地已經改變，請重新選擇服務。';villageGuide.target=null}
 else if(target){
  const service=target.kind==='shop'?shopEntryInfo(target.shopId):null;
  if(room)status='你正在'+def(room.id).name+'內。到櫃台前交易，或從下方出口返回街道。';
  else if(mode==='god')status='已標記 '+target.name+'。降臨後會從角色原位置沿現有通路指引。';
  else if(route?.status==='ready'){
   const steps=route.path.length-1;status=(steps?'沿標示走 '+steps+' 格，到 '+target.name+'。':'已到 '+target.name+' 附近。')+(target.kind==='shop'?(service.open?(steps?'抵達後按 E 進門，到櫃台再按 E 交易。':'按 E 進門，到櫃台再按 E 交易。'):service.message):target.kind==='board'?'打開「生活」可辦委託與捐助；本城沒有需求時可先學習或交談。':'觀察居民採買與休憩；沿主街可找到商店與住宅。');
  }else status=route?.status==='far'?'目的地較遠，請先沿現有街道靠近，再重新標記。':'目前沒有找到可通行的路，請尋找橋梁或整理通路後再試。';
 }
 if(animalActive()){status='鴨子不能進入商店；依「城鎮裡的一隻鴨」尋找成熟農作物、麵包與水岸，E 叼放、空白鍵叫喚。'}set('villageGuideStatus',status);const activity=villageNextActivity(menu);set('villageNextStep',activity.text);set('villageAction',activity.label);$('villageAction').disabled=jumping||transitioning;
}

// Animal descent is an isolated domain module in the existing player-life
// script. The static entry and script order are preserved. No state is created
// until a player explicitly selects an animal; readers never mutate snapshots.
(function(root){
 'use strict';
 const wishes={hello:'讓一位居民注意到你',borrow:'叼起食物，讓失主發現',returned:'把物品歸還給失主',swim:'游進水裡，再平安上岸',crowd:'讓兩位成年人注意到你'};
 function create(x,y){return {version:1,x,y,humanPosition:{x,y},direction:'down',stamina:100,held:null,nextItem:1,items:[],reactors:[],noticed:[],completed:{},stats:{calls:0,taken:0,returned:0,swims:0},wasSwimming:false,lastMinute:0,cooldowns:{}}}
 function validState(data){
  const p=data.player;if(!p)return true;const a=p.duck;if(p.form!=null&&!['human','duck'].includes(p.form))return false;if(!a)return p.form!=='duck';
  const point=q=>q&&Number.isSafeInteger(q.x)&&Number.isSafeInteger(q.y)&&q.x>=0&&q.y>=0&&q.x<data.W&&q.y<data.H,integer=n=>Number.isSafeInteger(n)&&n>=0,record=o=>o&&typeof o==='object'&&!Array.isArray(o);
  if(a.version!==1||!point(a)||!point(a.humanPosition)||!['up','down','left','right'].includes(a.direction)||!Number.isFinite(a.stamina)||a.stamina<0||a.stamina>100||!integer(a.nextItem)||a.nextItem<1||!integer(a.lastMinute)||typeof a.wasSwimming!=='boolean'||!Array.isArray(a.items)||a.items.length>16||!Array.isArray(a.reactors)||a.reactors.length>3||!Array.isArray(a.noticed)||a.noticed.length>64||!record(a.completed)||!record(a.stats)||!record(a.cooldowns))return false;
  if(Object.entries(a.completed).some(([k,v])=>!Object.hasOwn(wishes,k)||!integer(v))||!['calls','taken','returned','swims'].every(k=>integer(a.stats[k]))||a.noticed.some(v=>!integer(v))||new Set(a.noticed).size!==a.noticed.length||Object.entries(a.cooldowns).length>64||Object.values(a.cooldowns).some(v=>!integer(v)))return false;
  const ids=new Set();let carried=0;
  for(const item of a.items){if(!item||typeof item.id!=='string'||!/^duck:[1-9][0-9]*$/.test(item.id)||Number(item.id.slice(5))>=a.nextItem||ids.has(item.id)||!point(item)||!['bread','food','feed'].includes(item.good)||item.quantity!==1||!['carried','ground'].includes(item.status)||typeof item.shopId!=='string'||item.shopId.length>100||!integer(item.ownerId)||typeof item.city!=='string'||!data.cities?.[item.city]||typeof item.noticed!=='boolean')return false;
   if(item.good!=='bread'){const crop=root.GenesisAgriculture?.crops[item.cropId];if(item.origin!=='farm'||!point(item.farm)||!crop||item.good!==(crop.feed?'feed':'food')||item.shopId!=='')return false}
   ids.add(item.id);if(item.status==='carried'){carried++;if(a.held!==item.id)return false}}
  if(p.form==='duck'&&(!point(p)||p.x!==a.x||p.y!==a.y)||a.held!=null&&typeof a.held!=='string'||carried!==(a.held?1:0)||a.held&&!ids.has(a.held)||p.form!=='duck'&&carried)return false;
  const residents=new Set();for(const reaction of a.reactors){if(!reaction||!integer(reaction.id)||residents.has(reaction.id)||!point(reaction.origin)||!['notice','confirm','approach','wait'].includes(reaction.phase)||!['call','recover'].includes(reaction.kind)||!integer(reaction.until)||!integer(reaction.next)||typeof reaction.previous!=='string'||reaction.previous.length>120||reaction.itemId!=null&&!ids.has(reaction.itemId))return false;residents.add(reaction.id)}
  return true;
 }
 root.GenesisAnimal={wishes,create,validState};
})(typeof window==='undefined'?globalThis:window);

const animalRuntime={world:null,player:null,sprintUntil:0,sprintReady:0,pose:null,poseAt:0,poseItemId:null,poseUntil:0,stunnedUntil:0,callReady:0,uiForm:null,query:null,queryKey:'',reactionIds:new Set(),notices:new Map(),pickupGuide:false};
function animalActive(){return player?.form==='duck'&&!!player.duck}
function animalState(){return player?.duck||null}
function animalClock(){return animalActive()?art.now:performance.now()}
function playerMoveDuration(){return animalActive()&&performance.now()<animalRuntime.sprintUntil?110:180}
function animalWalk(x,y){return inside(x,y)&&(walk(x,y)||at(x,y).type==='water')}
function resetAnimalRuntime(){Object.assign(animalRuntime,{world,player,sprintUntil:0,sprintReady:0,pose:null,poseAt:0,poseItemId:null,poseUntil:0,stunnedUntil:0,callReady:0,uiForm:null,query:null,queryKey:'',pickupGuide:false});animalRuntime.reactionIds=new Set(animalState()?.reactors.map(r=>r.id)||[]);animalRuntime.notices=new Map()}
function animalActor(){const a=animalState();return animalActive()?player:a}
function animalHeld(){const a=animalState();return a?.items.find(item=>item.id===a.held)||null}
function animalFeedback(text){playerMessage(text);const node=$('animalMessage');if(node)node.textContent=text}
function animalComplete(id){const a=animalState();if(a&&a.completed[id]==null){a.completed[id]=minutes();note('鴨子願望完成：'+GenesisAnimal.wishes[id]);animalFeedback('願望完成：'+GenesisAnimal.wishes[id])}}
function animalFormChange(form){
 if(!['human','duck'].includes(form)||room||jumping||transitioning||simulationBusy)return false;
 const current=animalActive()?'duck':'human';if(form===current)return true;
 if(current==='duck'){
  if(at(player.x,player.y).type==='water'){animalFeedback('先游回岸上，才能恢復人類。');return false}
  if(animalHeld()){animalFeedback('先放下或歸還嘴上的'+animalItemName(animalHeld())+'，再恢復人類。');return false}
  Object.assign(player.duck,{x:player.x,y:player.y});for(const r of [...player.duck.reactors])animalRelease(r,'恢復日常');
  const position=mode==='god'?player.duck.humanPosition:player;player.form='human';player.x=position.x;player.y=position.y;
 }else{
  if(!player.duck)player.duck=GenesisAnimal.create(player.x,player.y);
  const a=player.duck;a.humanPosition={x:player.x,y:player.y};a.lastMinute=minutes();player.form='duck';player.x=a.x;player.y=a.y;
 }
 motion.reset();playerInput.clear();resetAnimalRuntime();resetVillageGuide();controls();refresh();return true;
}
function animalLanding(){
 if(!animalActive())return playerLanding();
 if(animalWalk(player.x,player.y))return {x:player.x,y:player.y,relocated:false};
 for(let radius=1;radius<=6;radius++)for(let dx=-radius;dx<=radius;dx++){const dy=radius-Math.abs(dx);for(const y of dy?[player.y-dy,player.y+dy]:[player.y])if(animalWalk(player.x+dx,y))return {x:player.x+dx,y,relocated:true}}
 return null;
}
function animalSetPosition(){const a=animalState();a.x=player.x;a.y=player.y;const item=animalHeld();if(item){item.x=player.x;item.y=player.y}animalRuntime.queryKey=''}
function animalPoseAction(name,duration=700,itemId=null){animalRuntime.pose=name;animalRuntime.poseAt=art.now;animalRuntime.poseItemId=itemId;animalRuntime.poseUntil=art.now+duration}
function animalEligible(n,owner=false){
 if(!n||n.age<18||n.health<65||n.hunger>55||n.energy<30||n.sickUntil>time||GenesisWorldEvents.ill(n,time)||n.localCargo||localCargoVisual.get(n)?.status==='carrying'||n.job==='運輸員'||n.remoteJourney)return false;
 if(owner)return true;
 return !indoorNPC(n)&&!(n.shop&&shopOpen(n.shop))&&!['耕作','採集木材','開採礦石','採收糧食','採收牧草','種植樹苗','前往診所','用餐','購買並食用麵包','前往麵包店','回家休息','休息'].includes(n.action)&&(!businessHours()||['leisure','social','family','play'].includes(n.routine)||n.action?.includes('休憩'));
}
function animalOwnsResident(n){return !!animalState()?.reactors.some(r=>r.id===n.id)}
function animalRelease(reaction,reason='恢復日常'){
 const a=animalState();if(!a)return;const n=npcIndex.get(reaction.id);if(n&&/^鴨子：/.test(n.action)){n.action=reaction.previous||reason;travelIntents.delete(n)}a.reactors=a.reactors.filter(r=>r!==reaction);a.cooldowns[reaction.id]=minutes()+30;
 const keys=Object.keys(a.cooldowns);for(const key of keys)if(a.cooldowns[key]<minutes()||Object.keys(a.cooldowns).length>64)delete a.cooldowns[key];
}
function animalReact(n,kind,item=null){
 const a=animalState();if(!a||a.reactors.length>=3||a.reactors.some(r=>r.id===n.id)||(a.cooldowns[n.id]||0)>minutes()||!animalEligible(n,kind==='recover'))return false;
 a.reactors.push({id:n.id,kind,itemId:item?.id||null,phase:'notice',origin:{x:n.x,y:n.y},until:minutes()+18,next:minutes()+1,previous:n.action||'日常生活'});travelIntents.delete(n);n.action='鴨子：注意聲音';return true;
}
function animalNearbyShop(){
 const choices=[];for(const id of Object.keys(shops)){const sh=shops[id],entry=buildingAccess(sh)?.entry;if(sh.stock?.bread>=1&&shopOpen(id)&&ownerPresent(id)&&entry&&walk(player.x,player.y)&&Math.abs(player.x-entry.x)+Math.abs(player.y-entry.y)<=1)choices.push(id)}return choices.sort()[0]||null;
}
function animalItemName(item){return item?.good==='bread'?'麵包':GenesisAgriculture.crops[item?.cropId]?.name||'物品'}
function animalCropAt(point){
 if(!point||!inside(point.x,point.y))return null;const tile=at(point.x,point.y),city=tile.city||cityAt(point.x,point.y);
 if(tile.type!=='farm'||tile.growth<100||!cities[city])return null;
 const cropId=Object.hasOwn(GenesisAgriculture.crops,tile.cropId)?tile.cropId:'wheat';return {kind:'crop',x:point.x,y:point.y,city,cropId,name:GenesisAgriculture.crops[cropId].name};
}
function animalPickupOffer(){
 const a=animalState();if(!a)return null;const held=animalHeld();if(held)return {kind:'drop',item:held,name:animalItemName(held),x:player.x,y:player.y};
 const loose=a.items.filter(i=>i.status==='ground'&&Math.abs(i.x-player.x)+Math.abs(i.y-player.y)<=1).sort((a,b)=>a.id.localeCompare(b.id))[0];
 if(loose)return {kind:'ground',item:loose,name:animalItemName(loose),x:loose.x,y:loose.y};
 if(a.items.length>=16)return null;
 const id=animalNearbyShop();if(id){const entry=buildingAccess(shops[id]).entry;return {kind:'shop',id,name:'麵包',x:entry.x,y:entry.y}}
 for(const p of nearPlayerTiles()){const crop=animalCropAt(p);if(crop)return crop}return null;
}
function animalPickupReason(){
 if(animalState()?.items.length>=16)return '地上已有16份物品，先歸還一些再繼續。';
 const farm=nearPlayerTiles().find(p=>p.t.type==='farm');if(farm)return GenesisAgriculture.crop(farm.t).name+'還沒成熟（'+Math.floor(farm.t.growth)+'%）；成熟後在旁邊按 E。';
 return '目前旁邊沒有可叼物。可叼成熟農作物、營業麵包店門口的麵包，或已放下的物品；樹木、石頭和建築不能叼走。';
}
function animalTake(){
 const a=animalState(),offer=animalPickupOffer();if(!offer){animalFeedback(animalPickupReason());return false}
 if(offer.kind==='drop'){const item=offer.item;item.status='ground';item.x=player.x;item.y=player.y;a.held=null;animalPoseAction('drop',500,item.id);animalFeedback('已放下'+offer.name+'；'+(at(player.x,player.y).type==='water'?'物品浮在水面，帶回岸邊才能歸還。':'可再按 E 叼起，或讓失主走近取回。'));return true}
 if(offer.kind==='ground'){const item=offer.item;item.status='carried';item.x=player.x;item.y=player.y;a.held=item.id;animalPoseAction('pickup',500,item.id);animalFeedback('叼起地上的'+offer.name+'；E 放下，或回原店／農田歸還。');return true}
 if(offer.kind==='crop'){
  const tile=at(offer.x,offer.y),result=withCity(offer.city,()=>{const harvested=harvestField(tile,1);if(harvested){if(harvested.feed)GenesisAgriculture.ensureCity(cities[activeCity]).feed--;else food--}return harvested});
  if(!result)return false;
  const owner=npcs.filter(n=>(n.city||'capital')===offer.city&&n.job==='農夫'&&n.age>=18).sort((a,b)=>Math.abs(a.x-offer.x)+Math.abs(a.y-offer.y)-Math.abs(b.x-offer.x)-Math.abs(b.y-offer.y)||a.id-b.id)[0];
  const item={id:'duck:'+a.nextItem++,origin:'farm',farm:{x:offer.x,y:offer.y},cropId:result.id,good:result.feed?'feed':'food',quantity:1,shopId:'',ownerId:owner?.id||0,city:offer.city,x:player.x,y:player.y,status:'carried',noticed:false};
  a.items.push(item);a.held=item.id;a.stats.taken++;animalRuntime.queryKey='';animalPoseAction('pickup',500,item.id);if(owner)animalReact(owner,'recover',item);animalFeedback('叼起成熟的'+animalItemName(item)+'！農田已實際採收；E 放下，回田邊可歸還。');return true;
 }
 const id=offer.id;
 const sh=shops[id],item={id:'duck:'+a.nextItem++,good:'bread',quantity:1,shopId:id,ownerId:sh.owner,city:sh.city||'capital',x:player.x,y:player.y,status:'carried',noticed:false};
 sh.stock.bread--;a.items.push(item);a.held=item.id;a.stats.taken++;animalPoseAction('pickup',500,item.id);animalReact(npcIndex.get(sh.owner),'recover',item);animalFeedback('叼起一份真正的店鋪麵包！失主會注意到。E 放下，走回門前可歸還。');return true;
}
function animalReturn(item=animalHeld(),resident=null){
 const a=animalState();if(!item||!a.items.includes(item))return false;const caught=!!resident&&item.status==='carried'&&animalActive();let id=item.shopId,sh=shops[id];
 if(item.good==='bread'){
  if(!sh){id=Object.keys(shops).find(id=>(shops[id].city||'capital')===item.city&&shops[id].type==='bakery');sh=shops[id]}
  if(!sh){animalFeedback('原店已經不存在；麵包仍保留在世界中，待同城麵包店重開再歸還。');return false}
  if(!resident){const entry=buildingAccess(sh)?.entry;if(!entry||!walk(player.x,player.y)||Math.abs(player.x-entry.x)+Math.abs(player.y-entry.y)>1){animalFeedback('請走到原店門口歸還，或讓失主在陸地上走近取回。');return false}}
  sh.stock.bread=(sh.stock.bread||0)+1;
 }else{
  if(!cities[item.city]){animalFeedback('原城市已不存在，物品仍保留。');return false}
  if(!resident&&!nearPlayerTiles().some(p=>p.t.type==='farm'&&(p.t.city||cityAt(p.x,p.y))===item.city)){animalFeedback('請帶回原城市的農田旁歸還，或讓農夫在岸上走近取回。');return false}
  withCity(item.city,()=>{if(item.good==='feed')GenesisAgriculture.ensureCity(cities[activeCity]).feed++;else food++});
 }
 a.items=a.items.filter(i=>i!==item);if(a.held===item.id)a.held=null;a.stats.returned++;
 for(const r of [...a.reactors])if(r.itemId===item.id)animalRelease(r);
 if(caught){const away=moves.map(([dx,dy])=>({x:player.x+dx,y:player.y+dy})).filter(p=>walk(p.x,p.y)&&Math.abs(p.x-resident.x)+Math.abs(p.y-resident.y)>Math.abs(player.x-resident.x)+Math.abs(player.y-resident.y))[0];if(away){player.x=away.x;player.y=away.y;animalSetPosition()}animalRuntime.stunnedUntil=art.now+600;}if(item.noticed)animalComplete('returned');animalPoseAction('drop',500,item.id);animalFeedback((resident?resident.name+'取回'+animalItemName(item)+'，回去繼續生活。':'已歸還'+animalItemName(item)+'；'+(item.good==='bread'?'原店庫存':'原城市收成')+'增加一份。')+' 沒有花費人類金幣。');return true;
}
function animalCanNotice(n){return !!n&&n.age>=18&&n.health>=40&&n.hunger<=85&&n.energy>=15&&!(n.sickUntil>time)&&!GenesisWorldEvents.ill(n,time)&&!indoorNPC(n)&&!n.remoteJourney}
function animalCall(){
 if(performance.now()<animalRuntime.callReady){animalFeedback('稍等一秒，再嘎一聲。');return false}animalRuntime.callReady=performance.now()+1000;const a=animalState();a.stats.calls++;animalPoseAction('call',900);sound.effect('talk',performance.now());
 const candidates=npcs.filter(n=>Math.abs(n.x-player.x)+Math.abs(n.y-player.y)<=7&&animalCanNotice(n)).sort((a,b)=>Math.abs(a.x-player.x)+Math.abs(a.y-player.y)-Math.abs(b.x-player.x)-Math.abs(b.y-player.y)||a.id-b.id).slice(0,3);
 animalRuntime.notices=new Map();
 for(const n of candidates){const follows=animalReact(n,'call');animalRuntime.notices.set(n.id,{until:art.now+3500,label:follows?'咦，鴨子？':'嘎？我看到你了！'});if(!a.noticed.includes(n.id)&&a.noticed.length<64)a.noticed.push(n.id)}
 if(candidates.length){animalComplete('hello');if(a.noticed.length>=2)animalComplete('crowd')}
 animalFeedback(candidates.length?'嘎！'+candidates.map(n=>n.name).join('、')+'回應了你；正在工作的人會繼續工作。':'嘎！附近沒有能回應的室外成年居民；靠近街上的居民再試。');return true;
}
function animalAct(action){
 if(!animalActive()||mode!=='player')return false;
 if(paused||document.hidden){animalFeedback('鴨子和居民一起暫停；按「繼續」後探索。');return false}
 if(simulationBusy){animalFeedback('城鎮正在完成當刻結算，稍候即可繼續。');return false}
 if(art.now<animalRuntime.stunnedUntil){animalFeedback('被失主攔下了，退開一下就能繼續探索。');return false}const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},a=animalState();
 if(dirs[action]){
  const [dx,dy]=dirs[action],x=player.x+dx,y=player.y+dy;ensureExplorable(x,y);a.direction=action;motion.face(player,action,art.now);
  if(!animalWalk(x,y)){animalFeedback('前面是樹木、圍欄或建築；鴨子也需要繞路。');return false}
  const wasWater=at(player.x,player.y).type==='water';player.x=x;player.y=y;animalSetPosition();playerFeedback.until=0;
  const swimming=at(x,y).type==='water';if(swimming&&!wasWater){a.wasSwimming=true;a.stats.swims++;animalFeedback('已游進水面。按方向鍵游回岸上；水中不能變回人類。')}if(wasWater&&!swimming&&a.wasSwimming)animalComplete('swim');
  if(performance.now()<animalRuntime.sprintUntil){a.stamina=Math.max(0,a.stamina-5);if(a.stamina<5)animalRuntime.sprintUntil=0}
  renderPlayerExperienceUI();return true;
 }
 if(['interact','quack','returnItem'].includes(action)){const result=action==='interact'?animalTake():action==='quack'?animalCall():animalReturn();renderAnimalUI();return result}
 if(action==='sprint'){
  const now=performance.now();if(a.stamina<20||now<animalRuntime.sprintReady){animalFeedback('短跑需要20耐力，且每次之後要稍作休息。');return false}
  animalRuntime.sprintUntil=now+1400;animalRuntime.sprintReady=now+5000;animalFeedback('短跑開始！按住方向移動；耐力會在世界時間前進時恢復。');return true;
 }
 return false;
}
function animalResidentEconomy(n){
 const a=animalState(),r=a?.reactors.find(r=>r.id===n.id);if(!r)return false;
 if(!animalEligible(n,r.kind==='recover')){animalRelease(r);return false}
 n.action='鴨子：'+({notice:'注意聲音',confirm:'確認物品去向',approach:r.kind==='recover'?'追近取回物品':'好奇走近',wait:'在岸邊等候'})[r.phase];return true;
}
function animalLandRoute(n,target,budget=768){
 const queue=[{x:n.x,y:n.y}],seen=new Map([[n.x+','+n.y,null]]);let reached=null;
 for(let i=0;i<queue.length&&i<budget;i++){const p=queue[i];if(Math.abs(p.x-target.x)+Math.abs(p.y-target.y)<=1&&walk(p.x,p.y)){reached=p;break}for(const [dx,dy]of moves){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(!seen.has(k)&&walk(x,y)){seen.set(k,p);queue.push({x,y})}}}
 if(!reached)return null;const path=[];for(let p=reached;p;p=seen.get(p.x+','+p.y))path.push(p);return path.reverse();
}
function updateAnimalMinute(){
 const a=animalState();if(!a)return;if(animalRuntime.world!==world||animalRuntime.player!==player)resetAnimalRuntime();const now=minutes(),delta=Math.max(0,now-a.lastMinute);if(!delta)return;a.lastMinute=now;a.stamina=Math.min(100,a.stamina+Math.min(10,delta)*.7);
 for(const r of [...a.reactors]){
  const n=npcIndex.get(r.id),item=r.itemId?a.items.find(i=>i.id===r.itemId):null,target=item?(item.status==='carried'?animalActor():item):animalActor();
  if(!n||!target||r.itemId&&!item||r.until<=now||Math.abs(n.x-r.origin.x)+Math.abs(n.y-r.origin.y)>18||!animalEligible(n,r.kind==='recover')||r.kind==='call'&&!animalActive()){animalRelease(r);continue}
  if(now<r.next)continue;
  if(r.phase==='notice'){
   r.phase='confirm';r.next=now+1;if(!a.noticed.includes(n.id)&&a.noticed.length<64)a.noticed.push(n.id);animalComplete('hello');if(a.noticed.length>=2)animalComplete('crowd');
   if(item){item.noticed=true;animalComplete('borrow')}n.action='鴨子：'+(item?'我的'+animalItemName(item)+'呢？':'咦，一隻鴨子');continue;
  }
  r.phase='approach';r.next=now+1;
  if(Math.abs(n.x-target.x)+Math.abs(n.y-target.y)<=1&&walk(target.x,target.y)){
   if(item){animalReturn(item,n);continue}animalRelease(r);continue;
  }
  const route=animalLandRoute(n,target);if(route&&route[1]){n.x=route[1].x;n.y=route[1].y;n.action='鴨子：'+(item?'追近取回物品':'好奇走近')}else{r.phase='wait';n.action='鴨子：在岸邊等候';r.until=Math.min(r.until,now+4)}
 }
 // An abandoned object remains physical. Its actual owner can notice/recover
 // it later; no timeout creates stock or silently deletes the object.
 for(const item of a.items)if(!a.reactors.some(r=>r.itemId===item.id)){
  const n=npcIndex.get(item.ownerId),target=item.status==='carried'?animalActor():item;
  if(n&&target&&Math.abs(n.x-target.x)+Math.abs(n.y-target.y)<=7)animalReact(n,'recover',item);
 }
}
function animalOpportunities(){
 const a=animalState();if(!a)return {wishes:[],water:null,shop:null,crop:null,loose:null,people:0};
 const key=[worldRevision,player.x,player.y,Math.floor(minutes()/10),a.held,a.items.length,Object.keys(a.completed).join(',')].join('|');if(animalRuntime.queryKey===key&&animalRuntime.query)return animalRuntime.query;
 const shopsByEntry=new Map();for(const id of Object.keys(shops)){const sh=shops[id];if(sh.stock?.bread>0&&Math.abs(sh.x-player.x)+Math.abs(sh.y-player.y)<=48&&shopOpen(id)&&ownerPresent(id)){const entry=buildingAccess(sh)?.entry;if(entry)shopsByEntry.set(entry.x+','+entry.y,{id,entry})}}
 const ground=new Map(a.items.filter(i=>i.status==='ground').map(i=>[i.x+','+i.y,i]));
 const queue=[{x:player.x,y:player.y,parent:-1}],seen=new Set([player.x+','+player.y]);let water=null,crop=null,shop=null,loose=null;
 const pathTo=index=>{const path=[];for(let i=index;i>=0;i=queue[i].parent)path.push({x:queue[i].x,y:queue[i].y});return path.reverse()};
 for(let i=0;i<queue.length&&i<1536;i++){const p=queue[i],k=p.x+','+p.y;
  if(!water&&at(p.x,p.y).type==='water'&&moves.some(([dx,dy])=>walk(p.x+dx,p.y+dy)))water={x:p.x,y:p.y};
  if(!crop){const found=animalCropAt(p);if(found)crop={...found,path:pathTo(i)}}
  if(!shop&&shopsByEntry.has(k))shop={...shopsByEntry.get(k),path:pathTo(i)};
  if(!loose&&ground.has(k)){const item=ground.get(k);loose={kind:'ground',item,name:animalItemName(item),x:p.x,y:p.y,path:pathTo(i)}}
  if(water&&crop&&(shop||!shopsByEntry.size)&&(loose||!ground.size))break;
  for(const [dx,dy]of moves){const x=p.x+dx,y=p.y+dy,id=x+','+y;if(!seen.has(id)&&animalWalk(x,y)){seen.add(id);queue.push({x,y,parent:i})}}
 }
 const people=npcs.filter(n=>animalCanNotice(n)&&Math.abs(n.x-player.x)+Math.abs(n.y-player.y)<=7).length;
 const available={hello:people>0,borrow:!!shop||!!crop||a.items.some(i=>i.noticed),returned:a.items.some(i=>i.noticed),swim:!!water,crowd:people>=2};
 const wishes=Object.entries(GenesisAnimal.wishes).filter(([id])=>a.completed[id]!=null||available[id]).map(([id,title])=>({id,title,done:a.completed[id]!=null}));
 animalRuntime.queryKey=key;return animalRuntime.query={wishes,water,shop,crop,loose,people};
}
function animalPickupDestination(){
 const offer=animalPickupOffer();if(offer&&offer.kind!=='drop')return {...offer,path:[{x:player.x,y:player.y}]};
 if(!animalRuntime.pickupGuide||animalHeld())return null;const o=animalOpportunities();
 return [o.loose,o.crop,o.shop?{kind:'shop',name:'麵包',x:o.shop.entry.x,y:o.shop.entry.y,path:o.shop.path}:null].filter(Boolean).sort((a,b)=>a.path.length-b.path.length)[0]||null;
}
function setupAnimalUI(){
 const label=document.createElement('label');label.className='descent-choice';label.textContent='降臨形態 ';
 const select=document.createElement('select');select.id='descentForm';select.setAttribute('aria-label','降臨形態');for(const [value,name]of [['human','人類'],['duck','鴨子 · 游泳與叼物']]){const o=document.createElement('option');o.value=value;o.textContent=name;select.append(o)}label.append(select);$('mode').before?.(label);
 select.onchange=()=>{if(mode!=='player')return;const value=select.value;if(animalFormChange(value)){if(mode==='player')cam={x:player.x+.5,y:player.y+.5,z:cam.z};canvas.focus({preventScroll:true})}else select.value=animalActive()?'duck':'human'};
 const panel=document.createElement('section');panel.id='animalPanel';panel.className='animal-panel';panel.hidden=true;
 panel.innerHTML='<div class="animal-heading"><strong>城鎮裡的一隻鴨</strong><span id="animalLocation"></span></div><p id="animalStatus" role="status"></p><p>WASD／方向鍵走路或游泳 · E 叼成熟作物／麵包／地上物 · 空白鍵叫喚 · Shift 短跑</p><div class="animal-actions"><button id="animalQuack" type="button">嘎！叫喚</button><button id="animalPick" type="button">E 叼起／放下</button><button id="animalSprint" type="button">短跑</button><button id="animalReturn" type="button">歸還物品</button><button id="animalFind" type="button">標記可叼物</button></div><ol id="animalWishes"></ol><p id="animalOpportunity"></p><p id="animalPickupStatus" role="status"></p><p id="animalMessage" role="status" aria-live="polite"></p><p class="muted">世界仍照常運作，人類背包與金幣保留。可叼成熟農作物與麵包，不能叼走整棵樹、石頭或建築。暫停時一起停止；按「繼續」才能行動。</p>';
 $('hint').before?.(panel);$('animalFind').onclick=()=>{animalRuntime.pickupGuide=true;animalRuntime.queryKey='';villageGuide.target=null;const target=animalPickupDestination();animalFeedback(target?'已標記'+target.name+'，沿虛線靠近後按 E。':'附近沒有成熟作物或可取的麵包，等作物成熟／店主備貨再試。');canvas.focus({preventScroll:true});renderAnimalUI()};for(const [id,action]of [['animalQuack','quack'],['animalPick','interact'],['animalSprint','sprint'],['animalReturn','returnItem']])$(id).onclick=()=>{act(action);canvas.focus({preventScroll:true});renderAnimalUI()};
}
function renderAnimalUI(){
 const a=animalState(),active=animalActive(),select=$('descentForm'),panel=$('animalPanel');if(!select||!panel)return;
 if(animalRuntime.world!==world||animalRuntime.player!==player)resetAnimalRuntime();if(animalRuntime.uiForm!==(active?'duck':'human')){select.value=active?'duck':'human';animalRuntime.uiForm=select.value}
 select.disabled=jumping||transitioning||simulationBusy||!!room;panel.hidden=!active;
 if(!active)return;
 const o=animalOpportunities(),item=animalHeld(),playing=mode==='player',locked=!playing||paused||jumping||transitioning||simulationBusy||$('saveManager').open||$('shop').open;
 $('animalLocation').textContent=at(player.x,player.y).type==='water'?'水面游泳':'陸地探索';$('animalStatus').textContent=(playing?'你現在是一隻鴨子':'鴨子留在世界中；按「降臨世界」接續')+'｜耐力 '+Math.round(a.stamina)+'｜'+(item?'嘴上：'+animalItemName(item)+'（'+(item.good==='bread'?(shops[item.shopId]?def(item.shopId).name:'原店已關閉'):'農田收成')+'）':'嘴上沒有物品')+(paused?'｜世界已暫停':'');
 for(const id of ['animalQuack','animalPick','animalSprint','animalReturn']){$(id).disabled=locked||id==='animalReturn'&&!item;$(id).title=!playing?'先按「降臨世界」接續控制鴨子。':paused?'世界已暫停，按「繼續」後操作。':''}const offer=animalPickupOffer();$('animalPick').textContent=offer?(offer.kind==='drop'?'E 放下':'E 叼起')+offer.name:'E 叼起／放下';$('animalPickupStatus').textContent=!playing?'先按「降臨世界」控制鴨子，再靠近物品按 E。':paused?'世界已暫停；先按「繼續」。':offer?(offer.kind==='drop'?'嘴上已有'+offer.name+'；按 E 放下，或回原店／田邊歸還。':'就在旁邊：'+offer.name+'，按 E 叼起。'):animalPickupReason();$('animalFind').disabled=!playing||jumping||transitioning||simulationBusy||!!item;
 const wishSignature=JSON.stringify(o.wishes);if($('animalWishes').dataset.signature!==wishSignature){$('animalWishes').replaceChildren();for(const w of o.wishes){const li=document.createElement('li');li.textContent=(w.done?'✓ ':'○ ')+w.title;li.className=w.done?'wish-done':'';$('animalWishes').append(li)}$('animalWishes').dataset.signature=wishSignature}
 $('animalOpportunity').textContent=(o.crop?'成熟'+o.crop.name+'在 '+o.crop.x+', '+o.crop.y+'。':'附近暫無成熟農作物。')+(o.shop?'有麵包的店門在 '+o.shop.entry.x+', '+o.shop.entry.y+'。':'麵包需到有現貨的店門前取，地上不會憑空生成麵包。')+(o.water?' 水岸在 '+o.water.x+', '+o.water.y+'。':' 暫未找到附近可達水岸。')+(o.people?' 附近有 '+o.people+' 位成年居民可回應叫喚。':' 靠近室外成年居民再叫喚。');
 const instruction=paused?'鴨子與居民一起暫停。按「繼續」後，WASD／方向鍵移動。':'WASD／方向鍵移動；E 叼起或放下，空白鍵叫喚，Shift 短跑。水中先上岸才能恢復人類。';
 if(playing){$('hint').textContent=instruction;$('playerModeStatus').textContent='鴨子降臨 · '+(cities[cityAt(player.x,player.y)]?.name||'世界');$('playerControlHint').textContent=playerFeedback.entity===player&&performance.now()<playerFeedback.until?playerFeedback.text:instruction;$('nearbyReport').textContent=$('animalOpportunity').textContent}
 for(const id of ['acceptCommission','deliverCommission','cancelCommission','talkResident','giftResident','donateResource','depositWarehouse','buyWarehouse','feedPasture','collectPasture','cullPasture'])$(id).disabled=true;
}
function drawAnimalBread(item,x,y,size=S*.65){
 if(item?.good!=='bread'&&GenesisAgriculture.crops[item?.cropId]){assets.frame(ctx,'crops',item.cropId,3,0,x-size/2,y-size,size,size);return}
 if(!assets.frame(ctx,'items','bread-loose',0,0,x,y,size,size))assets.frame(ctx,'items','bread',0,0,x,y,size,size);
}
function drawDuck(entity,x,y,size,moving,direction){
 const a=animalState();if(!a)return false;const water=inside(entity.x,entity.y)&&at(entity.x,entity.y).type==='water',held=!!a.held,heldItem=animalHeld(),pose=!moving&&art.now<animalRuntime.poseUntil?animalRuntime.pose:null;
 const cropItem=heldItem&&heldItem.good!=='bread'?heldItem:pose==='drop'?a.items.find(i=>i.id===animalRuntime.poseItemId&&i.good!=='bread'):null,breadHeld=held&&heldItem?.good==='bread';
 const bodyPose=water?null:pose,requested=water?breadHeld?'duck-carry-swim':'duck-swim':bodyPose==='call'?'duck-call':(bodyPose==='pickup'||bodyPose==='drop')&&!cropItem?'duck-pick-drop':breadHeld?'duck-carry-walk':'duck';
 const id=GENESIS_ASSETS.animals[requested]?.qualityAccepted?requested:'duck',d=GENESIS_ASSETS.animals[id],row=d.directions[direction]??0,phase=bodyPose?Math.floor((art.now-animalRuntime.poseAt)*(d.fps||6)/1000):Math.floor(art.now*(d.fps||6)/1000),sequence=bodyPose==='pickup'?[0,1,2]:bodyPose==='drop'?[2,1,3]:[0,1,2,3],frame=bodyPose?sequence[Math.min(sequence.length-1,Math.max(0,phase))]:moving||water?phase%4:0;
 if(!assets.frame(ctx,'animals',id,frame,row,x+size/2,y+size,size,size))return false;
 if((held||cropItem)&&!id.includes('carry')&&id!=='duck-pick-drop'){const point={left:[.23,.59],right:[.78,.59],up:[.5,.39],down:[.5,.77]}[direction],drop=cropItem&&pose==='drop'?clamp((art.now-animalRuntime.poseAt)/500,0,1):0;drawAnimalBread(heldItem||cropItem,x+size*(point[0]+(.5-point[0])*drop),y+size*(point[1]+(.95-point[1])*drop),size*.46)}
 // Preserve the whole original body in front of an item held on its far side.
 // Both layers are exact, accepted ChatGPT full-frame PNGs.
 if(direction==='up'&&(held||d.upBodyOcclusion))assets.frame(ctx,'animals',water?'duck-swim':'duck',frame,3,x+size/2,y+size,size,size);
 if(pose==='call'){ctx.save();ctx.font='bold 10px sans-serif';ctx.fillStyle='#fff4c9';ctx.fillText('嘎！',x+size*.7,y-3);ctx.restore()}
 ctx.save();ctx.strokeStyle='#ffe6a2';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x+size/2,y+size*.95,size*.42,size*.15,0,0,Math.PI*2);ctx.stroke();ctx.restore();return true;
}

function animalGroundVisible(item){return !(animalRuntime.pose==='drop'&&at(player.x,player.y).type!=='water'&&animalRuntime.poseItemId===item.id&&art.now<animalRuntime.poseUntil&&animalActive()&&!motion.sample(player,animalClock(),playerMoveDuration(),false).moving)}
function drawAnimalReaction(n,x,y){const r=animalState()?.reactors.find(r=>r.id===n.id),notice=animalRuntime.notices.get(n.id),visibleNotice=notice&&art.now<notice.until;if(!r&&!visibleNotice)return;const item=r?.itemId?animalState().items.find(i=>i.id===r.itemId):null,label=visibleNotice?notice.label:r.phase==='notice'?'咦，鴨子？':r.kind==='recover'?'我的'+animalItemName(item)+'！':'看看這隻鴨';queueVillageLabel('duck-reaction:'+n.id,label,x+S/2,y-S*.45,visibleNotice?125:82,'entry')}
function drawAnimalPickupCue(view){
 if(!animalActive()||mode!=='player'||transitioning||room)return;const target=animalPickupDestination();if(!target)return;
 if(animalRuntime.pickupGuide&&target.path.length>1){ctx.save();ctx.strokeStyle='#ffe49bcc';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();target.path.slice(0,256).forEach((p,i)=>{const x=(p.x+.5-view.x)*S*cam.z,y=(p.y+.5-view.y)*S*cam.z;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke();ctx.restore()}
 const near=Math.abs(player.x-target.x)+Math.abs(player.y-target.y)<=1;
 queueVillageLabel('duck-pickup-cue',near?'E · 叼起'+target.name:target.name+' · 沿虛線靠近',(target.x+.5)*S,target.y*S-3,118,'entry');
}

// Read-only resident and fund views, integrated with the original roster.
function setupCitizenObservationUI(){
 const host=document.createElement('div');host.id='citizenRosterControls';host.innerHTML='<details id="citizenDirectory"><summary>篩選居民</summary><label>城市 <select id="citizenDirectoryCity"></select></label><label>姓名、編號或職業 <input type="search" id="citizenDirectoryQuery" maxlength="80" placeholder="例如：農夫"></label></details><p id="citizenDirectorySummary" class="muted"></p><div id="citizenRosterSlot"></div><div class="citizen-observation-actions"><button type="button" id="citizenDirectoryPrev">上一頁</button><button type="button" id="citizenDirectoryNext">下一頁</button></div>';
 const panel=$('panel-people'),inspect=$('inspect');if(panel.insertBefore)panel.insertBefore(host,inspect);else panel.append(host);
 const label=$('residentSelect').closest?.('label');if(label)$('citizenRosterSlot').append(label);$('citizenRosterSlot').append($('locateResident'));
 const details=document.createElement('details');details.id='citizenObservation';details.innerHTML='<summary>行動與目的地</summary><p id="citizenObservationReport" class="report"></p><div class="citizen-observation-actions"><button type="button" id="citizenHomeLocate">查看住家</button><button type="button" id="citizenWorkLocate">查看工作地</button></div><p class="muted">定位只移動上帝視角。居民繼續原本行動，進屋後仍在建物內休息或工作。</p>';if(inspect.after)inspect.after(details);else panel.append(details);
 for(const[id,kind]of[['citizenHomeLocate','home'],['citizenWorkLocate','work']])$(id).onclick=()=>locateObservedCitizen(kind);
 for(const id of ['citizenDirectoryCity','citizenDirectoryQuery'])$(id).addEventListener?.(id.endsWith('Query')?'input':'change',()=>{citizenDirectoryView.page=0;citizenDirectoryView.key='';renderCitizenDirectory()});
 $('citizenDirectoryPrev').onclick=()=>{citizenDirectoryView.page=Math.max(0,citizenDirectoryView.page-1);renderCitizenDirectory()};$('citizenDirectoryNext').onclick=()=>{citizenDirectoryView.page++;renderCitizenDirectory()};
 $('treasuryDistribution').addEventListener?.('toggle',()=>{if($('treasuryDistribution').open&&!simulationBusy&&!jumping)renderTreasuryDistribution(cities[mode==='god'?selectedCity:playerCity().id])});
}
function citizenObservation(n){
 if(!n||npcIndex.get(n.id)!==n)return null;
 const shop=n.shop&&shops[n.shop]?.owner===n.id?shops[n.shop]:null,home=n.home&&inside(n.home.x,n.home.y)&&at(n.home.x,n.home.y).type==='house'?{x:n.home.x,y:n.home.y}:null;
 const intent=travelIntents.get(n),remote=n.remoteJourney,route=intent?.revision===terrainRevision&&intent.index<intent.route.length?intent:null;
 const remotePoints=remote&&cities[n.city||'capital']?.remote?.routes?.[remote.route]?.points;
 const destination=route?route.route[route.route.length-1]:remotePoints?.[remotePoints.length-1]||null;
 const remaining=route?route.route.length-route.index:remotePoints?Math.max(0,remotePoints.length-1-remote.index):null,guardians=(n.guardianIds||[]).map(id=>npcIndex.get(id)?.name).filter(Boolean),partner=npcIndex.get(n.partnerId),insideBuilding=indoorNPC(n);
 return {id:n.id,name:n.name,job:n.job,action:n.action||'觀察環境',routine:routineNames[n.routine]||'依當下需求安排',position:{x:n.x,y:n.y},home,work:shop?{x:shop.x,y:shop.y,name:shopDefs[shop.type].name}:null,destination:destination&&inside(destination.x,destination.y)?{x:destination.x,y:destination.y}:null,remaining,indoors:insideBuilding,hunger:Math.round(n.hunger),energy:Math.round(n.energy),health:Math.round(n.health),decision:n.decision?{reason:n.decision.reason,minute:n.decision.tick*10}:null,partner:partner?.name||null,guardians,careerActions:n.profession?.actions||0,skill:Math.round(n.skill||0),familyBond:Math.round(n.familyBond||0)};
}
function renderCitizenObservation(){
 const view=citizenObservation(selected),locked=mode!=='god'||jumping||simulationBusy||transitioning;
 $('citizenHomeLocate').disabled=locked||!view?.home;$('citizenWorkLocate').disabled=locked||!view?.work;
 if(!view){$('citizenObservationReport').textContent='從原有名冊或地圖選取一位居民。';return}
 const where=view.indoors?'正在建物內':'室外 '+view.position.x+','+view.position.y,destination=view.destination?'目的地 '+view.destination.x+','+view.destination.y+(view.remaining===null?'':'｜尚餘 '+view.remaining+' 格既有路線'):'沒有正在執行的步行路線';
 $('citizenObservationReport').textContent='位置：'+where+'\n'+destination+'\n作息：'+view.routine+'\n住家：'+(view.home?view.home.x+','+view.home.y:'尚無住所')+'\n工作地：'+(view.work?view.work.name+' '+view.work.x+','+view.work.y:'依職業前往實際工作地點');
}
function locateObservedCitizen(kind){
 if(mode!=='god'||jumping||simulationBusy||transitioning)return false;
 const view=citizenObservation(selected),target=view&&(kind==='home'?view.home:kind==='work'?view.work:view.position);if(!target||!inside(target.x,target.y))return false;
 cam.x=target.x+.5;cam.y=target.y+.5;cam.z=Math.max(.85,cam.z);draw();return true;
}
function renderTreasuryDistribution(city){
 if(!$('treasuryDistribution')?.open||!city||simulationBusy||jumping)return;
 const m=GenesisCivic.accountBreakdown({cities,npcs,shops,player},city.id),low=city.treasury<Math.max(40,(city.governance?.metrics?.population||0)*2);
 $('treasuryDistributionReport').textContent=city.name+'的資金\n公庫 '+m.cityTreasury+' G｜居民錢包 '+m.residentWallets+' G｜商鋪 '+m.shopCash+' G\n對外交易備金 '+m.tradeReserve+' G｜運輸託管 '+m.shipmentEscrow+' G｜委託託管 '+m.contractEscrow+' G\n玩家錢包 '+m.playerWallet+' G（隨玩家保留）\n全世界總金額 '+m.worldTotal+' G\n'+(low?'公庫儲備偏低：店鋪稅、維護費與公共糧食交易可逐步回流；城市會按需求保留必要支出。':'公庫目前有儲備，公共工程仍須符合人口、資源及通路條件。')+'\n居民與商鋪資金各自使用；糧食、木材與倉庫物資依實際交易換成公庫收入。';
}

const citizenDirectoryView={world:null,page:0,key:'',cities:''};
function renderCitizenDirectory(){
 if(simulationBusy||jumping)return;
 if(citizenDirectoryView.world!==cities){citizenDirectoryView.world=cities;citizenDirectoryView.page=0;citizenDirectoryView.key='';citizenDirectoryView.cities='';$('citizenDirectoryQuery').value=''}
 const select=$('citizenDirectoryCity'),citySignature=Object.values(cities).map(c=>c.id+':'+c.name).join('|');
 if(citySignature!==citizenDirectoryView.cities){const previous=select.value;select.replaceChildren();for(const c of [{id:'all',name:'全部城市'},...Object.values(cities)]){const option=document.createElement('option');option.value=c.id;option.textContent=c.name;select.append(option)}select.value=previous==='all'||cities[previous]?previous:mode==='god'?selectedCity:playerCity().id;citizenDirectoryView.cities=citySignature}
 const city=select.value,query=$('citizenDirectoryQuery').value.trim().slice(0,80).toLowerCase(),rows=npcs.filter(n=>(city==='all'||(n.city||'capital')===city)&&(!query||[n.name,n.id,n.job].some(v=>String(v).toLowerCase().includes(query)))),pages=Math.max(1,Math.ceil(rows.length/20));citizenDirectoryView.page=Math.max(0,Math.min(pages-1,citizenDirectoryView.page));
 const locked=mode!=='god'||simulationBusy||jumping||transitioning,visible=rows.slice(citizenDirectoryView.page*20,(citizenDirectoryView.page+1)*20),entries=visible.map(n=>({n,indoor:indoorNPC(n)})),key=[city,query,citizenDirectoryView.page,rows.length,...entries.map(({n,indoor})=>n.id+':'+n.name+':'+n.job+':'+indoor)].join('|');
 $('citizenDirectorySummary').textContent='共 '+rows.length+' 人｜第 '+(citizenDirectoryView.page+1)+' / '+pages+' 頁｜每頁20人';$('citizenDirectoryPrev').disabled=citizenDirectoryView.page===0;$('citizenDirectoryNext').disabled=citizenDirectoryView.page+1>=pages;$('locateResident').disabled=locked||!rows.length;
 if(key===citizenDirectoryView.key)return;citizenDirectoryView.key=key;const roster=$('residentSelect'),previous=roster.value;roster.replaceChildren();for(const{n,indoor}of entries){const option=document.createElement('option');option.value=String(n.id);option.textContent=n.name+' · '+n.job+' · '+(indoor?'建物內':'室外');roster.append(option)}if(visible.some(n=>String(n.id)===previous))roster.value=previous;
}
