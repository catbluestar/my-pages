# GENESIS 畫質升級追蹤

正式美術僅交ChatGPT「圖書館素材上傳驗證」6b02cc4a-38d8-83ec-a27d-84f7defd8f4c。現行127PNG保持；工程高密度顯示改善不當成完成美術升級。

## 已接收，尚未接受

素材提交6a7ba0de13447d3172387bdcf513e6c3dd9b4e7f的art-review/quality-v014/{grass,bakery,tree}.png已從真GitHub原bytes接收，Git blob與SHA256核對；grass256×64（4格64×64、不透明）、bakery256×256（8px透明邊）、tree128×192（4px透明邊）。真Chrome解碼、原生像素／四邊／草地接縫、新舊同世界比例比較通過，未改manifest／世界快照。原稿沒有移交工程端，可讀delivery.json已從素材提交3fea7b74b5ce5b21e7e1d009a340bc3ee7c8bbf6接收並核對3件SHA；原稿仍只在原ChatGPT環境。工程留存[來源及審查紀錄](art-review/deliveries/v014-quality-candidates.json)。

草地降噪但等距草簇及斑塊有規律重複；建物與樹較平面，尚未與既有建築材質一致。3件維持候選，未啟用，也不將搜尋圖片輪播當成真交付預覽。已回饋優先改進grass-refined.png（256×64，4格64×64）及6×6混排實際PNG預覽；改進前保留原稿與本批3件。其後再評估建物／樹材質，不盲目放大或整批重畫。

接續先讀指定美術對話及真實素材分支；每批只接可核對bytes／來源與實際品質的PNG，不合併整條舊素材分支到main，不向「程式專案發想」傳新訊。

## v0.15 最新審查（2026-12-02）

第二版grass-refined（d0cdc65...）原bytes與完整RGBA原稿已接收，PNG CRC／Git blob／精確像素及16組接縫通過，四場景真Chrome比較接受『僅草地』改善。將整格跨2×2世界格取樣，不重新繪製或編碼。原127交付及所有舊PNG保留；四變體仍會重複，不宣稱地面永不重複。

指定ChatGPT的新建物／樹木精修提交7d5bfc7786dcf5a57f395ead453c4ec1460b481e已接收含原稿並完成同場景比較；建物仍像簡化深色線框、樹冠分群偏幾何，相對現有正式圖沒有品質提升，保持未接受／未啟用。美術軌已收到實際回饋並保存本批，停止分支寫入待新需求，不能以格式通過或加大解析度結案。完整來源／個別狀態見art-review/deliveries/visual-polish-v015.json。

正式發布：[017e1780](https://github.com/catbluestar/my-pages/commit/017e1780f15508deac67518a626375a9d4403bfb)。正式網站26份來源／新PNG完整雜湊與已測版本相同，10項真Chrome流程全部通過；新草地原稿像素、樹冠圖像差異、存檔、地圖重開、DPR、農牧、天氣與物流正常。公開證據：[validation/visual-polish-v015-public.json](validation/visual-polish-v015-public.json)。本批完成，建物／樹木及整體美術品質保持開放。
