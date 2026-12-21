# 人類敵人站姿 64px（3.233.x，使用者 2026-12-22：「敵人的先做人類的站立的就好」）。
# Nano Banana 3（gemini-nano-banana-3）。和 art/classes-v2 的做法一樣：圖 1 是畫布，把遊戲現在的 32px 格（assets/pixel/atlas.png）
# 放大到 64×64 格、2048px、綠底，叫它原地重畫成有更多細節的 64px 像素圖，保留配色、輪廓和裝備。
# 用法：C:\claude_project\_googleApi\nanoBanana\.venv\Scripts\python.exe art\units-v3\generate.py [名稱 ...] [--tag 名稱]
import base64, io, sys, time, pathlib, json, concurrent.futures as cf
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ATLAS = ROOT / 'assets' / 'pixel' / 'atlas.png'
MODEL = 'gemini-nano-banana-3'
# atlas order (src/enemy-visuals.js SPRITE_NAMES); only the human enemies
ATLAS_ORDER = ['player','rifleman','raider','sniper','brute','drone','warden','boss','crawler','bomber','cover','barrel','med','ammo','grenade','terminal','civilian','spitter','designator','gunline','arsonist','burnline','hive_beast','hive_matriarch','dog','fodder','brood','giant_bug','turret','munition','bomber_bot','heavy_flamer','enforcer','squad_leader','gunner','rifleman_infected','raider_infected','pet','rifleman_armored','raider_armored']
HUMANS = ['rifleman','raider','sniper','brute','warden','designator','gunline','arsonist','burnline','fodder','heavy_flamer','enforcer','squad_leader','gunner','rifleman_infected','raider_infected','rifleman_armored','raider_armored']
NOTE = {
    'rifleman_infected': 'an infected soldier: keep the sickly, diseased look of the skin and gear. ',
    'raider_infected': 'an infected raider: keep the sickly, diseased look of the skin and gear. ',
    'brute': 'a hulking heavy-armour trooper: keep him much broader and heavier than the others. ',
    'fodder': 'a ragged, poorly equipped conscript: keep him thin and shabby. ',
    'heavy_flamer': 'a heavy flamethrower trooper with a large fuel tank on his back: keep the tank and the flamer readable. ',
}
N, SIZE = 64, 2048
# --finer (first round: 4 of 18 kept the canvas's 2x2 blocks and came back almost unchanged): say so outright
FINER = '--finer' in sys.argv

def cell(name):
    i = ATLAS_ORDER.index(name)
    return Image.open(ATLAS).convert('RGBA').crop((i % 4 * 32, i // 4 * 32, i % 4 * 32 + 32, i // 4 * 32 + 32))

def canvas(name):
    im = cell(name); bg = Image.new('RGBA', im.size, (0, 255, 0, 255)); bg.alpha_composite(im)
    out = io.BytesIO(); bg.convert('RGB').resize((N, N), Image.NEAREST).resize((SIZE, SIZE), Image.NEAREST).save(out, 'PNG'); return out.getvalue()

def prompt(name):
    block = SIZE // N
    return (
        f"Image 1 is a low-resolution pixel-art enemy soldier sprite for a top-down tactical game, enlarged onto a {N}x{N} grid of {block}-pixel blocks on flat pure green. "
        f"Repaint it in place as a {N}x{N} pixel-art sprite of the SAME character with more detail: every art pixel is one solid {block}x{block} block on this {N}x{N} grid "
        "(no block split, nothing drawn between blocks, same image size and position). "
        "Keep the same character, pose, facing, silhouette, proportions, weapon and its placement, and the SAME colour scheme (same hues for the uniform, armour, skin and gear). "
        "Use the extra resolution for real detail (armour plates, straps, pouches, the weapon's parts, the face, mask or visor) but keep it chunky pixel art for a small game unit: "
        "a bold continuous near-black outline 1 block thick, large clear shapes with clear light and dark planes, no single-pixel noise, no muddy shading. "
        f"{NOTE.get(name, '')}"
        + (f"Image 1 was enlarged from 32x32, so its shapes come in 2x2 blocks of the {N}x{N} grid: do NOT keep those 2x2 blocks; redraw every part "
           f"at the full {N}x{N} resolution, with single-block lines and real new detail, as if drawn natively at {N}x{N}. " if FINER else "")
        + 
        "Overhead three-quarter top-down view facing the viewer, standing. No anti-aliasing, no gradients, no dithering, no glow, no shadow, no text. "
        "Keep the flat pure green (#00FF00) background everywhere outside the character."
    )

def run(client, name, out_dir):
    t = time.time()
    inp = [{"type": "image", "mime_type": "image/png", "data": base64.b64encode(canvas(name)).decode()}, {"type": "text", "text": prompt(name)}]
    r = client.interactions.create(model=MODEL, input=inp,
                                   response_format={"type": "image", "aspect_ratio": "1:1", "mime_type": "image/png", "image_size": "2K"},
                                   generation_config={"thinking_level": "high"})
    ims = [base64.b64decode(b.data) for s in r.steps if s.type == "model_output" for b in s.content if b.type == "image"]
    for k, b in enumerate(ims):
        (out_dir / f'{name}_{k:02d}.png').write_bytes(b)
    return name, len(ims), int(time.time() - t)

def main():
    tag = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--tag'), time.strftime('%Y%m%d_%H%M%S'))
    names = [a for a in sys.argv[1:] if not a.startswith('--') and a != tag] or HUMANS
    out_dir = HERE / 'sources' / tag; out_dir.mkdir(parents=True, exist_ok=True)
    log = out_dir / 'prompts.json'; prompts = json.loads(log.read_text(encoding='utf-8')) if log.exists() else {}
    prompts.update({n: prompt(n) for n in names}); log.write_text(json.dumps(prompts, ensure_ascii=False, indent=1), encoding='utf-8')
    sys.path.insert(0, r"C:\claude_project\_googleApi\tts")  # here, so process.py can import the lists without the SDK
    from gemini_tts import load_api_key
    from google import genai
    client = genai.Client(api_key=load_api_key(), http_options={"api_version": "v1beta", "timeout": 600_000})
    with cf.ThreadPoolExecutor(4) as pool:
        for f in cf.as_completed([pool.submit(run, client, n, out_dir) for n in names]):
            try:
                print(*f.result(), flush=True)
            except Exception as e:
                print('FAILED', repr(e)[:300], flush=True)
    print('DONE', out_dir)

if __name__ == '__main__':
    main()
