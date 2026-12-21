# 八職業 v2 候選（2026-12-21，使用者：「用 nano banana 把我們原本的幹員的 sprite 重新產看看」）。
# Nano Banana 3（gemini-nano-banana-3）。第三輪做法：圖 1 就是畫布，把遊戲現在的 32px 格放大 64 倍（2048px、綠底），
# 叫它在原地重畫、保持 64px 方塊格；圖 2 是 art/classes-v1 的高解析原圖，只提供裝備細節。
# 前兩輪（sources/run1、box1）給空白格線圖，大多沒照格子畫，紀錄在 README。
# 使用者 2026-12-21：重裝兵、狂戰士、忍者比較喜歡現在的版本，輪廓幾乎不改（KEEP_SILHOUETTE）。
# 背景是純綠（#00FF00），之後在 process.py 去背、縮回 32 格、轉中性灰。
# 用法（nanoBanana 的 venv，有 google-genai 與 Pillow）：
#   C:\claude_project\_googleApi\nanoBanana\.venv\Scripts\python.exe art\classes-v2\generate.py [職業 ...] [--dead-only|--standing-only] [--tag 名稱] [--size 32|48|64] [--canvas out 資料夾]
import base64, io, sys, time, pathlib, json, concurrent.futures as cf
sys.path.insert(0, r"C:\claude_project\_googleApi\tts")
from gemini_tts import load_api_key
from google import genai
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORDER = ['soldier', 'recon', 'engineer', 'druid', 'necromancer', 'bulwark', 'berserker', 'ninja']
MODEL = 'gemini-nano-banana-3'

LOOK = {
    'soldier': 'a compact helmeted armored rifle marine: full combat helmet with a visor, chest armor, shoulder pads, holding an assault rifle across the body',
    'recon': 'a lighter armored scout: slimmer than the soldier, light helmet with night-vision goggles, light vest, a compact carbine held ready',
    'engineer': 'a helmeted combat engineer: bulky utility backpack with tools and a small antenna, tool belt, a compact gun',
    'druid': 'a modern tactical soldier with a short rugged mantle over the tactical vest, an animal-tooth amulet, carrying a firearm (no fantasy robe, no staff)',
    'necromancer': 'a modern tactical soldier wearing a hood over military body armor and a skull-like respirator mask, carrying a firearm (no long robe, no staff)',
    'bulwark': 'a marine encased in layered heavy blast armor with HUGE separate armored exoskeleton arms hanging down both sides; the widest, heaviest silhouette of all',
    'berserker': 'a broad muscular armored berserker, thick bare arms, compact helmet; one long two-handed axe resting on his right shoulder, right hand gripping the shaft at chest height, the big single axe head above and outside the right shoulder; left hand a clenched fist',
    'ninja': 'a slim high-tech ninja operative: sleek sealed helmet with a narrow horizontal visor slit, form-fitting armored stealth suit with segmented plates (no scarf, no loose cloth); a katana sheathed on the LEFT hip, right hand resting on the handle across the waist, calm upright stance',
}

COMMON = (
    "Top-down tactical game sprite, overhead three-quarter view facing down toward the viewer, chunky SNES-era pixel art proportions, "
    "full body visible including the top of the helmet. GRAYSCALE ONLY: about 9 shades of neutral gray from near black to light gray, no colored pixels at all, "
    "high contrast, near-black recesses, a bold 1-pixel near-black outline around the whole figure. No anti-aliasing, no gradients, no dithering, no glow. "
    "Background: flat pure green (#00FF00) everywhere outside the figure, no floor, no shadow, no text."
)

