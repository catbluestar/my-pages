[$github](app://connector_76869538009648d5b282a4bb21c3d157)
這是使用者「持續優化美術直到已知問題解決」的完整檢查補充，請接續上一則住宅東／西／北3PNG需求，不重做已驗收的家具、地毯、書櫃與UI；工程已逐一看完244個assets PNG／930來源圖格的25檢視板，64獨立室內物件與所有圖示四邊完整。請實際開啟參照圖再作畫，不以只有幾何色塊的程式圖冒充精修。以下是一次列清的其餘正式美術修稿工作，請依順序製作、自審、直接二進位blob提交至原art分支並遠端讀回；每批交付後接續下一批，不等待使用者重複同樣任務。工程會逐批驗收，不能先把計畫說成完成。若確實沒有製圖或GitHub工具，明確回覆實際工具／錯誤。

1. 優先完成上一則 house-1-east/west/north：96×96透明RGBA、單格、錨點48,96、四邊4px；同一棟原house-1的材質與像素細節。接著其餘朝街方向：house-2/3各3方向（96×96），bakery/smith/market/tailor/inn/library/school/clinic/hall/warehouse各3方向（128×128，錨點64,128）。每張附真正門口像素座標及east(+1,0)/west(-1,0)/north(0,-1)入口偏移，不只鏡像或貼箭頭；南向原圖保留。

2. forest-v017高度v3工程已從add360d完整接收：20檔52065bytes、8PNG+8RGBA原稿全blob/SHA/CRC/像素相同、8高度比及4雪alpha配對通過。但原尺寸和36×54遊戲比例目視，幼樹仍是大片幾何葉塊／直線枝幹，與 assets/terrain/{tree,pine}[-snow]-original.png的有層次細葉、樹皮／根部不一致，尚未品質接受、不得啟用。請新建 polish-v021/forest 修稿8張，64×96 RGBA單格、32,96、四邊4px；原圖不縮放／裁掉枝葉湊尺寸，保持sapling可見高度為成熟20–35%、young50–70%，雪版alpha與普通版完全相同。真正補足同風格葉簇、分枝、樹皮和積雪層次，不只改height。舊v3原稿保留。

3. 人物一致性：一般成人adult及3工作圖的頭身／透視與farmer、merchant、librarian等大部分職業不同；porter尤其是簡單方塊人。請在新characters目錄作一套保持棕髮／綠衣成人身份、但符合既有職業角色頭身與暖色細節的 adult、adult-coat、adult-farm、adult-chop、adult-mine，以及與merchant同質感的porter。行走／冬裝／porter每格32×48、圖集128×192、四向下左右上各4幀、腳底16,48；3工作圖48×64、192×256、腳底24,64、referenceHeight48，人物頭臉衣服要與新adult一致、工具完整；四方向4幀實際不同，腳底偏移<=3px，安全邊2px。現有冬天所有居民共用adult-coat而變成同一人的問題，另提出並實際製作能保留年齡／職業外觀的冬裝方案（可逐職業同身份變體；不能只給文字計畫，尺寸對齊原walk）。工程會接動畫與冬裝選圖，不自行畫正式角色。

4. 農牧與物流品質：現有10作物 wheat/rice/corn/potato/carrot/tomato/cabbage/pumpkin/soybean/fodder 各128×32（4個32×32成長格，安全邊2px），5牲畜 chicken/duck/sheep/cow/pig 各128×128（32×32，下左右上4列×4幀，腳底16,30，安全邊2px）都偏平塗、比精細建物與物品圖示明顯簡略。請保持可辨識種類／輪廓與工程尺寸，補同風格材質、形體明暗及自然四向行走，不放大素材假稱畫質提高。warehouse南向128×128（64,128、安全邊4px）、cargo-crate32×32（16,30、安全邊2px）、rock64×32（2個32×32變體）同樣補精細木石／礦脈質感。商隊caravan目前細節一致、無需重做。

5. 地表與道具：與現有 grass-refined 64px/2×2世界格一致，製作 sand-refined / grass-snow-refined / grass-drought-refined，各256×64、4個64×64不透明可平鋪變體；以柔和細碎紋理避免每24px格一大叢高反差斑點，須16種相鄰變體搭配無縫。原雪／旱／砂圖保留。urban-bench/log-stack/ore-cart/grain-sacks各64×48、urban-well64×80（各單格、四邊4px、anchor32,height-4）若精修，必須保留全構件且材質達到現有商鋪與室內，不再只有平塗線框。道路綠底／沙草交界／室內細白線／建物遮擋／夜間窗光由工程改合成與座標，不必重做道路或家具。

所有新增候選只放 art-review/polish-v021/ 的對應目錄，不能覆寫現有正式PNG、main／工程／manifest／部署。每批ledger記實際bytes、SHA256、Gitblob、原稿／生成來源、尺寸／幀／錨點／門點；保留完整原稿，若高解析原稿未搬出請如實記位置與hash，不能假稱工程已收到。先自行目視原生與實際24px／36px比例，對照現有house1、bakery、farmer、librarian與完整室內；有缺邊、畫風不一致或變形先修好再交。不要ZIP、Base64或PNG資料載體，不使用桌面，不傳到『程式專案發想』。上一則送達後目前工程讀回仍無assistant新回覆；請真正開始製作／提交或回報具體外部阻礙。
