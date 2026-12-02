# GENESIS 程式責任與入口

沿用既有index.html與同步載入順序。js/game.js只保留共享狀態、資產／時計實例、init、startGame與失效／日誌連接，遊戲行為不再集中於主檔。相容層仍共用原狀態名稱，避免重寫整個遊戲或破壞舊存檔；純資料模型透過Genesis* API明確接收資料並可獨立測試。

| 模組 | 責任 |
|---|---|
| worldgen.js | 種子地形、舊生成器、氣候／供水、擴圖 |
| chunks.js／world-index.js | 區塊與共享地塊索引、按類型／城市查找 |
| motion.js | 視覺插值、可達性與距離場、實際逐分鐘行走 |
| village.js | 居民建立／生命週期、家庭／監護、需求決策、職涯、聚落／農牧適配 |
| city.js | 分區與施工、住宅、公共建物；農牧／商業／治理純資料規則 |
| economy.js | 需求消耗、生產與薪資、實體貨運、倉儲、商業收支與資源平衡 |
| regions.js／civilization.js | 城市歸屬、跨城貿易、科技文化、治理與存檔一致性 |
| simulation.js／clock.js | 近遠景規劃、經濟tick、分鐘時計與同規則時間跳越 |
| input.js | 工具／玩家操作、事件綁定；setupGameControls在狀態初始化後執行 |
| player-life.js | 管理介面、居民交談、職涯／委託及可操作的生活介面 |
| storage.js／contracts.js | 存檔快照／欄位、IndexedDB與備援、委託託管／結算 |
| render.js／art.js／assets.js | 畫面、瞬時動畫、素材讀取與完整物件合成；不觸發產量 |
| scenes.js | 商鋪室內、過場、櫃台與交易介面 |

87個函式／設定宣告從主檔以AST範圍原文搬移，沒有以文字猜括號切割；函式本體SHA證據留在本次工程工作區GENESIS_RUNTIME_SPLIT_PROOF.json。主檔由76,455bytes減至6,309bytes（新增版本常數後略增）。NodeVM與瀏覽器沿原載入順序執行；不得在模組頂層提早讀取尚未初始化的世界／玩家狀態。存檔只保留可序列化資料，距離場、DOM與視覺時計不入檔。

## v0.13 串流與排程

js/chunks.js的GenesisStream用Proxy保留座標索引相容層；length是虛擬範圍，entries／迭代器只列已載入及永久變更。禁止依length遍歷或配置W×H陣列；snapshot輸出plain world:[]和streamWorld，載入先驗證並還原，IndexedDB不存Proxy。區塊卸載後只保留實際改造資料，以及城鎮服務範圍內資源／建物的座標索引，不保留所有未探索地形物件。

world-index.js訂閱地塊與區塊載入事件，按城市／類型增量更新；regions.js的歸屬快取按區塊保存候選城市。city.js的constructionLayout合併城心、建物與已建道路的鄰近搜尋範圍，motion.js在同範圍洪泛，支持相隔遠方的已居住街區，不掃未探索空白。

simulationSteps是唯一經濟tick產生器；step同步消耗供Node及舊API，advanceMinuteAsync按8ms預算在城市之間讓出事件迴圈，withCity內保持同步。每個城市完成後先恢復完整居民陣列再yield，存檔等simulationBusy結束。遠城remote.routes保存共用實體座標路線，居民remoteJourney保存路線key／進度／分鐘；運輸員與商隊沿既有分鐘路線，回到近景即還原個別行走。

storage.js的離線控制器使用同一advanceMinuteAsync，保留剩餘分鐘。GenesisStorage.compareAndSave在同一IndexedDB readwrite交易中讀取版本並決定寫入；失敗方還原勝方資料。WebAudio節點與偏好在art.js的GenesisAudio管理，聲音／動畫／快取不寫世界狀態、不使用世界亂數。

城市細節也由可見居民決定：在視窗內或沿既有路線即將進入視窗者，即使城心在遠方，也先還原逐分鐘行走；切換完整模擬同樣立即還原。回歸涵蓋遠方城心／可見邊緣／投影路線進入視野及品質切換，避免可見人物套用10分鐘批次。

串流全覽限制最小縮放0.15並保留當前中心，世界全域由小地圖定位；密集舊小圖仍可整圖縮放。這個UI回呼不參與模擬／金流，最終驗證採原核心耐久＋新回呼巨大世界專項的來源差異核對。

## v0.13.1 顯示工作

近／遠景共享54MiB地面像素LRU（32×32格、來源24px或12px）；場景清單保留live tile references，人物與建築仍依腳底排序。GenesisStream.visualRevision只作瞬時視覺失效，不進encode；displayEntries是小地圖專用唯讀走訪，不實體化存檔patch或改變經濟索引。小地圖以typed colors／priority逐批掃描及繪製，每批最多2048項並以2ms為目標，舊地圖保留至新底圖完成；頻繁revision變化合併處理，不影響鏡頭與城市標記。主迴圈補完待處理批次，隱藏面板只在開啟時算報表。focusRevision在完整城市回呼外遞增，避免重複掃居民但保留可見邊緣與入鏡還原。

