# GENESIS 開發續接點

更新：2026-12-04T09:29:40.203703+08:00。[目前快照](checkpoints/2026-12-04-092940-v018-accepted-town-art-and-final-qa.json)。

本輪：v0.18.0 城鎮五項完整工程；以完成五項與全部驗收作為正式發布前提。工程分支保存進度。動物降臨僅備案，未獲使用者重新指定不得實作。保留既有遊戲、index.html、部署及舊城居民／存檔。

- 已驗證：原素材GitHub寫入工具已恢復；add360d的16檔共153981 bytes逐檔讀回Git blob一致
- 已驗證：7正式PNG／7原稿／完整繪製來源均在專案；CRC、RGBA原稿像素、16種地表配對、原尺寸／24px／四型實景與390px接受，正式物件不裁切
- 已驗證：tests/urban-town-integration.cjs覆蓋完整五方向、正常20天市場／廣場／議事廳、實付材料、safe undo／副中心／實際交易與休憩通過
- 已驗證：8城1000人於248次運算讓出之間完整居民集合及金流保持；插入draw/refresh仍與同步世界JSON完全相同
- 已驗證：同一1402人串流舊檔60秒5倍速真Chrome：最長LongTask354→177ms，34→9次，RAF平均16.9ms、無跳分，2010G及有效世界保持

下一步：先讀上述driver/results與當前session實際結果；來源hash固定後只修真實失敗。全部模型／回歸通過後更新版本log，讀回工程分支及main，驗正式網站，再保存最終checkpoint。

未完成：display_quality, town_life_v018。詳見PROJECT_STATUS.json、BACKLOG.md與快照證據。
