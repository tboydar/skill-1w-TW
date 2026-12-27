# skill-1w-TW

[![CI](https://github.com/tboydar/skill-1w-TW/actions/workflows/ci.yml/badge.svg)](https://github.com/tboydar/skill-1w-TW/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/tboydar/skill-1w-TW/actions/workflows/pages.yml/badge.svg)](https://github.com/tboydar/skill-1w-TW/actions/workflows/pages.yml)

台灣在地化的 Agent Skills 索引與精選庫。目標：索引一萬筆有授權依據的技能指標，精選百級可信任、可驗收、適合台灣場景的技能。

線上索引（瀏覽器端語意搜尋）：<https://tboydar.github.io/skill-1w-TW/>

## 為什麼

SKILL.md 已是開放標準（agentskills.io），生態已有百萬級技能。數量不再稀缺，稀缺的是發現、授權、安全與在地化。skill-1w-TW 做三件事：

1. **索引層** `index/`：只放 metadata 與來源指標，不複製他人內容。每筆記錄授權、語言、在地化標籤、安全狀態與最後驗證日。
2. **精選層** `skills/`：自有或授權允許改作的技能，轉換成台灣場景（繁體中文、LINE、台灣法規與商業慣例），每項附驗收案例。
3. **驗證管線** `scripts/`：格式、授權、危險模式、去重與連結存活檢查。

## 安裝精選技能

```bash
npx skills add tboydar/skill-1w-TW --list
npx skills add tboydar/skill-1w-TW -g
```

## 授權原則

- 只索引授權明確的來源（MIT、Apache-2.0 等）；無授權宣告的 repo 只記錄存在，不複製、不改作。
- 改作技能保留原作者與原授權聲明，見 `index/roots.json` 的出處欄位。
- 本 repo 自有內容採 MIT 授權。

## 分類

研究與查證、商業與產品、寫作與翻譯、簡報與影像、行銷與廣告、電商與會員、搜尋與內容、網站與介面、資料與知識、軟體開發、資安監測、AI 協作。

## 本機開發與驗證

需求：Bun 1.1+、Python 3.10+（驗證腳本只用標準庫）。

```bash
python3 scripts/validate.py   # 檢查 SKILL.md 格式、危險模式、授權欄位
bun run build                 # 產生 web/dist/index.html 與 search-index.json
bun run serve                 # 預覽 web/dist（bunx serve）
```

CI（`.github/workflows/ci.yml`）在 PR 與 push `main` 時執行相同驗證與建置，並檢查輸出索引的維度與向量數量。Pages 由 `.github/workflows/pages.yml` 以 Bun 重新建置 `web/dist` 後部署，不需要手動提交建置產物。

## 授權與信任界線

- 本 repo 自有的索引結構、網站程式與三項精選技能採 MIT；被索引的第三方 repo 仍歸各原作者，各自授權以 `index/roots.json` 為準。
- `roots` 只列有明確授權的來源；`index_only_no_license` 僅記錄存在與注意事項，不複製、不改作其內容。
- `scripts/validate.py` 目前做自動格式與危險模式掃描，不等於完整人工安全審查；收錄標準與分級見 `docs/curation.md`。發現問題請開 issue，勿在公開 issue 貼上任何金鑰或敏感資料。

## 狀態

2026-12-21 建立。第一批：授權根基盤點（`index/roots.json`，12 個有授權來源＋2 個僅索引）與三項台灣精選技能；靜態索引站可透過 GitHub Pages 瀏覽。維護節奏與收錄標準見 `docs/curation.md`。