串流地圖的invalidate仍更新語意索引及尋路版本，但不全清畫面；地面依各區visualRevision局部重建，世界／尺寸／季節／素材狀態改變才整批失效。非串流舊圖沿用原整批規則。場景編譯只為動態／前景項目配置記錄，純地面不配置用不到的物件。

## v0.13.2 顯示及牧場界線

mapSurface在ResizeObserver／resize／螢幕密度變更才量測，draw以邏輯960×576設定transform，最大2400×1440 backing；不改getView與滑鼠的CSS座標映射。近景32px、普通24px與總覽12px共用原54MiB地面預算。playerShopCache只快取位置／世界版本的鄰近候選，營業狀態即時選擇；clearRoom清除舊世界強引用。進入判定容許最多2格的可通行接近，不能隔牆。

牧場footprint支援2／4，新的自動選址與入口路徑先排除整個4×4未來佔地；倉庫仍2×2。擴建先完整檢查位置、居民／道路／農地、資源與路線，再一次扣料；原ranch物件不替換。animalPose以個體ID與牧場ID作獨立視覺序列、停留與緩進緩出，不使用Math.random、不寫牲畜資料；drawPasture按footprint組合原ChatGPT fence圖格，後欄／動物／前欄排序。

## v0.14 開局與地形版本5

worldgen.js保留tile(seed,x,y,version=4)的原預設與版本1–4分支，新增variedTile／profile／start／newSeed。地形5的連續噪聲、河網座標旋轉／平移與湖泊依絕對座標及seed決定，不依擴圖順序；每seed上下文快取最多32筆。start以有界64×32資料規劃城心、加權路徑、可升級住宅及可達農地，缺少農地的狹窄地形追加小型田地連接，不重抽seed或把自然地圖整片清空。

game.js的init負責選seed並接入opening，不把DOM／世界亂數放進純地形規劃。cities.capital.origin為可序列化開局摘要，civilization.js驗證版本、profile與非負整數計數；舊存檔無origin仍有效。input.js載入及init同時清除territoryOwner／villageProfiles，防止新城心沿用前世界的歸屬／偏好。

regions.js先保留原建城候選流程，地形5無候選時findNaturalCitySite找空地、預留未來住宅／農地及計算可通行連接；routeBetween可接收blocked集合，確保未建房屋不會堵死新城入口。foundCity完整核對126＋roadCost木材等條件後一次建路、扣款及搬入既有居民。沒有新增任意地形穿越或自動跨森林橋路算法。新世界的物資／貨幣與原規則相同，初始總貨幣2010G。

## v0.15 顯示狀態界線

render.js的drawWorldImage把相鄰世界格的邊界映射到同一實際畫布像素，避免地塊間的半透明縫；只對水面與地面區塊使用，不取代完整家具／建物合成。worldPixelGrid每次世界draw依目前鏡頭與mapSurface更新，室內仍走原完整物件渲染。草地按絕對2格座標選源圖，再取32px象限，保持區塊接縫、串流及擴圖順序無關。

canopyFades以WeakMap保存瞬時alpha／上一畫面時間；遮擋判定用人物插值位置及樹冠顯示範圍，淡化不回寫角色或地形。drawContactShadow只作用可見物件與逐幀人物；overview省略額外陰影，不新增全世界掃描。visualPreferences在setupVisualUI讀取／保存本機，地表風格納入既有地面快取簽名，54MiB像素LRU不擴大。sceneDetailStats僅是可驗證的渲染統計，不入存檔或經濟迴圈。

## v0.16 城市沙盒與世界事件（2026-12-02）

不增加入口腳本。GenesisWorldEvents與validState沿civilization.js載入，simulation.js在每個城市經濟步前更新並統一在步末結束事件；city.js負責需求與共享自然街道，village.js／regions.js接入已有建設／建城。input.js管理世界之外的筆刷歷史，render.js僅畫預覽，player-life.js動態加入現有城市／治理分頁；事件讀取與快照沿input.js／storage.js。UI只在可見分頁讀每城匯總，不掃全NPC；傳播空間桶每城一次，未發生事件走快速路徑。既有索引、串流plain patches、同步withCity及分鐘邊界規則保持。

## v0.16.1 偶發事件與自然千人成長（2026-12-02）

GenesisWorldEvents升級version2，populationChecks記錄單調門檻／判定結果，居民epidemic保存有限傷害；initializeWorldEvents負責驗證後的version1遷移。人口純規則GenesisVillage.growthWave與面板共用，economy每48個10分鐘tick評估。regions的expandHousingFrontier只讓已有建物／道路接近實際邊界的城市按正常材料延伸；city的planStreetWorks先規劃農田合法遷址與全額成本，完成檢查才搬田、鋪路及建物，沒有新增世界掃描或人口硬上限。

新增epidemic-balance純規則／工程／Chrome、housing-frontier及farm-street整合、natural-population長期驗收。自然測試逐日記錄與週期存檔，可明示從正常測試存檔延續完整季節；每批保存來源SHA及人口守恆。人工scale-town會明確停用自然事件並初始化里程碑，允許正常新增居民，但嚴格核對ID唯一、人口增減帳及貨幣守恆；不能用固定10000斷言掩蓋新8小時移民。