# The reference: this character's ORIGINAL high-resolution source art (art/classes-v1), which still shows the gear the
# 32px cell lost. The source atlas is a 4×4 sheet (row 1-2 standing, 3-4 fallen) on a baked checkerboard; the berserker
# and ninja use their v3 sources (README 3.48.3). The six fallen poses flipped in 3.176.0 are mirrored the same way, so
# every reference falls as the game's art does (knocked down from the left).
SRC = ROOT / 'art' / 'classes-v1'
ATLAS = ROOT / 'assets' / 'pixel' / 'classes-v1' / 'atlas.png'
# User 2026-12-21: for these three the current in-game sprite is preferred over its source art; their outline barely moves.
KEEP_SILHOUETTE = {'bulwark', 'berserker', 'ninja'}
# Round 3 (after runs run1/box1, where a blank grid was mostly ignored: 3 of 16 kept to 64px cells, the boxed 32px grid
# came back at ~21px pixels): image 1 IS the canvas, the current 32px sprite enlarged x64 to 2048 on green, and the
# model repaints it in place, which keeps the block grid. Image 2 is the source art for details.
FLIPPED = {'soldier', 'recon', 'engineer', 'druid', 'necromancer', 'bulwark'}
def ref_cell(character, dead):
    if character in ('berserker', 'ninja'):
        if dead:
            im = Image.open(SRC / 'source-melee-dead-v3.png').convert('RGBA'); w, h = im.size
            im = im.crop((0, 0, 784, h) if character == 'berserker' else (784, 0, w, h))
        elif character == 'berserker':
            im = Image.open(SRC / 'source-berserker-v3.png').convert('RGBA'); im = im.crop((0, 0, 732, im.size[1]))
        else:
            im = Image.open(SRC / 'source-ninja-v3.png').convert('RGBA')
        bg = Image.new('RGBA', im.size, (0, 255, 0, 255)); bg.alpha_composite(im); im = bg
    else:
        # Hand-reviewed cell borders from tools/pixelize_classes.py (the generated feet cross the nominal quarter rows).
        rows, cols = [0, 345, 695, 960, 1254], [[0, 313, 627, 940, 1254], [0, 312, 635, 973, 1254], [0, 313, 627, 940, 1254], [0, 290, 637, 950, 1254]]
        i = ORDER.index(character) + (8 if dead else 0); r, k = i // 4, i % 4
        im = Image.open(SRC / 'source-atlas.png').convert('RGBA').crop((cols[r][k], rows[r], cols[r][k + 1], rows[r + 1]))
    if dead and character in FLIPPED:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.convert('RGB'); im.thumbnail((768, 768), Image.NEAREST)
    out = io.BytesIO(); im.save(out, 'PNG'); return out.getvalue()

