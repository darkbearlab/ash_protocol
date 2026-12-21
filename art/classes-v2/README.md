# 八職業精靈 v2（2026-12-21，Nano Banana；3.233.0 起遊戲用 64px 版）

使用者 2026-12-21：「用 nano banana 把我們原本的幹員的 sprite 重新產看看」。規格依 [docs/PIXEL_ART.md](../../docs/PIXEL_ART.md) 現行規格（2026-12-21）。

- 產圖：`generate.py`（模型 `gemini-nano-banana-3`，2K、1:1、thinking high）。每張附兩張圖：
  1. 畫布：遊戲現在的 32px 格（`assets/pixel/classes-v1/atlas.png`）放大 64 倍到 2048px，綠底，要它在原地重畫、每個 64px 方塊維持單色；
  2. `art/classes-v1` 的高解析原圖，只當裝備細節參考（倒地圖跟遊戲一樣翻成「被左邊打倒」）。
  - 重裝兵、狂戰士、忍者（`KEEP_SILHOUETTE`）：使用者比較喜歡現在的版本，提示要求輪廓幾乎不動。
  - 提示詞全文：`sources/edit1/prompts.json`；原圖：`sources/edit1/*_00.png`。
- 縮圖：`python art/classes-v2/process.py edit1` → `out/edit1/`（16 張 32×32、`compare.png` 上排現行、下排新版、`report.json`）。
  每 64px 格分四個小格投票、去綠底、轉九階中性灰、清孤立點。只有灰階，所以 image-color-reduce 的分色相群不用做；九階灰本身就是共用色票。
- 16 張裡 11 張照 64px 格畫；狂戰士站姿、死靈法師站姿與倒地、德魯伊倒地、忍者倒地是在格裡畫了半格大的像素，靠小格投票縮回，細節比原圖少、偏暗。重產時 AI Studio 預付額度用完（402），沒有重抽。

## 沒成功的前兩輪（原圖不留，提示詞在 `sources/failed-rounds/`）

- run1：空白 32×32 格線圖（每格 64px）＋原圖。16 張只有 3 張照格子畫，其他畫成 64×64 或不對齊。
- box1：64×64 格線圖（每格 32px），中間 32×32 格畫白框。三張都在框內，但像素約 21px，等於畫成 48 格寬。
- 結論：給空白格線圖不可靠；把現有精靈放大當畫布、要它原地重畫，格子幾乎都能保住。

## 32 / 48 / 64 試產與 64 定案（2026-12-21）

- 使用者：「32、48、64 像素的版本都幫我做一輪試試看」。48、64 以 `out/edit1` 的 32px 新版當畫布（`--size 48|64 --canvas edit1`），原圖在 `sources/px48`、`px64`，縮好的在 `out/px48`、`px64`。`mock.py` 畫手機實際大小（一格 76 實際像素、琥珀塗裝）的比較圖 `out/phone-76.png`。
- 使用者選 64，並說倒地圖和新設計脫節，要重新設計：`--size 64 --redesign-dead px64`，畫布是 px64 的倒地圖（保留格子與倒向），參考圖是 px64 的新站姿，姿勢可以完全重畫 → `sources/dead64`、`out/dead64`（`compare.png`：站姿／舊倒地／新倒地）。忍者第一次超過 131k 輸入 token 上限，站姿參考改成 512px 後重產。
- 使用者看過新倒地圖後：「姿勢還是原版的好，先留著舊版」，但工程師、偵察兵、重裝兵、忍者用同一姿勢重產，裝備細節跟上新版，「要素可以不用硬要補齊」（工程師不留板手）。`--restyle-dead px64`：畫布同上，提示改成保留姿勢與輪廓、只更新裝備 → `sources/restyle64`、`out/restyle64`（`compare.png`：站姿／原姿勢／重產）。工程師第一次幾乎沒變、板手還在（`dead-engineer-take0-wrench.png`），第二次在提示裡明講拿掉板手（`RESTYLE_NOTE`）。dead64 的全新姿勢沒採用，結果留在 `out/dead64`。
- 重裝兵倒地圖左邊那把槍，使用者要求拿掉（2026-12-22）。先試過在 64px 成品上手動切掉，使用者說「那樣切一塊就整個不對了」，改成重產：`RESTYLE_NOTE['bulwark']` 叫它整個不畫槍、補好那側的手臂（`sources/restyle64/dead-bulwark_01.png`；有槍的第一次是 `dead-bulwark-take0-gun.png`）。
- 成品 `out/final64`：px64 的 8 張站姿與 4 張倒地（士兵、德魯伊、死靈法師、狂戰士）＋ restyle64 的 4 張倒地。
- 裝進遊戲：`python art/classes-v2/install.py final64 final64` → `assets/pixel/classes-v2/atlas.png`（256×256，每格 64px），`preview.png` 是兩倍預覽。`tools/install_class_atlas.py`、`pixelize_classes.py`、`normalize_fallen_facing.py` 只處理 classes-v1。
- 原圖：只留成品用到的 `sources/px64`、`sources/restyle64`，存成 1024px（最近鄰縮一半，每個像素仍是整塊，`process.py` 會放回 2048，縮出來的 32 格與 2048 原檔逐像素相同）。edit1、px48、dead64 的 2048 原圖沒放進專案（太大），提示詞在各自的 `prompts.json`，縮好的結果在 `out/`。
