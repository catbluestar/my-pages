# GENESIS — ChatGPT 正式美術交付與工程驗收

更新：2026-11-22。正式美術製作只由 ChatGPT 負責；Codex 負責接收、載入、動畫、顯示與測試，不代畫正式素材。

## 本批委託

已透過 ChatGPT「程式專案發想」對話（`6afd50d7-92d4-83ee-93f0-a3a6c616390f`）完成委託及修整，從 `art/genesis-v09-20261122` 取得 **26 張真實 PNG**。全部已核對原始 bytes、Git blob、SHA-256、PNG CRC／尺寸，完成目視、Chrome 解碼與遊戲內驗收並啟用。精確路徑、來源提交及雜湊見 [assets/provenance.v09.json](assets/provenance.v09.json)。

| 素材 | 檔案數 | 尺寸與影格 | 採用來源提交 | 驗收 |
| --- | --- | --- | --- | --- |
| farmer、woodcutter、miner、merchant、child、elder | 6 | 各 128×192，32×48×16，列下／左／右／上，四欄，0 兼待機，8 FPS，腳底 (16,48) | `dc6622ea` | 透明、四方向／四幀、腳底對齊、室內外實測通過 |
| grass、soil、road | 3 | 各 128×32，四個 32×32 變體 | `dc6622ea` | 不透明、變體與平鋪通過 |
| bakery、smith、market、tailor、inn、library、school、clinic | 8 | 各 128×128 透明 PNG，1 幀，腳底 (64,128) | `dc6622ea` | 外觀、店內外、遮擋與交易回歸通過 |
| adult-coat | 1 | 128×192，32×48×16，8 FPS | `4f55bca9` | 四方向、透明、腳底及冷暖換裝通過 |
| rock-original、crops-original | 2 | 64×32 兩種礦石；128×32 四階段作物 | `0e478028` | 解碼、階段差異與遊戲內顯示通過 |
| hall-original | 1 | 128×128 透明，腳底 (64,128)，2×2 邏輯佔地 | `ba252efd` | ChatGPT 美術審定及工程顯示通過 |
| tree-original、pine-original、tree-snow-original、pine-snow-original | 4 | 各 64×96 透明，腳底 (32,96) | `99f049b3` | 目視、季節切換、腳底排序通過 |
| water-original | 1 | 128×32，四個 32×32 循環幀，每幀 400ms | `99f049b3` | 四幀差異、邊界無縫、動態顯示通過 |

初稿 `0e478028` 的四樹、水面與議事廳因目視品質退回，未作為正式成果發布。議事廳由 ChatGPT ImageGen 創作，技術協作處理裁切／透明／調色盤與上傳，原 ChatGPT 美術軌明確審定採用；最後四樹與水面由 ChatGPT 圖像生成、美術整理及審定。Codex 未代畫，也未對接收的 PNG 重編碼。

既有 `adult.png` 共用於一般成人 NPC，既有三級住宅繼續使用。兒童／長者使用自己的新圖集，冷天成人換冬裝，暖天恢復職業服裝。治理面板素材定義為 **78 ready、0 loading、0 waiting、0 error**（含既有與共用定義，並非 78 張新圖）。

## 使用者指定的交付方式

1. ChatGPT 把真正的 PNG 上傳到 `catbluestar/my-pages` 素材分支 `art/genesis-v09-20261122`；不修改 main、程式及部署設定。先完成單一 farmer.png 的真實提交，再逐張上傳其餘素材。
2. ChatGPT 回報分支、commit、路徑及實際版本 SHA-256。若由美術軌做了調色盤或邊緣修整，須提供修整版雜湊，不沿用原始檔的數字。
3. Codex 從已存在的提交取得 PNG，核對原始 bytes、PNG CRC／尺寸、透明與影格，實際目視及瀏覽器驗收，再把通過項目與對應 manifest 納入工程提交。
4. 沒有真實檔案或 commit 就保持待接收。ChatGPT 附件的 sandbox 路徑不是本機路徑，不能假定檔案已在 Codex 工作區，也不能以文字冒充 PNG 或捏造 blob SHA。

工程已備妥的正式素材目標位置：`assets/characters/<角色>.png`、`assets/terrain/{grass,soil,road}.png`、`assets/buildings/<商鋪>.png`。本次 26 張均已通過並啟用。往後新增且未通過目視驗收的項目仍應保持 `enabled: false`；治理面板可查看實際載入狀態。

## 工程驗收清單

- 原始 PNG 可解碼、尺寸正確，人物／建築實際有透明背景，沒有白底與明顯殘邊。
- 人物 16 格各自對齊，四方向正確且有實際步態變化，腳底固定，縮放不模糊；兒童／長者輪廓不同，與既有素材比例和色調一致。
- 建築腳底、遮擋排序、招牌及 1×1 邏輯碰撞一致；正式外觀可向上超出格子，不因圖片大小改寫碰撞。
- 地形四格可平鋪；保留雪／乾旱既有變化與水岸／橋梁辨識，未收到對應季節圖時使用原備援。
- 室內店主、室外居民、玩家、暫停／加速／過場、存讀檔，以及窄畫面均實際驗證。本批以上流程均已完成；往後未驗收項目不勾完成。

## ZIP 備援接收工具

若使用者另提供 ChatGPT 原始素材 ZIP，可執行：

```sh
python3 tools/import-chatgpt-art.py /實際路徑/素材包.zip
```

工具只把通過尺寸、透明通道與 CRC 的圖檔放到工作區父目錄 `art-inbox/validated/`，列出 SHA-256；不重繪、不覆寫不同暫存檔、不修改正式素材或 manifest。它會先檢查整包再寫入，拒絕異常 ZIP 路徑、未知／重複 PNG 與截斷檔。這是檔案初檢，仍須完成實際解碼、目視和動畫驗收。備援工具測試只用合成透明圖，從未把測試圖當作正式素材。
