# GENESIS 開發續接點

更新：2026-11-23 02:11:22（Asia/Taipei）。這是部分驗證存檔點，整體任務尚未完成。

每次重新接續先讀本檔，再讀 [最新索引](checkpoints/latest.json) 與 [完整快照](checkpoints/2026-11-23-021122-source-72000-awaiting-original.json)。保留每個歷史快照；後續傳輸以工作區最新狀態為準。

## 已驗證範圍

- 工程檢查點 [b42ceca](https://github.com/catbluestar/my-pages/commit/b42ceca64961cc0ddd6219ed8be90c7a46f21e42)：整張等比PNG、原室內碰撞、已驗收素材及原功能／存檔回歸。路由資料更新至a807d83，原程式與圖像hash未變。
- [草稿PR #1](https://github.com/catbluestar/my-pages/pull/1)／工程分支work/genesis-art-integration-20261122。完整素材驗收前維持草稿，main當時為d8bb47a。
- 現行109檔已接受44檔、待65檔；圖書館地毯與雙書櫃已比對完整原稿及遊戲。來源與用途以assets/provenance.art-completion.json及assets/object-reviews.json為準。
- 9組JS單元、7組整合／壓力、Python匯入3項／分段4項、實際Chrome操作／存檔／千人回歸已通過；三seed60天及單seed120天Node回歸亦已完成。程式／素材未變時沿用證據，不重跑重型測試湊進度。
- 開發中美術檢查44實檔／106區域、152ready／65waiting／0error，使用明確待件旗標；這不是109檔最終無略過驗收。

## 下次先做這件事

接續圖書館桌椅完整原稿extra-source.png傳輸。本快照已核對 **72000／145876個Base64字元**；完整PNG尚未收到，extra正式圖仍未啟用。

1. 讀工作區根目錄art-inbox/transfers/library-extra/source-transfer-state.json與GENESIS_WORK_ART_DELIVERY.json。它們可能比本快照新，不能直接套用舊offset。
2. 核對狀態列出的每個canonical段檔存在且hash正確，再從最新缺口繼續。此刻nextOffset為72000，每段3000字元。
3. 先查看接收Work的進度，避免兩處同時催同段。原稿到齊後校完整109405bytes／SHA256／Git blob／CRC，逐張比對構件與遊戲，再啟用；尺寸432×288，精確hash見JSON快照。
4. 完成後接圖書館櫃台／窗／裝飾／門、其餘7室56件、工具與成人工作4件。每驗證一部分，建立下一個存檔點。

## 目前阻礙與需要的原檔

原美術對話曾確認extra-source.png仍可讀，但72,000字元之後的三次小段請求沒有回覆。若原稿已直接交入，優先檢查工作區art-inbox/extra-source.png並核對原始109405bytes及快照中的SHA；不能把檔案確認或部分Base64算作PNG驗收。也可從指定ChatGPT真正上傳的素材commit取得完整原稿。取得原檔後才繼續結構、遊戲及來源驗收。

## 派工與禁止事項

| 工作 | 唯一對話／角色 |
| --- | --- |
| 正式美術製作 | 圖書館素材上傳驗證（6b02cc4a-38d8-83ec-a27d-84f7defd8f4c） |
| 素材接收、校驗、上傳 | GENESIS素材接收與上傳Work（01a203e6-6071-78c3-b62d-6a12be9bac92，local） |
| 程式專案發想 | 僅歷史來源，禁止傳送任何指令 |

正式美術維持ChatGPT原對話製作，新本機Work不得代畫。不重做已接受三圖，不把部分資料、來源確認或預覽當作完成。新snapshot須記真實已存在commit；遠端HEAD需現查。完整美術、最終strict驗收及正式站部署仍未完成。
