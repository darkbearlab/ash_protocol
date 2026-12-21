# 人類敵人 64px：把 Nano Banana 的 2048px 原圖（64×64 格、每格 32px）縮回 64×64 彩色精靈。
# 1. 每格分四個 16px 小格各取中位數，至少兩個小格不是綠底才算有畫，顏色取有畫小格的中位數（同 art/classes-v2/process.py）。
# 2. 減色照 image-color-reduce skill「先分群再減色」：轉 OKLab；彩度 < 0.03 的是無彩群（只看明度）；其他依色相每 30° 一箱。
#    每群保底 1 色（面積 ≥ 8% 的保底 2 色），其餘名額照面積平方根分配，群內用 OKLab k-means，像素只對到自己群的顏色。
#    總色數預設 32（docs/PIXEL_ART.md 現行規格的建議上限）。最後把四鄰都不同、且四鄰多數一致的孤立點改成那個顏色。
# 3. 外框（明度最低、近黑）不特別處理：它在無彩群裡，自然留下一個近黑色。
# 用法：python art/units-v3/process.py <sources 下的資料夾名> [--colors 32]
import sys, json, math, pathlib, statistics, random
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
N, CELL = 64, 32
COLORS = int(next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--colors'), 32))
sys.path.insert(0, str(HERE))
from generate import ATLAS_ORDER, ALL as HUMANS, ATLAS  # every unit on the 64px atlas

def is_bg(c):
    r, g, b = c
    return g > 170 and r < 120 and b < 120 and g - max(r, b) > 80

def snap(src):
    im = Image.open(src).convert('RGB')
    if im.size != (N * CELL, N * CELL):
        im = im.resize((N * CELL, N * CELL), Image.NEAREST)
    px = im.load(); out = {}
    h = CELL // 2
    for cy in range(N):
        for cx in range(N):
            subs = []
            for sy in (0, 1):
                for sx in (0, 1):
                    x0, y0 = cx * CELL + sx * h, cy * CELL + sy * h
                    ss = [px[x0 + x, y0 + y] for y in range(3, h - 3, 2) for x in range(3, h - 3, 2)]
                    subs.append(tuple(int(statistics.median(c[k] for c in ss)) for k in range(3)))
            drawn = [c for c in subs if not is_bg(c)]
            if len(drawn) >= 2:
                out[cx, cy] = tuple(int(statistics.median(c[k] for c in drawn)) for k in range(3))
    return out

# OKLab (Björn Ottosson)
def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def unlin(c):
    c = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return max(0, min(255, round(c * 255)))
def to_lab(rgb):
    r, g, b = (lin(v) for v in rgb)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)
def to_rgb(lab):
    L, a, b = lab
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3; m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3; s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return (unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s))

def group(lab):
    L, a, b = lab; C = math.hypot(a, b)
    return 'gray' if C < 0.03 else f'h{int((math.degrees(math.atan2(b, a)) % 360) // 30)}'

def kmeans(points, k, seed=1):
    pts = sorted(set(points))
    if len(pts) <= k:
        return pts
    rnd = random.Random(seed)
    cents = [pts[0]]
    while len(cents) < k:  # k-means++ seeding, deterministic
        d = [min(sum((p[i] - c[i]) ** 2 for i in range(3)) for c in cents) for p in points]
        cents.append(points[max(range(len(points)), key=lambda j: d[j] * (1 + rnd.random() * 1e-6))])
    for _ in range(20):
        buckets = [[] for _ in cents]
        for p in points:
            buckets[min(range(len(cents)), key=lambda j: sum((p[i] - cents[j][i]) ** 2 for i in range(3)))].append(p)
        cents = [tuple(sum(p[i] for p in bk) / len(bk) for i in range(3)) if bk else cents[j] for j, bk in enumerate(buckets)]
    return cents

def reduce(pixels, total):
    labs = {xy: to_lab(c) for xy, c in pixels.items()}
    groups = {}
    for xy, lab in labs.items():
        groups.setdefault(group(lab), []).append(xy)
    area = sum(len(v) for v in groups.values())
    quota = {g: 2 if len(v) / area >= .08 else 1 for g, v in groups.items()}
    left = max(0, total - sum(quota.values())); weight = {g: math.sqrt(len(v)) for g, v in groups.items()}; ws = sum(weight.values())
    for g in groups:
        quota[g] += int(left * weight[g] / ws)
    out = {}
    for g, xys in groups.items():
        cents = kmeans([labs[xy] for xy in xys], quota[g])
        for xy in xys:
            lab = labs[xy]
            out[xy] = min(cents, key=lambda c: sum((lab[i] - c[i]) ** 2 for i in range(3)))
    rgb = {xy: to_rgb(c) for xy, c in out.items()}
    # lone pixels
    fixed = dict(rgb)
    for (x, y), c in rgb.items():
        nb = [rgb.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        nb = [n for n in nb if n]
        if len(nb) == 4 and all(n != c for n in nb):
            best = max(set(nb), key=nb.count)
            if nb.count(best) >= 3:
                fixed[x, y] = best
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    for (x, y), c in fixed.items():
        img.putpixel((x, y), c + (255,))
    return img

def sheet(rows, path, labels, view=128):
    pad = 8; W = len(rows[0]) * (view + pad) + pad + 70; H = len(rows) * (view + pad) + pad
    S = Image.new('RGB', (W, H), (38, 41, 47)); d = ImageDraw.Draw(S)
    for r, row in enumerate(rows):
        d.text((6, pad + r * (view + pad) + view // 2 - 6), labels[r], fill=(220, 220, 220))
        for c, img in enumerate(row):
            x, y = 70 + pad + c * (view + pad), pad + r * (view + pad)
            d.rectangle([x, y, x + view - 1, y + view - 1], fill=(52, 56, 63))
            if img is not None:
                big = img.resize((view, view), Image.NEAREST); S.paste(big, (x, y), big)
    S.save(path)

def main():
    tag = [a for a in sys.argv[1:] if not a.startswith('--') and a != str(COLORS)][0]
    src_dir, out_dir = HERE / 'sources' / tag, HERE / 'out' / tag; out_dir.mkdir(parents=True, exist_ok=True)
    atlas = Image.open(ATLAS).convert('RGBA'); report = {}; new = {}
    for name in HUMANS:
        files = sorted(src_dir.glob(f'{name}_[0-9][0-9].png'))  # exact: rifleman_* would also match rifleman_infected
        if not files:
            continue
        img = reduce(snap(files[-1]), COLORS)  # the latest take
        img.save(out_dir / f'{name}.png'); new[name] = img
        report[name] = {'source': files[-1].name, 'colors': sum(1 for _, p in img.getcolors(4096) if p[3])}
        print(name, report[name])
    cur = lambda n: atlas.crop((ATLAS_ORDER.index(n) % 4 * 32, ATLAS_ORDER.index(n) // 4 * 32, ATLAS_ORDER.index(n) % 4 * 32 + 32, ATLAS_ORDER.index(n) // 4 * 32 + 32))
    half = (len(HUMANS) + 1) // 2
    for k, part in enumerate((HUMANS[:half], HUMANS[half:])):
        sheet([[cur(n) for n in part], [new.get(n) for n in part]], out_dir / f'compare-{k + 1}.png', ['now 32', 'new 64'])
    (out_dir / 'report.json').write_text(json.dumps(report, indent=1), encoding='utf-8')

if __name__ == '__main__':
    main()
