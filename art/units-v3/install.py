# 人類敵人 64px 站姿裝進遊戲（3.234.0）：out/<資料夾>/ 的 18 張依 src/enemy-visuals.js UNIT_SPRITES_64 的順序排成
# 4 欄、每格 64px 的 assets/pixel/units-v3/atlas.png，另畫一張兩倍預覽 preview.png。
# 用法：python art/units-v3/install.py <out 下的資料夾名>
import sys, pathlib
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from generate import ALL as HUMANS  # every unit, same order as UNIT_SPRITES_64
CELL, COLS = 64, 4

def main():
    folder = HERE / 'out' / sys.argv[1]
    rows = (len(HUMANS) + COLS - 1) // COLS
    atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0))
    for i, name in enumerate(HUMANS):
        img = Image.open(folder / f'{name}.png').convert('RGBA'); assert img.size == (CELL, CELL), name
        atlas.paste(img, (i % COLS * CELL, i // COLS * CELL))
    out = ROOT / 'assets' / 'pixel' / 'units-v3'; out.mkdir(parents=True, exist_ok=True)
    atlas.save(out / 'atlas.png', optimize=True)
    prev = Image.new('RGBA', atlas.size, (38, 41, 47, 255)); prev.alpha_composite(atlas)
    prev.resize((atlas.width * 2, atlas.height * 2), Image.NEAREST).save(HERE / 'preview.png')
    print(out / 'atlas.png', atlas.size)

if __name__ == '__main__':
    main()
