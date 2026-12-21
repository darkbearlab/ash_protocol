# 3.233.1 (user, 2026-12-22): 「重裝的倒地圖左邊有把槍 那個拿掉」. A hand edit on the processed 64px sprite: clear the gun
# lying at the left edge (x 0-9, y 24-50) and close the arm's outline at x 10, the dark column that separated gun and arm.
# Run after process.py restyle64; writes out/restyle64/dead-bulwark.png and out/final64/dead-bulwark.png.
import pathlib
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
OUTLINE = (16, 16, 16, 255)
src = HERE / 'out' / 'restyle64' / 'dead-bulwark.png'
im = Image.open(src).convert('RGBA'); px = im.load()
for y in range(24, 51):
    for x in range(0, 10):
        px[x, y] = (0, 0, 0, 0)
    if px[10, y][3]:
        px[10, y] = OUTLINE
for path in (src, HERE / 'out' / 'final64' / 'dead-bulwark.png'):
    im.save(path)
print('ok')
