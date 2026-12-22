# GENESIS — 獨立美術軌

本文件專供 ChatGPT 美術製作及 Codex 技術整合，依使用者最新決定，正式美術由 ChatGPT 製作，Codex 不負責原創繪圖。美術與程式並行，不拖到最後。現有 v0.5 只有程式化像素材質，未建立正式獨立 PNG 庫、完整四向行走動畫亦未完成。

## 美術方向
原創中世紀田園像素風，2D 俯視斜角，溫暖自然色彩；精細草地、泥土、河岸、屋瓦、木板、磚牆、門窗、陰影與光照，避免方塊感。風格參考 WorldBox 的尺度、Stardew Valley 的細節、Tiny Glade 的氛圍，不使用原作圖檔。每次大版本新增對應正式素材，舊素材可重複利用。

## 暫定原圖規格（整合前由兩軌核對）
- 基礎地形 32×32 px，至少多個可平鋪變體；水岸、道路轉角及內外角，晴、雪、乾旱材質。
- 人物 32×48 px，每方向 4–6 幀，四向一致比例、輪廓、服裝，基準錨點為腳底中央；待機另列動畫。使用透明背景。兒童、成人、長者與職業變體。
- 自然物件樹木等 64×96 px；普通住宅約 96×96 px，大型設施 128×128 px 以上。腳底/地基錨點、碰撞 footprint 與畫面投影分離，可高於格子。
- 物品/介面圖示 32×32 px；室內地板與家具依場景格線，維持相同透視。像素對齊、整數尺寸、透明 PNG、不使用抗鋸齒或模糊縮放；保留原始解析度。
- 目前邏輯地塊 24 px，不需為素材改變整個世界的模擬座標；渲染端可調整比例。上述是目標規格，實際檔案需驗證後更新 manifest。

## 分批製作與交付
1. 地形、水岸、道路、石頭、草叢與雪/乾旱地表。
2. 人物四向 walk/idle sheet、年齡及職業變體，後續採收、工作、睡眠。
3. 自然物件、作物生長、住宅三級、麵包店、鐵匠鋪、市集、裁縫店、旅館、圖書館、學校、診所；招牌及屋頂辨識度不同。
4. 各商鋪室內家具與商品、櫃台、書架、課桌、病床等。
5. 物品、UI、雨雪、煙囪、燈火及日夜光影。

## 資料夾與技術交接約定
建議 assets/terrain/、assets/buildings/、assets/characters/、assets/interiors/、assets/items/、assets/effects/、assets/ui/、assets/audio/。這些是預定目錄，不表示已存在。素材檔名小寫、語意明確、版本可追蹤。每次交付包含實際 PNG、解析度、透明/不透明、sprite sheet 行列與幀順序、錨點、碰撞 footprint、適用場景、素材來源/授權。以 manifest（例如 assets/manifest.json）供 Codex 對接；欄位及格式由工程端確定且文檔化。四向幀順序應明確，不假設生成器一定對齊；檢查透明、格線和邊緣後再整合。

ChatGPT 產出素材後由使用者或可用工具交給 Codex 工作區；未實際傳入的圖檔不能假定已存在，亦不得建立假下載連結。Codex 負責貼圖載入/快取、圖集、裁切、錨點、render sorting、動畫播放、瀏覽器檢驗、效能和 fallback；發現缺件時回報規格，沿用 v0.5 圖形。所有正式素材原創或具可核實授權，參考圖不能直接入庫。任何美術交付必須實際驗證才能標為完成。

## v0.6 第一批實際工程介面與素材需求（2026-11-19）

正式 PNG 均由 ChatGPT 美術軌製作；下表是需求，並非已製作。像素圖請交原生尺寸、無抗鋸齒 PNG，人物、建築、物件、家具、道具及特效使用透明背景；地面可不透明。動畫每格無邊距、無間隔。下述尺寸是交接目標，必要時先協商再調整程式資料。

| 優先 | 素材 | 單格／單張 | 幀數與格式 |
|---|---|---|---|
| 1 | 成人基礎人物（含降臨者） | 32×48 | 透明 PNG sheet 128×192；上下左右四方向各 4 幀，列順序下、左、右、上；每列由左至右 0–3，0 兼待機，腳底中心 (16,48)。 |
| 1 | 小孩、長者、農夫、伐木工、採集者、礦工及八類店主 | 每格 32×48 | 每種同上 4×4 sheet；先交成人基礎人物，其餘變體可逐批交付。各服裝輪廓一致，PNG 透明。 |
| 2 | 草地、砂地、道路、耕地、岩地、水面 | 32×32 | 每類至少 4 個平鋪變體；水面另提供 4 幀循環，PNG sheet 明示排列。道路及水岸提供直線、內外角、端點與交叉圖塊。 |
| 2 | 作物、樹木、石礦 | 作物 32×32；樹木 64×96；石礦 32×32 | 作物至少 4 成長階段；樹木至少 2 款，石礦至少 2 款；透明 PNG，腳底中心錨點。 |
| 3 | 住宅三級 | 96×96 | 各級 1 張透明 PNG，底部中心為地基錨點；標註視覺邊界及佔用 footprint。 |
| 3 | 麵包店、鐵匠鋪、市集、裁縫店、旅館、圖書館、學校、診所 | 各 128×128 | 各 1 張透明 PNG；各類招牌和外形可辨識，底部中心錨點，另附 footprint。 |
| 4 | 室內地板／牆、櫃台、烤爐、鐵砧、床、書架、課桌、病床、貨架與店舖商品 | 地板／牆 32×32；家具依用途 32×32、64×64 或 96×64 | 每件 1 張透明 PNG（地板可不透明），附尺寸、錨點與碰撞範圍；維持同一視角。 |
| 5 | 糧食、木材、礦石、纖維、麵包、鋤頭、斧、外套、金幣及 UI 圖示 | 32×32 | 每項 1 張透明 PNG。雨、雪、煙與燈火另提供每格 32×32、4 幀透明 PNG sheet。 |