# --size N (2026-12-21, user: try 32, 48 and 64): the canvas is a 32px sprite (by default the current game cell, or with
# --canvas <out folder> the v2 result) enlarged to N x N, then to 2048px, so each art pixel is a 2048/N block.
SIZE = int(next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--size'), 32))
CANVAS = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--canvas'), None)
def canvas(character, dead):
    name = ('dead-' if dead else '') + character
    if CANVAS or REDESIGN:
        im = Image.open(HERE / 'out' / (REDESIGN or CANVAS) / f'{name}.png').convert('RGBA')
    else:
        i = ORDER.index(character) + (8 if dead else 0)
        im = Image.open(ATLAS).convert('RGBA').crop((i % 4 * 32, i // 4 * 32, i % 4 * 32 + 32, i // 4 * 32 + 32))
    bg = Image.new('RGBA', im.size, (0, 255, 0, 255)); bg.alpha_composite(im)
    out = io.BytesIO(); bg.convert('RGB').resize((SIZE, SIZE), Image.NEAREST).resize((2048, 2048), Image.NEAREST).save(out, 'PNG'); return out.getvalue()

def prompt(character, dead):
    keep = character in KEEP_SILHOUETTE
    n, block = SIZE, round(2048 / SIZE, 1)
    hi = n > 32
    return (
        (f"Image 1 is a 32x32 pixel-art game sprite enlarged so that each art pixel is a solid 64x64 block. Repaint image 1 in place as a better version of the SAME sprite: "
         "keep exactly the same 32x32 block grid (every 64x64 block stays one solid colour, no block split, nothing drawn between blocks, same image size and position), "
         if not hi else
         f"Image 1 is a low-resolution pixel-art game sprite enlarged onto a {n}x{n} grid of {block}-pixel blocks. Repaint it in place as a {n}x{n} pixel-art sprite "
         f"with more detail than image 1: every art pixel is one solid {block}x{block} block on this {n}x{n} grid (no block split, nothing between blocks, "
         "same image size and position). Use the extra resolution for real detail (armour plates, straps, pouches, the weapon's parts, the visor) "
         "but keep it chunky pixel art for a small game unit: bold continuous near-black outline 1 block thick, large clear shapes, no single-pixel noise, ")
        + "keep the flat pure green (#00FF00) background. "
        + ("Keep its silhouette, proportions, pose and weapon placement: the player prefers this sprite, so change the outline only slightly. "
           if keep else
           "Keep its pose, facing, size and position; you may adjust the outline a little where that makes gear or the weapon read better. ")
        + "Improve it: cleaner and more readable shading with clear light and dark planes, a continuous bold near-black outline, "
        "the weapon clearly separated from the arms and body, head, arms and legs reading as separate parts, no muddy noise. "
        "Image 2 is the original concept art of this character (ignore any checkerboard or green behind it); use it only for details of the outfit, gear and weapon. "
        + ("This is the fallen sprite: the body lies on the floor, knocked down from the left; keep that direction. " if dead else "")
        + f"Character: {LOOK[character]}. "
        "GRAYSCALE ONLY: about 9 shades of neutral gray from near black to light gray, no coloured pixels, no anti-aliasing, no gradients, no dithering, no glow, no shadow, no text."
    )

# --redesign-dead <out folder> (2026-12-21, user: the fallen sprites no longer match the new 64px designs, redesign them):
# image 1 is that folder's fallen sprite as the canvas (grid and fall direction), image 2 its new standing sprite, the design
# to follow; the pose may change completely.
REDESIGN = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--redesign-dead'), None)
def standing_ref(character):
    im = Image.open(HERE / 'out' / REDESIGN / f'{character}.png').convert('RGBA')
    bg = Image.new('RGBA', im.size, (0, 255, 0, 255)); bg.alpha_composite(im)
    out = io.BytesIO(); bg.convert('RGB').resize((512, 512), Image.NEAREST).save(out, 'PNG'); return out.getvalue()  # 1024 put the ninja over the 131k input-token limit

def redesign_prompt(character):
    n, block = SIZE, round(2048 / SIZE, 1)
    return (
        f"Image 1 is a {n}x{n} pixel-art game sprite of a fallen soldier, enlarged so each art pixel is a solid {block}x{block} block, on flat pure green. "
        "Image 2 is the NEW standing sprite of the same character; the fallen sprite in image 1 is an older design that no longer matches it. "
        f"Repaint image 1 in place as a NEW fallen sprite of exactly the character in image 2: the same helmet, visor, armour plates, gear, proportions, "
        "shading style, outline weight and level of detail as image 2, and the same weapon, now lying on the floor next to or under the body. "
        "Redesign the pose freely: a dead body lying collapsed on the floor, seen from the same overhead three-quarter top-down view as image 2, "
        "knocked down by a blow from the LEFT so the body was thrown toward the RIGHT (head and upper body toward the right side, as in image 1), "
        "limbs splayed naturally, clearly lying flat and lifeless, not a standing pose rotated. Horizontal shape about "
        f"{round(n * .85)} blocks wide and {round(n * .45)}-{round(n * .55)} blocks tall, centred, fully inside the image. No blood, no gore. "
        f"Every art pixel is one solid block on this {n}x{n} grid (no block split, nothing between blocks); keep the flat pure green (#00FF00) background. "
        f"Character: {LOOK[character]}. "
        "GRAYSCALE ONLY: about 9 shades of neutral gray from near black to light gray, no coloured pixels, no anti-aliasing, no gradients, no dithering, no glow, no shadow, no text."
    )

# --restyle-dead <out folder> (2026-12-21, user: keep the old fallen poses, but redraw engineer, recon, bulwark and ninja in
# the same pose with the gear of the new standing design; nothing has to be added back, the engineer may lose his wrench):
# same two images as --redesign-dead, but the pose and silhouette stay.
RESTYLE = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--restyle-dead'), None)
REDESIGN = REDESIGN or RESTYLE
def restyle_prompt(character):
    n, block = SIZE, round(2048 / SIZE, 1)
    return (
        f"Image 1 is a {n}x{n} pixel-art game sprite of a fallen soldier, enlarged so each art pixel is a solid {block}x{block} block, on flat pure green. "
        "Image 2 is the NEW standing sprite of the same character. Repaint image 1 in place: KEEP its pose, body position, silhouette, size and placement "
        "exactly (the player likes this pose), but redraw the equipment and surface details so they match image 2: the same helmet and visor, "
        "armour plates, straps, pouches, hood or mask, shading style, outline weight and level of detail as image 2. "
        "Do not add parts just to be complete: anything that does not fit the pose or the new design (a tool sticking out, a loose item) may be left out. "
        "Lying flat and lifeless, as in image 1, knocked down from the left. No blood, no gore. "
        f"Every art pixel is one solid block on this {n}x{n} grid (no block split, nothing between blocks); keep the flat pure green (#00FF00) background. "
        + RESTYLE_NOTE.get(character, '')
        + f"Character: {LOOK[character]}. "
        "GRAYSCALE ONLY: about 9 shades of neutral gray from near black to light gray, no coloured pixels, no anti-aliasing, no gradients, no dithering, no glow, no shadow, no text."
    )
# The first engineer take kept the old look and the wrench, so the second one says so outright (user: the wrench may go).
# Bulwark (user 2026-12-22): the gun beside it goes; cutting it out by hand left the body wrong, so it is redrawn.
RESTYLE_NOTE = {'bulwark': "For this bulwark: there is NO gun anywhere; remove the gun lying at the left edge completely and redraw the armoured arm and fist there so the body looks whole. ",
               'engineer': "For this engineer: REMOVE the wrench sticking up from the body entirely, and clearly change the helmet, backpack and vest to the new design of image 2. "}

def run(client, character, dead, out_dir):
    name = ('dead-' if dead else '') + character
    t = time.time()
    inp = [
        {"type": "image", "mime_type": "image/png", "data": base64.b64encode(canvas(character, dead)).decode()},
        {"type": "image", "mime_type": "image/png", "data": base64.b64encode(standing_ref(character) if REDESIGN else ref_cell(character, dead)).decode()},
        {"type": "text", "text": restyle_prompt(character) if RESTYLE else redesign_prompt(character) if REDESIGN else prompt(character, dead)},
    ]
    r = client.interactions.create(model=MODEL, input=inp,
                                   response_format={"type": "image", "aspect_ratio": "1:1", "mime_type": "image/png", "image_size": "2K"},
                                   generation_config={"thinking_level": "high"})
    ims = [base64.b64decode(b.data) for s in r.steps if s.type == "model_output" for b in s.content if b.type == "image"]
    for k, b in enumerate(ims):
        (out_dir / f'{name}_{k:02d}.png').write_bytes(b)
    return name, len(ims), int(time.time() - t)

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    tag = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--tag'), time.strftime('%Y%m%d_%H%M%S'))
    args = [a for a in args if a not in (tag, str(SIZE), CANVAS, REDESIGN, RESTYLE)]
    chars = args or ORDER
    jobs = [(c, d) for c in chars for d in ([True] if '--dead-only' in sys.argv else [False] if '--standing-only' in sys.argv else [False, True])]
    out_dir = HERE / 'sources' / tag; out_dir.mkdir(parents=True, exist_ok=True)
    log = out_dir / 'prompts.json'; prompts = json.loads(log.read_text(encoding='utf-8')) if log.exists() else {}
    prompts.update({('dead-' if d else '') + c: restyle_prompt(c) if RESTYLE else redesign_prompt(c) if REDESIGN else prompt(c, d) for c, d in jobs})
    log.write_text(json.dumps(prompts, ensure_ascii=False, indent=1), encoding='utf-8')
    client = genai.Client(api_key=load_api_key(), http_options={"api_version": "v1beta", "timeout": 600_000})
    with cf.ThreadPoolExecutor(4) as pool:
        futures = [pool.submit(run, client, c, d, out_dir) for c, d in jobs]
        for f in cf.as_completed(futures):
            try:
                print(*f.result(), flush=True)
            except Exception as e:
                print('FAILED', repr(e)[:300], flush=True)
    print('DONE', out_dir)

if __name__ == '__main__':
    main()
