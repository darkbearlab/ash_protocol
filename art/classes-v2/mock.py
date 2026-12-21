# 手機實際大小的比較圖（2026-12-21，使用者：32、48、64 都試一輪）。
# 手機上一格 38 CSS px、devicePixelRatio 上限 2 → 76 實際像素（src/renderer.js resize）；遊戲以最近鄰縮放（imageSmoothingEnabled=false）。
# 每一列：terrain-v1 地板上排八職業，套預設琥珀色塗裝（src/operator-color.js tintPixels 的同一套換算），最右邊放一隻現行 32px 敵人（rifleman）
# 看混用不同解析度的感覺。
# 用法：python art/classes-v2/mock.py 32=edit1 48=px48 64=px64 [--tile 76]
import sys, pathlib
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORDER = ['soldier', 'recon', 'engineer', 'druid', 'necromancer', 'bulwark', 'berserker', 'ninja']
TILE = int(next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--tile'), 76))
AMBER = (0xe8, 0xa1, 0x5c)
LOW, HIGH, SHADE, MID, LIGHT = 16, 181, .22, .45, .55

def tint(im):
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            if not a:
                continue
            t = max(0, min(1, ((r + g + b) / 3 - LOW) / (HIGH - LOW)))
            px[x, y] = tuple(round(c * (SHADE + (1 - SHADE) * t / MID)) if t <= MID else round(c + (255 - c) * LIGHT * (t - MID) / (1 - MID)) for c in AMBER) + (255,)
    return im

def main():
    sets = [a.split('=') for a in sys.argv[1:] if '=' in a]
    floor = Image.open(ROOT / 'assets/pixel/terrain-v1/atlas.png').convert('RGBA').crop((0, 0, 32, 32)).resize((TILE, TILE), Image.NEAREST)
    names = (ROOT / 'src/enemy-visuals.js').read_text(encoding='utf-8')
    enemy = Image.open(ROOT / 'assets/pixel/rifleman.png').convert('RGBA')
    dead_enemy = Image.open(ROOT / 'assets/pixel/dead-rifleman.png').convert('RGBA')
    current = Image.open(ROOT / 'assets/pixel/classes-v1/atlas.png').convert('RGBA')
    cur = lambda i: current.crop((i % 4 * 32, i // 4 * 32, i % 4 * 32 + 32, i // 4 * 32 + 32))
    rows = [('now 32', [cur(i) for i in range(8)], [cur(8 + i) for i in range(8)])]
    for size, folder in sets:
        out = HERE / 'out' / folder
        rows.append((f'v2 {size}', [Image.open(out / f'{c}.png') for c in ORDER], [Image.open(out / f'dead-{c}.png') for c in ORDER]))
    label, cols = 62, 9
    S = Image.new('RGB', (label + cols * TILE, len(rows) * 2 * TILE + len(rows) * 6), (20, 22, 26)); d = ImageDraw.Draw(S)
    for r, (name, stand, dead) in enumerate(rows):
        for k, line in enumerate((stand + [enemy], dead + [dead_enemy])):
            y = r * (2 * TILE + 6) + k * TILE
            if k == 0:
                d.text((6, y + TILE - 6), name, fill=(230, 230, 230))
            for c, img in enumerate(line):
                x = label + c * TILE
                S.paste(floor, (x, y))
                spr = (tint(img) if c < 8 else img.convert('RGBA')).resize((TILE, TILE), Image.NEAREST)
                S.paste(spr, (x, y), spr)
    path = HERE / 'out' / f'phone-{TILE}.png'; S.save(path); print(path)

if __name__ == '__main__':
    main()