### 工程對接契約
目前 `assets/manifest.js` 的 `characters.adult` 是已接入的圖集契約，預設 `enabled: false`，檔案交付後放入 `assets/characters/adult.png` 並啟用。欄位 `frameWidth`、`frameHeight`、`columns`、`rows`、`anchorX`、`anchorY` 均為來源像素；`directions` 對應列、`walkFrames` 對應欄、`idleFrame` 為待機欄、`fps` 為動畫速度。總圖尺寸必須等於格尺寸乘列欄數；尺寸錯誤、未啟用或載入失敗時保留原本程式繪製。資源只載入一次並快取；錯誤保存在 `assets.errors`。路徑相對網站入口，適合靜態子路徑部署。

載入器可接受其他分組及圖集資料，但本批僅將成人角色接到室內外渲染；職業選圖、地形、建築、家具、圖示和特效尚未接入渲染。上述完整素材規格是後續整合清單，不代表這些資產或顯示功能已完成。遊戲邏輯座標和碰撞仍以現有格子為準，影像尺寸與碰撞 footprint 不應混同。

## v0.7 新增交付需求（正式美術仍由 ChatGPT 製作）
- 城市中心／行政廣場：128×128 透明 PNG，底部中央錨點，1 張；現有城市以地圖文字和小地圖標記呈現。
- 跨城商隊：每格 48×48，四向各 4 幀，透明 PNG 圖集 192×192；腳底中央 (24,48)，列順序下、左、右、上。目前使用技術性暫代標記，正式圖集尚未接入。
- 灌溉、建築、驛站、學院研究圖示：各 32×32 透明 PNG，1 張／項；文化節慶圖示 32×32 透明 PNG。先交檔案與來源規格，再由工程整合，未交付不視為完成。

## v0.7 介面更新的暫代 PNG

`assets/placeholder/` 內的 47 張透明 PNG 由 v0.7 現有 Canvas 繪圖函式匯出，沿用專案既有圖形。這批圖可獨立開啟與替換。

| 檔名 | 數量 | 來源尺寸／用途 |
| --- | ---: | --- |
| `building-*.png` | 11 | 24×24。住宅三等級、八類設施外觀及招牌。 |
| `terrain-{tree,pine}[-snow].png` | 4 | 24×24。闊葉樹和針葉樹的常態及積雪版本。 |
| `interior-<設施>-<位置>.png` | 32 | 八類室內。左右各 192×96，額外陳設 144×96，櫃台 288×48。 |

每張 PNG 為單格，來源錨點在左上角 (0,0)。`assets/manifest.js` 登記路徑及尺寸，室內外渲染沿用原有格線和碰撞。PNG 載入前或載入失敗時仍使用原有繪圖函式。
正式素材依上方規格交付。待製作項目包括完整地形及水岸動畫、作物與礦石、角色四向動畫及服裝變體、三級住宅與八類設施正式外觀、城鎮中心與商隊、八類室內牆地板及獨立家具、道具與科技圖示、天氣與光照特效。

### 原創頁首徽記

`assets/ui/town-emblem.png` 為內建圖像生成工具製作的透明 PNG，96×96，由 CSS 載入並以 48×48 顯示。構圖包含金瓦木屋、兩棵柏樹與赭色河道，置於深綠像素盾形內。

<details>
<summary>頁首徽記生成提示詞</summary>

> Create one original game UI raster asset for GENESIS, a medieval pastoral pixel-art civilization sandbox: a square town emblem with a single small gold-roof timber cottage, two simple moss-green cypress silhouettes, and one short ochre river bend on a deep forest-green shield. Crisp low-resolution pixel clusters with a restrained 8-color moss, wheat-gold and walnut palette, a very readable strong silhouette at 36 px, compact centered composition, no text, no lettering, no effects, no shadows outside the badge. Fill at least 85% of a square canvas with the emblem. Transparent background outside the badge. This is a standalone in-game header emblem, no UI mockup or additional objects.

</details>

## v0.7 第一批原創遊戲素材

內建圖像生成工具產出兩張透明 PNG，由工程裁切及對齊現有圖集和地圖規格。

| 檔案 | 規格 | 使用範圍 |
| --- | --- | --- |
| `assets/characters/adult.png` | 128×192，16 格，每格 32×48，腳底 (16,48) | 降臨者室內外的下、左、右、上四向待機及步行。居民與穿外套的降臨者沿用原繪圖。 |
| `assets/buildings/house-1.png` | 96×96，單張，地基錨點 (48,96) | 一級住宅，邏輯佔地 1×1 格。 |

<details>
<summary>角色與一級住宅生成提示詞</summary>

> GENESIS medieval pastoral game pixel-art sprite sheet, transparent PNG. Exact 4 columns and 4 rows evenly spaced with no guides, no labels. All cells in each row depict the SAME adult villager in moss-green tunic, chestnut hair, ochre belt, brown boots. Rows in order facing down/front, left/profile, right/profile, up/back. Columns in each row idle, left step, passing pose, right step. Simple warm limited palette, true pixel art, 2D near-top-down three-quarter game view. Each cell intended to be 32x48 pixels, final canvas 128x192 ratio 2:3, character centered horizontally with feet at the cell bottom, enough transparent margin on all sides to separate sprites. All sixteen sprites separated. No background, text, grid lines, shadows or ground.

> Original standalone GENESIS sprite for a first-tier medieval pastoral villager residence. Transparent square PNG. One small simple thatch-roof timber cottage with an oak door and one window, top-down three-quarter front view with roof visible, pixel art with crisp stepped edges, warm ochre and walnut with soft parchment walls, readable at 24x24 screen pixels; designed for 96x96 source pixels. Visually centered with the bottom middle of the cottage foundation at the bottom center of the canvas. Only the cottage, no terrain, foliage, background, lettering, characters, exterior props or glow.

</details>

## 城鎮街景與大型建築
- 住宅依等級佔 1×1、2×2、3×3 格，繪圖以整個正方形最下方為基準。正式素材可沿用每級 96×96 PNG，按佔地調整顯示比例。
- 城邦議事廳預設 2×2 格，待製作 128×128 透明 PNG，底部中央錨點，旗幟與石階需在地圖縮尺辨識。
- 圍欄與城市圍牆需直線、轉角、端點及交叉圖塊。橋梁需橫直兩方向與橋頭；路燈需日間透明圖及夜間透光層。地塊單格素材採 32×32。暫用 Canvas 繪圖。

### 二、三級正式住宅素材

