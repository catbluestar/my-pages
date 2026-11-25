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
