# 八職業 v2：把 Nano Banana 的 2048px 原圖（N×N 格，預設 32）縮回 N×N 中性灰精靈（docs/PIXEL_ART.md 現行規格）。
# 1. 原圖 32×32 格、每格 64px（box1 那輪是 64×64 格取中間 32×32）。每格再分四個 32px 小格各取中位數：至少兩個小格有畫就算有畫，
#    顏色取有畫小格的中位數；一半是外框就用外框色（有些原圖在格裡畫了半格大的像素，這樣細的刀不會消失）。
#    同時記下「格內有多少像素和中位數相近」，太低表示沒照格子畫，報告裡會標出來。
# 2. 純綠底（G 高、R/B 低）或殘留的白框 → 透明（灰階只到 239，沒有純白）；其他格不透明（硬邊）。
# 3. 轉灰：Rec.601 明度，貼到最近的九階灰（和 v1 同一組 GRAY），只有灰階，所以不需要分色相群（image-color-reduce 的
#    分群規則處理的是彩色混在一起的情況）；再把孤立的單格（四鄰都不同色、面積 1）改成四鄰多數色。
# 用法：python art/classes-v2/process.py <sources 下的資料夾名> [--size 32|48|64]；同一張有好幾次產出時取最貼格子的那張；輸出到 art/classes-v2/out/<同名>/，含比較圖。
import sys, json, pathlib, statistics
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORDER = ['soldier', 'recon', 'engineer', 'druid', 'necromancer', 'bulwark', 'berserker', 'ninja']
GRAY = [16, 33, 58, 82, 115, 148, 181, 214, 239]
N = int(next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--size'), 32))  # art pixels per side
CELL = 2048 / N  # source block size; 42.67 at 48, so block positions are fractional
def is_green(r, g, b):
    return g > 170 and r < 120 and b < 120 and g - max(r, b) > 80

def background(r, g, b):  # green, or the box's white/grid left in
    return is_green(r, g, b) or min(r, g, b) > 235

def snap(src):
    im = Image.open(src).convert('RGB')
    if im.size != (2048, 2048):
        im = im.resize((2048, 2048), Image.NEAREST)
    px = im.load(); out = Image.new('RGBA', (N, N), (0, 0, 0, 0)); o = out.load(); fits = []
    for cy in range(N):
        for cx in range(N):
            # four sub-cells per block: some sources draw half-size pixels inside the grid, where one block median would
            # drop thin parts (the katana) into the background
            subs, block = [], []
            for sy in (0, 1):
                for sx in (0, 1):
                    x0, y0 = (cx + sx / 2) * CELL, (cy + sy / 2) * CELL
                    m = CELL / 2; st = max(1, int(m / 8))
                    ss = [px[int(x0 + x), int(y0 + y)] for y in range(int(m * .2), int(m * .8), st) for x in range(int(m * .2), int(m * .8), st)]
                    block += ss; subs.append(tuple(int(statistics.median(c[k] for c in ss)) for k in range(3)))
            med = tuple(int(statistics.median(c[k] for c in block)) for k in range(3))
            fits.append(sum(1 for c in block if max(abs(c[k] - med[k]) for k in range(3)) <= 16) / len(block))
            drawn = [c for c in subs if not background(*c)]
            if len(drawn) < 2:
                continue
            lum = statistics.median(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] for c in drawn)
            if sum(1 for c in drawn if max(c) < 40) >= 2:
                lum = min(lum, 16)  # keep the outline when half the block is outline
            v = min(GRAY, key=lambda gv: abs(gv - lum))
            o[cx, cy] = (v, v, v, 255)
    # lone cells: a single drawn pixel whose four neighbours all differ from it takes their most common value
    for _ in range(1):
        snapshot = out.copy().load()
        for y in range(N):
            for x in range(N):
                me = snapshot[x, y]
                if me[3] == 0:
                    continue
                nb = [snapshot[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < N and 0 <= y + dy < N]
                if nb and all(n != me for n in nb):
                    best = max(set(nb), key=nb.count)
                    if nb.count(best) >= 3:
                        o[x, y] = best
    return out, sum(fits) / len(fits)

def sheet(rows, path, labels, view=192):
    pad = 8; W = len(rows[0]) * (view + pad) + pad + 70; H = len(rows) * (view + pad) + pad
    S = Image.new('RGB', (W, H), (38, 41, 47)); d = ImageDraw.Draw(S)
    for r, row in enumerate(rows):
        d.text((6, pad + r * (view + pad) + view // 2 - 6), labels[r], fill=(220, 220, 220))
        for c, img in enumerate(row):
            x, y = 70 + pad + c * (view + pad), pad + r * (view + pad)
            for yy in range(0, view, 24):
                for xx in range(0, view, 24):
                    d.rectangle([x + xx, y + yy, x + xx + 23, y + yy + 23], fill=(52, 56, 63) if (xx // 24 + yy // 24) % 2 else (64, 68, 76))
            if img is not None:
                big = img.resize((view, view), Image.NEAREST); S.paste(big, (x, y), big)
    S.save(path)

def main():
    tag = [a for a in sys.argv[1:] if not a.startswith('--') and a != str(N)][0]
    src_dir, out_dir = HERE / 'sources' / tag, HERE / 'out' / tag; out_dir.mkdir(parents=True, exist_ok=True)
    current = Image.open(ROOT / 'assets' / 'pixel' / 'classes-v1' / 'atlas.png').convert('RGBA')
    cur = lambda i: current.crop((i % 4 * 32, i // 4 * 32, i % 4 * 32 + 32, i // 4 * 32 + 32))
    report, new = {}, {}
    for dead in (False, True):
        for c in ORDER:
            name = ('dead-' if dead else '') + c
            files = sorted(src_dir.glob(f'{name}_*.png'))
            if not files:
                continue
            # several takes of one sprite: keep the one that kept to the grid best
            (img, fit), src = max(((snap(f), f) for f in files), key=lambda t: t[0][1])
            img.save(out_dir / f'{name}.png'); new[name] = img
            report[name] = {'source': src.name, 'takes': len(files), 'grid_fit': round(fit, 3), 'colors': sum(1 for _, p in img.getcolors() if p[3])}
    rows = [[cur(i) for i in range(8)], [new.get(c) for c in ORDER], [cur(8 + i) for i in range(8)], [new.get('dead-' + c) for c in ORDER]]
    sheet(rows, out_dir / 'compare.png', ['v1 now', 'v2 new', 'v1 dead', 'v2 dead'])
    (out_dir / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf-8')
    for k, v in report.items():
        print(k, v)

if __name__ == '__main__':
    main()