`assets/buildings/house-2.png` 為紅瓦木構住宅，`assets/buildings/house-3.png` 為藍灰瓦石木大宅。兩張都用內建圖像生成工具製作，裁切成 96×96 透明 PNG，底部中央錨點 (48,96)。各自在地圖上使用原有 2×2、3×3 住宅佔地，以 PNG 優先繪製，載入失敗時回退至暫代素材。

<details>
<summary>二、三級住宅生成提示詞</summary>

> Create one GENESIS game asset, a Tier 2 medieval pastoral home. Distinct red terracotta tile roof, half-timber cream and brown walls, a small brick chimney and two windows, becoming wider and more substantial than a thatch cottage. Single isolated building on transparent background. Match the warm outlined pixel-art look and three-quarter front top-down orientation of a rural game asset. Square 96×96 intended source, readable at 48×48 display, centered horizontally with bottom-centered foundation. No ground, foliage, drop shadow outside outline, text or symbols.

> Create one GENESIS game asset, a Tier 3 medieval pastoral residence. Broad slate-blue tiled roofs over a substantial two-wing stone-and-timber home, warm cream masonry, oak entry, secondary upper gable, chimney, several warm windows. Three-quarter front top-down perspective, readable pixel art with sharp edges and warm earth tones, visually distinct from a simple cottage, not a castle. Isolated single building, transparency outside silhouette. Intended square 96×96 source, bottom-center foundation anchor; no terrain, trees, ground shadow, text or symbols.

</details>

## v0.8 生活系統素材交接（2026-11-21）
本版沿用目前 manifest 已啟用的成人四向人物、住宅、商鋪及室內 PNG；前文各批次的「尚未交付」描述為當時紀錄，實際可用項目以 manifest 為準。本次工程沒有新增或重繪正式美術。生活功能可先用文字操作，下列為交給 ChatGPT 的後續需求，並未假定已製作或接入：

| 素材 | 原生解析度 | 動畫／格式 | 錨點與用途 |
| --- | --- | --- | --- |
| 委託、交付、採礦、交談、聲望圖示 | 各 32×32 | 各 1 張透明 PNG | 左上角，生活分頁／操作按鈕 |
| 城市公告板 | 32×48 | 1 張透明 PNG | 底部中央 (16,48)，未來地圖實體公告處；目前以中心／議事廳／市集辦理 |
| 採礦動作 | 每格 32×48 | 四向各 4 幀，128×192 透明 PNG sheet | 下、左、右、上四列，腳底中央 (16,48)，須符合既有角色比例 |
| 交談提示氣泡 | 每格 32×32 | 4 幀，128×32 透明 PNG sheet | 底部中央，未來人物提示 |

交付仍需來源、幀順序、尺寸與透明背景驗證，再登記 manifest 及工程動畫狀態；本版尚未把這些新動作接入播放器。

## v0.9 統一村莊素材實際製作委託（2026-11-22）
使用者再次確認正式美術全由 ChatGPT 製作，Codex 僅負責工程。已向 ChatGPT 原對話交付六角色、三類地形及八商鋪的具體製作需求，並依使用者最新指示要求透過 GitHub 獨立素材分支交付，接收狀態與驗收規格見 ART_DELIVERY.md。
- 六角色：農夫、伐木工、礦工、商人、兒童、長者；各 128×192 透明 PNG，32×48×16 格，下／左／右／上四列，待機／行走四欄，腳底 (16,48)，8 FPS。
- 草地、泥土、道路：各 128×32 PNG，四個 32×32 原生平鋪圖塊；人物、地形及現有住宅需一致色調及像素邊緣。
- 八商鋪：各 128×128 透明 PNG，地基錨點 (64,128)，保留原 1×1 邏輯碰撞；名稱由程式繪製，避免生成錯誤中文字。
- 工程已有選圖、圖集、腳底對齊、建築排序、地形變體、預載與缺圖備援；正式素材未實際接收及驗收前不啟用。既有 adult.png 可作一般成人 NPC 的正式共用角色，不把其當作已完成職業／年齡變體。

