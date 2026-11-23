# GENESIS 開發續接點

更新：2026-11-23T22:56:58.961618+08:00。[完整本機快照](checkpoints/2026-11-23-225658-agriculture-full-local-pass.json)。

**v0.10農牧生活完整本機驗收已通過；工程提交d6c5c894已保存，下一步發布main與核正式網站。**

- 十作物與雞／鴨／羊／牛／豬、真實飼料／繁殖／產出、市集／商隊、NPC照料、玩家操作、搬遷與舊存檔完成。十五份ChatGPT原PNG接受；原109維持，124清單／895來源格／232ready全過。原稿由原ChatGPT保留，未搬工程。
- 11支JS單元、8支Node整合、2組Python共7案例及7支真Chrome全數通過。124檔／895來源格無略過驗證、232ready／0waiting／0error。新跑三seed10／35／60天，另seed1通過60／90／100／120天；120天3城553人、46牧場258隻，資源／ID／存檔／具名作物與牧場通路不變量通過。長測為Node VM，Chrome為實際流程與短期1000人場景，並非120天Chrome耐久測試。
- [完整結果及21來源hash](validation/agriculture-v010.json)。已通過且hash不變不要重跑；此前入口穿過future footprint的失敗已修正，保留歷史不作通過證據。
- 正式main目前仍1c9b8f513d75c340fbf8b4212a573e805c5a6605。發布必須以d6c5c894為父提交，核完整tree及預期ref再更新；不能合整個舊素材分支。發布後跑AGRICULTURE_BROWSER的GENESIS_TEST_URL真網址，另核完整腳本／PNG／index SHA；保存完成快照再回報commit。
