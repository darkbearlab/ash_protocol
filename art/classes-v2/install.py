# 把 v2 64px 八職業裝進遊戲（3.233.0，使用者 2026-12-21「用64的吧」）：
# 站姿取 out/<standing>/、倒地取 out/<dead>/，排成 4×4、每格 64px 的 assets/pixel/classes-v2/atlas.png
# （上兩列站姿、下兩列倒地，順序同 src/class-art.js CLASS_ART_IDS），並畫一張最近鄰兩倍的 preview.png。
# 用法：python art/classes-v2/install.py px64 dead64
import sys, pathlib
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORDER = ['soldier', 'recon', 'engineer', 'druid', 'necromancer', 'bulwark', 'berserker', 'ninja']
CELL = 64

def main():
    standing, dead = sys.argv[1], sys.argv[2]
    atlas = Image.new('RGBA', (4 * CELL, 4 * CELL), (0, 0, 0, 0))
    for i, name in enumerate(ORDER + ['dead-' + c for c in ORDER]):
        img = Image.open(HERE / 'out' / (dead if name.startswith('dead-') else standing) / f'{name}.png').convert('RGBA')
        assert img.size == (CELL, CELL), (name, img.size)
        atlas.paste(img, (i % 4 * CELL, i // 4 * CELL))
    out = ROOT / 'assets' / 'pixel' / 'classes-v2'; out.mkdir(parents=True, exist_ok=True)
    atlas.save(out / 'atlas.png', optimize=True)
    preview = Image.new('RGBA', atlas.size, (38, 41, 47, 255)); preview.alpha_composite(atlas)
    preview.resize((atlas.width * 2, atlas.height * 2), Image.NEAREST).save(HERE / 'preview.png')
    print(out / 'atlas.png')

if __name__ == '__main__':
    main()