## v0.9 正式接收完成
本批 26 張角色、冬裝、地面、八商鋪、四樹、礦石、作物、水面及議事廳已由 ChatGPT 製作／審定、GitHub 交付並通過 Codex 工程驗收。詳細尺寸、幀數、來源與退回稿處理見 [ART_DELIVERY.md](https://github.com/catbluestar/my-pages/blob/6f0e51b524ad363f7d97a70f58b40437c7cf38f3/ART_DELIVERY.md)，精確 bytes 雜湊見 [assets/provenance.v09.json](assets/provenance.v09.json)。78 個素材定義全部載入成功；新增 PNG 原樣整合，Codex 未重繪。前文未交付及 disabled 狀態為歷史階段紀錄，現況以 manifest 與本批驗收為準。

## 待補完正式美術的固定契約（2026-11-22）

使用者要求繼續完成剩餘美術；本節與 ART_DELIVERY.md 最新狀態優先於歷史批次的完成描述。不得以 26 張完成或已登記素材 ready，代替全項驗收。

- 新增 45 張實體 PNG 的尺寸、透明要求、圖集區域與用途由 assets/art-specs.json 列出，依 assets/manifest.js 產生。八張室內 atlas 各有11個裁切區域，總圖384×240；sourceX／sourceY以左上角為原點，imageWidth／imageHeight描述完整PNG，共享單次解碼。
- 家具維持原碰撞，室內48px邏輯格與外界24px邏輯格不變；人物與家具依腳底排序。地板／牆面需實際重複鋪滿場景驗收，不能只看一格是否漂亮。地毯等比顯示，不將單張小地毯重複成12塊或拉伸變形。
- 圍欄／圍牆使用160×64、五個32×64透明分段（中心柱、上、右、下、左），由渲染快取依bitmask上1／右2／下4／左8組成16種連接；橋梁四格依水平中段、垂直中段、水平橋頭、垂直橋頭排列。地表道路及岸線也使用相同16mask。岸線mask0允許全透明，其他需要相應方向的邊界，橋下透明露出動態水面。
- 八組職業行走圖保持32×48來源格、128×192圖集、四向四幀，腳底(16,48)。六組完整工作圖採48×64來源格、192×256圖集，腳底(24,64)，人物本身維持原行走圖約36–42px身高，額外畫布容納工具。渲染以referenceHeight=48保持同一像素密度，不縮小人物或擴大碰撞。透明工具圖層另為192×768、48×64、4欄×12列（鋤／斧／鎬各四向），腳底(24,64)、referenceHeight=48。
- 工作動作顯示不重複生產／扣料；成功玩家操作才觸發，失敗操作不播放成功動作。冬裝保留原衣服，使用透明工具圖層，不能突然換成普通工作服。
- 物品16圖示與UI32圖示皆32×32，按manifest順序排成8欄；來源PNG分別256×64與256×128。圖示是文字的裝飾，不能移除按鈕的中文標籤或改變鍵盤操作。
- 雨雪煙火、光暈及生活泡泡均使用ChatGPT交付的透明動畫PNG；各特效幀數／行列見spec。視覺時鐘可暫停／背景停止，不追趕長時間隱藏的畫格，不改變遊戲時鐘或帳目。
- ChatGPT負責原創圖像、美術審定及必要像素／無縫後期，直接提交素材分支；Codex接收原始bytes並驗證Git blob／SHA256／PNGCRC，不代畫、不重新編碼。每張素材須有可核對來源，未接收或未通過的項目保持等待。

### 四邊完整性補充（使用者2026-11-22最新要求）
逐張檢查所有PNG與每個圖格，包括原生像素與遊戲內顯示。室內透明前景（家具、櫃台、地毯、窗、裝飾、門）、工具圖層、城市標記與公告板四邊至少2px透明安全邊，不得有相鄰圖格碎片或把缺失物件再裁掉當修復。平鋪地面／牆／飾條、連接式道路／岸線／橋／欄牆及人物腳底依各自連接或錨點例外，須說明例外用途。內圈也要目視不相干碎片，不能只驗證外圈alpha。tests/art-crops.cjs輸出所有來源裁切的四邊留白檢視板，正式PNG不被改寫；tests/art-browser.cjs驗證safeInset及實際畫面，兩者均須在最終無ART_ALLOW_PENDING執行。

- 去背只處理真正背景，白色枕頭、被單、書頁等物件表面保持不透明；床欄或桌腳間的負空間可透明。已重現的床鋪誤刪點以opaquePoints記錄供回歸，仍需在不同底色目視完整表面。Canvas狀態牌放在畫面下方，牆面裝飾使用標題以外的位置，不遮住原圖。

## 最新獨立物件方案（取代前述前景atlas契約）
使用者於修圖後仍指出地毯與書櫃未改善，要求更換裁切／檢查邏輯。每室內的left/right/extra/counter/rug/window/decor/door改為assets/interiors/<shop>/<slot>.png，共64張獨立透明PNG，整張顯示；atlas只供floor/wall/trim平鋪。現行總清單109檔，由art-specs.json列明，前述45檔是被取代的舊方案。

每張前景均1欄1列、不含其他物件圖格、4px以上透明外邊、完整物件而非已截斷圖加邊。left/right192×128、extra144×96、counter288×48、rug160×96、window64×48、decor48×48、door64×48。保留原碰撞區；工程全圖contain等比置於既有顯示框，家具底部置中、地毯中心對齊，不裁source rectangle、不拉伸、不做cover。

先交圖書館3張及art-review/library/{rug,left,right}-source.png完整原稿：地毯四角及連續織邊／流蘇，書櫃雙側板／頂板／底座／層板都完整。工程對照原稿、最終PNG與遊戲顯示，透明／尺寸只作必要格式條件，不能代替結構完整性。其餘室內按同方式接續；不能將尚未收到的64獨立物件視為已製作。

## v0.10 新增農牧素材契約（15檔，原109檔保留）

現行清單合計124檔，以assets/art-specs.json為準。新批E仍由ChatGPT「圖書館素材上傳驗證」製作與審定，Codex負責驗收與整合。

| 類型 | 檔案 | 完整尺寸 | 每格／格線 | 動畫／定位 |
|---|---|---|---|---|
| 作物 | assets/crops/{wheat,rice,corn,potato,carrot,tomato,cabbage,pumpkin,soybean,fodder}.png | 128×32 | 32×32；4欄1列 | 剛種／幼苗／成長／成熟，anchor(0,0) |
| 動物 | assets/animals/{chicken,duck,sheep,cow,pig}.png | 128×128 | 32×32；4欄4列 | 列：下左 右上；欄：待機／踏步／過渡／另一踏步；6FPS，anchor(16,30) |

兩類各格四邊至少2px完全透明；每格非空、各階段／方向動作可辨，動物腳底變化不超過2px。PNG可用RGBA或無損有限色盤。保留完整頭尾、耳翅、四肢或植株根部，不能用加透明邊掩飾源圖缺件。成熟作物形態要有差異；雞鴨主體約14–18px、羊豬20–24px、牛24–28px寬，以成人32×48為比例參考。不要混入地面、圍欄、土壤底板、文字或多餘肢體。動物用feet anchor顯示，不重複減去anchor，不以圖像外框中心代替腳底。

逐份驗原bytes／SHA256／Git blob／PNG CRC，查看完整來源及120格檢視板，再驗實際遊戲比例、四邊與動畫。原生RGBA原稿留在原ChatGPT環境，來源ledger記錄其SHA；未把原稿搬入工程時要明記。禁止整個舊素材分支合入main；只接入經核對的15張PNG及來源文件。

## v0.11 實體物流與原規劃續接（2026-11-25，開發中）

使用者已授權持續完成七類未完成工作，現行清單移至BACKLOG.md與PROJECT_STATUS.json，歷史版本完成不代表整體完成。已實作2×2付費倉庫、320容量、真實居民取貨／步行／到貨、貨款託管、關店退貨退款、運輸者離世現場留貨／接手、倉庫搬遷、現場捐入／購買及帶貨存讀檔；舊定時物流只完成既有包裹，不新增抽象配送。新3PNG由指定ChatGPT原bytes接收，18原格／透明／CRC／SHA及原生與實際遊戲目視通過；127需求／235載入，原124不變。物流單元／整合、既有農牧／家庭及真Chrome專項、390px、IndexedDB通過；全版回歸與發布尚待完成。商業、NPC、治理、世界／效能、模組化及音效仍在現行清單中，不能清空。

## v0.13 素材沿用與工程界線（2026-11-27）

現行正式清單為127PNG／913來源格：109補完、15農牧、3實體物流；均由指定ChatGPT製作，v0.10與v0.11已發布及公開驗證。v0.13只延續載入、合成、動畫、遊戲與音訊程式，不新增或重畫PNG；不向「程式專案發想」傳新任務。新增正式視覺需求仍須交「圖書館素材上傳驗證」。完整來源見各批provenance與art-review/deliveries。

## v0.14 地圖多樣性批次（2026-11-30）

本批只改程式生成與聚落規劃，沿用既有正式地面、水面、樹木、礦石、建物及人物PNG，不新增、重畫或重新編碼。六種地貌由原素材的空間分布與道路／聚落配置表現；不把它當成六套新美術。現有127份正式交付及235啟用素材定義保持，3件品質候選仍未接受／未啟用。後續正式視覺製作仍只交指定「圖書館素材上傳驗證」對話。

## v0.15 草地品質接受與建物／樹木精修（2026-12-02）

本批只接受ChatGPT的第二版grass-refined：256×64、四個64×64不透明格，原bytes從d0cdc65bec3c3184174c2d055f6d81b239babb2e接收；完整RGBA原稿也已實際接收，工程像素完全一致、16組跨變體接縫通過。原地面／建築／森林旁的同倍率遊戲比較較能襯出人物與入口，採用2×2世界表面，未重新編碼。新路徑assets/terrain/grass-refined.png；原稿art-review/quality-v015/source/grass-refined-source-rgba.png。現行需求128檔、啟用236定義；原127需求與所有舊PNG原樣保留。

新bakery-refined／tree-refined及完整RGBA原稿來自指定ChatGPT提交7d5bfc7786dcf5a57f395ead453c4ec1460b481e。CRC、blob、尺寸、8px／4px透明邊通過，但實際世界倍率下建物仍較簡化、樹冠偏幾何，沒有品質接受及啟用。保持原正式建物／樹木，原稿與候選留在真素材提交，不能以「已接收」冒稱已升級。完整來源及個別決定見art-review/deliveries/visual-polish-v015.json。

## v0.16 城市沙盒與世界事件（2026-12-02）

本批沒有新增正式美術需求，所有PNG沿用v0.15原bytes。湖泊／島嶼／沙岸／森林使用現有地形，筆刷範圍與有效／保護格為工程操作提示，不是另製正式圖。世界事件以既有居民動畫、室內休養與介面狀態表達，不替換原角色／家具或裁切室內物件。後續若需新事件特效或地貌正式圖，仍只交指定「圖書館素材上傳驗證」，未收件驗收不得宣稱完成。建物／樹木精修候選仍未接受。

## v0.16.1 偶發事件與自然千人成長（2026-12-02）

此批不新增美術。事件、城市拓展、作物遷移與人口面板沿用已驗收圖檔；原240張PNG／index.html及部署保持。正式美術仍由指定ChatGPT獨立負責；「未來來信」只有玩法提案，尚未送美術需求或宣稱收到素材。建物／樹木精修及整體畫面品質仍開放。


## v0.17.0 幼樹顯示與後續美術交接

工程先沿用已驗收tree/pine及雪景original PNG的完整64×96來源矩形，按成長縮放，錨點仍為(32,96)；不裁掉樹冠／根部，不覆寫既有240PNG。這是現有圖的成長顯示，沒有新正式幼樹素材完成宣稱。

建議正式交件：tree-sapling、tree-young、pine-sapling、pine-young各加-snow版本，共8份獨立透明PNG；每份64×96，單幀、腳底中心錨點(32,96)，保留完整樹冠、樹幹及根部且四邊有透明留白。依現有原圖風格畫真正幼樹階段，不能只把成熟樹切掉或拉伸。仍只交指定ChatGPT『圖書館素材上傳驗證』製作，收到真實GitHub bytes後另做四邊／原稿／實景驗收才啟用。

城鎮廣場、街屋、前院與產業街景仍屬ROADMAP設計提案；先完成一個可玩街坊的版型及尺寸契約再開正式交件，不宣稱全遊戲美術已完成。


## v0.17 幼樹修復重驗（2026-12-02）

指定ChatGPT素材分支8e41497a26a02f19317ea10ab9a39f6a29956784已真實收到19份原bytes（8PNG、8RGBA原稿、完整壓縮繪製來源、ledger及比較頁）。獨立重算全部Git blob、CRC／zlib／RGBA、實際bytes與SHA256、bbox及4px邊界、原稿逐像素與bytes、普通／雪景alpha均通過；未執行美術繪製程式。修正前5097a37f缺陷證據保留。

真Chrome在原尺寸及36×54旁列原成熟樹檢視：新幼樹輪廓完整，但葉叢／樹幹材質較平、雪帶偏幾何，尚未品質接受及啟用。這是品質候選，不宣稱正式美術升級；本版沿用已接受完整樹PNG按生長縮放。來源／逐件重驗：[validation/forest-art-v017-corrected-review.json](validation/forest-art-v017-corrected-review.json)。


## v0.18 已接受的城鎮素材契約

來源為指定ChatGPT「圖書館素材上傳驗證」，GitHub素材提交add360dbbe7ec1e105e691f5f984ccac4aaa705d。urban-main-road及urban-plaza各128×32、不透明RGBA、4欄32×32互通平鋪；urban-bench／log-stack／ore-cart／grain-sacks各64×48透明RGBA、anchor(32,44)，urban-well64×80、anchor(32,76)。五件物件皆單張完整PNG、至少4px透明邊、無source裁切，使用整張五參數drawImage等比顯示。7原PNG、7完整RGBA原稿、完整繪製程式及delivery均保留於art-review/town-v018；工程不執行繪製程式。詳細身份與獨立檢視紀錄見art-review/deliveries/town-v018.json。


## v0.18.1 城市記事介面

本批僅新增文字介面與樣式，不增加或修改正式PNG，不發送美術需求。重大事件卡片沿用現有紙色介面、清楚的深色文字與類型色條；原原稿／來源／裁切契約保持。

## v0.18.2 效能批次

本批只改善商鋪查找及尋路運算，沿用所有已接受PNG、人物四向動畫及完整物件顯示；不新增正式美術，也不以降低畫質或減少人物更新換取速度。正式素材仍由指定ChatGPT對話製作，整體品質待辦維持開放。

## v0.21 以原圖品質為準的修稿（2026-12-06）

最新完整工作規格見[polish-v021委託](https://github.com/catbluestar/my-pages/blob/6f0e51b524ad363f7d97a70f58b40437c7cf38f3/art-review/requests/polish-v021.md)；畫風必須對照現有house-1、商鋪、farmer／librarian及獨立室內。原生尺寸、CRC及alpha留白只是必要條件；不能以幾何色塊、隨機散點、放大或格式通過冒充材質升級。角色頭身、工作／冬裝身份、枝葉／樹皮、農牧／倉儲細節，以及門面方向均須原生與遊戲倍率並排接受。

本批forest v3與房屋方向第一稿只有來源／技術驗證通過，品質未接受，保持未啟用。保留歷史與原稿；先驗一張代表修稿再擴作全組。工程只改快取、材質合成、比例／錨點／排序、動畫與測試，不自行繪製正式PNG。


## v0.22 house-1正式四向與北門分層（本機接受，發布待驗）

原south保留，新增east／west／north與north-porch共4個96×96完整透明RGBA，anchor48,96；原圖bytes不重編。完整image_gen高解析原稿、nativeRGBA與製作端來源見art-review/polish-v021，個別工程與來源雜湊見art-review/deliveries/facades-v022.json。北本體doorPoint維持null；真正門點在獨立完整門廊PNG48,69，邏輯入口(0,-1)。這是實際完整構件／遮擋整合，不能以缺門圖寫個north標籤代替。

工程按實景校準主窗中心：east32,66／west64,67；製作端west上窗31,36落於屋頂邊，未拿來發光。門廊投影offset(0,-.35)不改世界入口，深度依實際北門；正常屋頂遮住完整門廊，靠近入口依既有透視偏好顯示，避免變成屋頂上的獨立門塔。所有來源、試失敗投影、修正與限制保留，不將工程接受冒稱全遊戲美術完成。house-2／3代表稿與其餘材質／角色／幼樹／農牧物流仍由指定ChatGPT接續。


## v0.23鴨子降臨正式素材（2026-12-10，本機整合接受，公開待驗）

指定ChatGPT在8d542007交付六張新PNG：5張128×128四向四幀動作、1張32×32麵包，合計81新來源格。逐一原blob／SHA／CRC／RGBA、原角色703bytes、native一致與四邊至少2px、80動畫格差異／構件，以及全格原生與實際48px目視已完成。原始source／可編輯gz程式保留，工程只讀程式，不執行或重畫原圖。

背向叼物採明確分層用途：完整持物cell先畫，完整原duck或duck-swim身體再畫在前，遮住頭／背後方的麵包；沒有改PNG或用alpha-bbox重新裁切。原未分層的背上麵包顯示未接受；接受的是完整合成契約。water時保持游泳身體，叫喚顯示叫聲，不用陸地腳站在水上。pickup依0/1/2、drop依2/1/3依序播放，移動優先，地面唯一物件不重複畫。

契約145PNG／1015總來源格（含舊fallback／參照，非1015新圖）、載入253，完整回歸禁止ART_ALLOW_PENDING。全部291份repoPNG包括原稿／native副本，既有261份bytes保持。來源與局部／整體驗收分開記錄：art-review/deliveries/animal-descent-v023.json、assets/object-reviews.json。完整發布與公開驗收仍進行，不把本批等同G01全遊戲美術結案。

## v0.27完整住宅與市場方向整合（2026-12-12）

8住宅方向與4市場整圖／完整後門廊已核對真GitHub bytes／原稿／CRC／四邊與構件、正常43／1429人尺度及真操作。整圖保留，後層按門廊→居民→本體；PNG門心／階點是呈現投影，通行格由占地與既有路決定。12條來源／原稿／遊戲接受紀錄加入object-reviews，舊79條保留。

現行157正式PNG契約、782契約region圖格，含基礎備援的1027來源裁切全部通過；ready265／waiting0／error0。303 repo PNG包含舊291及新12，舊圖bytes保持。完整本機已驗，公開仍待。其餘商店、幼樹、冬裝由指定Work續做，不以本批當G01全美術結案。

### v0.28最終來源完整本機驗收（2026-12-12，公開接續）

店主真實值勤／成功工作、真入口私人交易、自購麵包／外套／工具的實價與無自購經驗、學齡實收經費與真到校、4張完整麵包店方向／北門廊已整合。66Node／44本機Chrome／2Python共8項、161素材契約／223region共786契約格／1031全部來源裁切／269ready零待驗錯誤、26標準季節與四全新自然全部通過。原303PNG／index／部署保持。四正常12人開局密集12／13／15與12串流經過83／78／80／107日過千，最後120／120／120／137日1583／1682／1663／1394人，過千後每日至少千人與至少30日觀察；逐日人口守恆，金流／合法性在報告里程點抽查，未注入人口／物資／錢。舊自購修正前資料完整保留並分開來源；本次為修正後最終來源重新驗收。下一步main／正確genesisWorker／50來源PNG雜湊及39公開Chrome；11項整體目標仍開放，診所／學校候選與v29市場生活仍獨立接續。完整證據validation/resident-life-v028.json。

### v0.28完整正式發布與公開驗收（2026-12-12）

功能提交[02ab8aa](https://github.com/catbluestar/my-pages/commit/02ab8aae5e82b686c7a2549e99bb9c27a6763f10)已main，正確Workers Builds:genesis成功，正式[GENESIS](https://genesis.catbluestar0416.workers.dev/)的24程式來源與26關鍵PNG全SHA吻合，39公開Chrome全過。最終66Node／44本機Chrome／8Python／161素材契約／1031來源裁切／26標準季節／四全新自然皆通過；原303PNG／index／部署保持。四自然首千83／78／80／107完整日，末120／120／120／137日1583／1682／1663／1394人，至少30日後續、每天保千人及實際人口／金流帳目有效。此次店主真值勤、成功工作與自購、學校實有經費與孩子真上學、4新麵包店整圖與門廊均已正式驗收；整體11項仍開放。正式美術續由指定Work，診所4候選與學校東向未混入本版，隔離v29接市場採買／玩家供貨後續驗。完整validation/resident-life-v028.json及-public.json。

### v0.29診所／學校正式方向及跨城收購（2026-12-12，完整驗證中）

8張完整診所／學校方向PNG及北門廊實收整合，原307PNG不改，169契約／315repoPNG。六方向實際教師／醫師普通行走、階門淡出、北層深度／屋頂、後牆拒入、櫃台真課程／付費診療／成功工作、離開、整頁IndexedDB重開與390px通過。另修外城市集公庫收購誤扣室外城市：依店內實際城市扣資金／入料，跨城密集／串流守恆通過。新完整68Node／47Chrome／4自然／26標準季節與43人15分鐘生活驗收接續，不提前宣稱已發布或整體成品完成。來源與正式流程見validation/service-frontages-v029-formal.json。

### v0.29完整本機驗收（2026-12-13，正式發布接續）

真NPC市集／麵包用餐、真私人供貨／在途抵扣／實製造／引導、外城市集公庫帳目、8張完整診所學校方向與北門廊已完成本批。68Node／47Chrome／2Python共8項、169契約／231區域794契約格／1039全部來源裁切／277ready零待驗錯誤、26標準季節及四全新自然全過。四組原12人2010G，經過95／78／80／82完整日過千，最後125／120／120／120日1458／1699／1659／1607人，過千後每天均至少1000與至少30日觀察。逐日人口守恆，金流合法性在報告里程點抽查；無資源／人／錢注入。正常43人900秒真輸入及God改地→居民繞路→人類受阻→鴨泳→復原另驗，原307PNG／index／部署保持。下一步main／正確Worker／58來源PNG雜湊與43公開Chrome。G01煙霧舊固定位置、G10舊市場現金0食材1被3份批量卡住，和其他成品條件仍開放，隔離v30接續，不冒稱全部成品完成。證據validation/market-life-v029.json。

### v0.29完整正式發布與公開驗收（2026-12-13）

功能[f3c521a](https://github.com/catbluestar/my-pages/commit/f3c521a5e1bf3eb5f43b24ae40a5f967c7d7df3a)已main，正確Workers Builds:genesis成功；[正式GENESIS](https://genesis.catbluestar0416.workers.dev/)58程式／PNG完整SHA、43公開Chrome全過。居民實際市集用餐、依真需求／店款的玩家原料供貨、外城公庫歸屬與8完整診所／學校方向均接受；原307PNG／index／部署保持。68Node／47本機Chrome／8Python／26標準季節／四全新自然120+/30hold通過，末1458／1699／1659／1607人。正常43人900秒真操作、18私人供貨30G／17次公庫0、實購鋤頭斧頭及同世界God→居民→人類鴨子→復原可作實際展示。G09／G13本版範圍接受，整體10項仍開放；隔離v30接真市集恢復、煙霧對位及後續美術，不能把此發布當全部完成。完整validation/market-life-v029.json及-public.json。

### v0.30市集恢復、煙霧與鐵匠方向（2026-12-13；本機工程）

市集使用現有原料1:1少量包裝，保留每輪3／2份吞吐及容量；尾數只扣實際上架量。食物零售以本城實價加服務差額、競爭與至少2G，保留稀缺／疫情調價，公共口糧規則不變。原1419舊城三日34真交易、15食物上架、店主55成功工作與每小時2010G，未加資金／人口／物資。煙霧依實際門面PNG煙囪來源與四整幀可見尾端投影，null／未載入不畫漂浮煙，16門面64幀對位目標測試。4完整鐵匠方向／北門廊正式整合，原315PNG／index／部署不變；三方向真路線、階門淡出、後牆拒入、8G供料／18G鋤頭、一次工作經驗、整頁IndexedDB重開及390px已過。裁縫代表另作候選，不混入本版。完整新自然、標準季節、全版及公開尚待，整體不結案。

### v0.30完整本機驗收（2026-12-13，正式發布接續）

實際市集1:1少量包裝／真售價服務差額修復零現金剩一份卡住；原1419舊城無注入續三日到1464，原店34真成交／15食物批／55成功工作且每小時2010G。煙霧依各PNG煙囪與整幀尾端投影；4鐵匠完整方向正式整合。69Node／49本機Chrome／2Python共8項、173契約／798契約格／1043全部來源裁切／281ready零待驗錯誤全過。四全新12人2010G自然樣本各120日1617／1681／1634／1560，首次81／78／80／82完整日過千、其後39／42／40／38日每天至少1000；逐日人口及里程點金流合法性通過，26標準季節全過。正常43人901秒真輸入329操作／27私人供貨60G（24次公庫0）、29居民32市集用餐、真鋤頭斧頭／全頁保存及同世界God改地→居民→人類／鴨子→復原另驗。原315PNG／index／部署不變，共319PNG；Tailor／Inn／Library與查價原型在隔離v31，未混入本版。下一步main／正確Worker／62公開完整來源PNG與45Chrome；整體10必達仍開放，非所有美術／經濟／裝置完成。證據validation/market-recovery-v030.json。

### v0.30正式發布與完整公開驗收（2026-12-13）

功能[261bab1](https://github.com/catbluestar/my-pages/commit/261bab1972f94af3e680931d327850d531fc3aa3)已main，正確Workers Builds:genesis成功；[正式GENESIS](https://genesis.catbluestar0416.workers.dev/)62程式／PNG完整SHA與45公開Chrome全過。真市集少量包裝、零售服務差額與原1419城三日34成交恢復、來源煙囪／整幀煙尾對位、4完整鐵匠方向本批接受。69Node／49本機Chrome／8Python／26標準季節／四全新自然各120日與達千後至少30日通過，末1617／1681／1634／1560。正常43人901秒真操作、27私人供貨收入60G／24次公庫0、29居民32真市集用餐及同世界God→居民→人類／鴨子→復原另驗。初期公開網路中斷保留原log，麵包三向分片完成仍逐項驗全頁存讀；沒有放寬遊戲斷言。319PNG／原315bytes／入口／部署保持。整體10項仍開放，接隔離v31商店方向、查價與真入口主街，非全部成品／實體裝置完成。證據validation/market-recovery-v030.json及-public.json。

### v0.31隔離工程部分驗證（2026-12-13，尚未正式發布）

承接已完整公開接受v0.30收據758d136。裁縫4＋旅館4完整方向PNG／6正式入口全頁IndexedDB與390px通過，共327PNG／181契約，原319bytes保留。主街改用真入口及穩定分店ID，保留舊街名／日期／道路，新路逐格1木材、64材料儲備及不足原子性；原urban-town密集串流與正常20日整合通過。原正常43河岸村真匯入／降臨／174鍵走橋→主街→公共核心→實際市場進出→住宅巷道→外圍田野、全頁保存390通過；世界其餘精確不變，只有正常進出短日誌和實存時間戳。仍見72步主街繞行／核心與真市場18格／疏散街坊，不將可達性當布局完成。查詢優化原型四完整模型／亂數等價，Chrome交錯中位3.66→2.79秒屬早期來源與負載，待最終重驗。圖書館東西候選接受、北與正式整合待；自己全版／新自然／最終效能／公開尚未完成，G13待目前來源，不宣稱整體結案。證據validation/town-life-v031-targeted.json。

### v0.31期末交件收尾（2026-12-14）

使用者因期末截止於2026-12-14縮小本輪：完成已在收尾的效能、付費斷橋連接、真入口道路及已驗門面，守住降臨操作、交易、存檔與自然人口；其餘新功能及美術細修暫停。未完成總目標保留，不冒稱全部成品完成。
已實作真入口／唯一分店付費道路、正常斷橋交通補完與即時查價去重；12裁縫／旅館／圖書館完整新PNG原稿與實景接受，九正式方向全頁保存通過。圖書館study為0G，旅館與裁縫按真服務付費，未造錢。原319PNG／index／部署保持。本機完整回歸、新自然季節與公開驗證接續，只有當前範圍完成才交回；不再自動擴大後續功能。

### v0.31鴨子交件必修（2026-12-14）

回應使用者實際回報，十成熟作物可叼單份，沿用真採收／作物輪替與城市收成帳本，未成熟不扣；剩餘產出留原城，唯一嘴上／地上物經IndexedDB／JSON保存，可回田邊或由真農夫回收一次。原麵包／人類背包金幣保持。既有正式作物整幀疊在鴨嘴，不新增或改畫PNG；近處E品名／成熟度／暫停原因、可叼物標記與有界路線可見。嘎叫使最多三位合適室外成年居民立即顯示回應，工作者不換工作或搬動位置，急迫需求與原空閒追近規則保持。正常43村真鍵叼成熟馬鈴薯、地面物、全頁存讀再拾歸還及三可見NPC回應／390px已過，十作物密集串流守恆與回收純正確性另過。完整本版／自然季節及公開接續，截止後不展開新科技／美術／街坊。

### v0.31截止重要範圍本機驗證（2026-12-14）

72Node／55本機Chrome／8Python、185契約／1055來源裁切通過，原319PNG不變、共331PNG。鴨子成熟十作物叼放／地面再拾／歸還與可見NPC回應、正常13木斷橋補完、真入口道路、即時查價去重及12已驗門面完成。Chrome實際120日1688人並存讀；全新12人自然139日1381人、過千後30日保千通過。其餘多種子／26標準季節因截止暫停並保留資料，未當完整長測通過；G13本版仍待驗。公開14重要流程與74來源收據接續。

### v0.31正式重要交件完成（2026-12-14）

功能[317d994](https://github.com/catbluestar/my-pages/commit/317d994c269440776a796ecddbebff10f12d044e)已main，正確genesisWorker成功，74程式PNG完整SHA及14重要公開流程全部通過。鴨子十成熟作物真採收叼放／存讀／歸還與立即可見居民回應、13木真日結斷橋補完、實際入口付費道路及12正式門面完成；72Node／55本機Chrome／8Python、139日全新自然及Chrome120日通過；其餘多種子／季節延伸長測待續。原319PNG、index與部署保持，331PNG／185契約／1055來源裁切全過。依使用者截止指示其餘11目標暫停，未冒稱全部成品、新手或實體裝置驗收；未逐項重跑所有舊公開流程，完整範圍見validation/town-life-v031-public.json。

### v0.31.1存檔安全修正（2026-12-14；正式站驗收完成）

已實際重現重新整理後的新auto覆蓋原世界。新增「上次世界自動備份（保護）」：換世界／讀檔後首次auto保留被取代的進度，同世界後續存檔／擴圖／串流轉換不輪替此備份；真不同世界跨分頁亦由後端判別。IndexedDB在單一交易保存備份及新auto，localStorage備援有失敗回復；唯讀槽拒絕手動存檔／匯入／離線覆寫，讀回後須另存命名欄位才結算離線進度。存檔中不能按新世界丟掉進度。正常43人實際重新整理／原RAF自動存檔／全世界精確讀回（只允許讀取日誌及離線待補時間）／另存／匯出390與原生資料庫失敗、雙分頁已目標驗證；12程式／11本機Chrome及四完整日模型等價、正確Worker／74來源與七重要公開Chrome全部通過，詳validation/save-safety-v0311-public.json。未改世界、人口、經濟、PNG、index或部署；原延伸測試仍暫停。

### 2026-12-14 v0.31.2 本機驗收

v0.31.2選取存檔匯出：9程式／8本機Chrome通過；原43村存檔一在新12人世界下仍完整匯出原資料，保護備份免讀取、空白拒絕、獨立目前世界、再次下載、真重新匯入及390px均通過。index／部署／331PNG及模擬規則不變。 詳見validation/saved-slot-export-v0312.json。之後繼續已授權v0.32礦石清障；不重啟其他暫停內容，未冒稱全部成品完成。

### 2026-12-14 v0.31.2 正式站驗收

v0.31.2選取存檔匯出：9程式／8本機Chrome通過；原43村存檔一在新12人世界下仍完整匯出原資料，保護備份免讀取、空白拒絕、獨立目前世界、再次下載、真重新匯入及390px均通過。index／部署／331PNG及模擬規則不變。 功能[2632181](https://github.com/catbluestar/my-pages/commit/2632181a8be7eba65de4fef953c5862149a95a68)已main，正確genesisWorker／74完整SHA與4公開Chrome全部通過。 詳見validation/saved-slot-export-v0312-public.json。之後繼續已授權v0.32礦石清障；不重啟其他暫停內容，未冒稱全部成品完成。
