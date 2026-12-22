# 單位站姿 64px（3.234.0 人類敵人、3.235.0 其餘單位，Nano Banana）

使用者 2026-12-22：「敵人的先做人類的站立的就好」。18 種人類敵人（`src/enemy-visuals.js` 的 `UNIT_SPRITES_64`；沒有包含 player 舊圖、平民和外型像怪物的 boss）。

- 產圖：`generate.py`。畫布是遊戲現在的 32px 格（`assets/pixel/atlas.png`）放大到 64×64 格、2048px、綠底，要它原地重畫成 64px，配色、輪廓、武器照舊。提示詞在 `sources/h64/prompts.json`。
- 第一輪 18 張裡狙擊手、縱火兵、標定兵、小隊長保留了畫布的 2×2 方塊，幾乎沒變；加 `--finer`（明講不要保留 2×2 方塊）重產，成為 `_01`（處理時取編號最大的那張）。
- 縮圖：`python art/units-v3/process.py h64` → `out/h64/`（18 張 64×64、`compare-1.png`／`compare-2.png` 上排現行、下排新版、`report.json`）。每格四小格投票，之後照 image-color-reduce 的規則先分群再減色（OKLab；無彩群只看明度、其他每 30° 色相一箱；保底色數、面積平方根分配、群內 k-means），每張約 30 色。
- 裝進遊戲：`python art/units-v3/install.py h64` → `assets/pixel/units-v3/atlas.png`（4 欄、每格 64px），`preview.png` 是兩倍預覽。
- 原圖存成 1024px（最近鄰縮一半，縮出來的結果與 2048 原檔逐像素相同）。

## 3.235.0：蟲族、狗、無人機等

- 使用者：「蟲族、狗、無人機等的也更新」。`generate.py` 的 `OTHERS`（14 種：無人機、頭目、爬行者、自爆蟲、吐酸蟲、蟲巢獸、蟲母、軍犬、幼蟲、巨蟲、砲台、自爆無人機、炸彈機器人、寵物）接在 18 種人類後面（`ALL` = `UNIT_SPRITES_64`），提示詞把士兵換成生物或機械（`SUBJECT`），一開始就加 `--finer`。
- 炸彈機器人第一次幾乎沒變，重產一次（`bomber_bot_01.png`）。比較圖 `out/h64/compare-1.png`、`compare-2.png`（16 張一張）。
- 沒做的：平民（`civilian`）、舊的玩家圖（`player`，遊戲已改用職業圖）。
- 使用者看過後：「定點炮台重設計」「那是灰色的狗 變成猩猩了」。`generate.py` 的 `REDESIGN` 讓這兩種只沿用畫布的顏色與大小，提示詞說明要畫什麼（取代「保持原輪廓」那句）。砲台光靠提示詞還是會保留三腳架，所以 `CLEAR_BELOW` 把畫布上第 20 列以下（腳）清成綠底再重畫，第三次成功。被淘汰的幾張只留提示詞在 `prompts.json`。
