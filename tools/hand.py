"""The hand and phone in the harbour hero: cut out of a stock photo, turned round, with three client sites for the screen."""
import cv2, numpy as np, sys
from PIL import Image, ImageDraw, ImageFont
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2]]
src = open("tools/screens.py").read().split("# a phone in a hand")[0]; exec(src)
b = cv2.imread(R + "1664316006808-c0ac894facc5.jpg"); a = cv2.imread(sys.argv[2], 0)
# daylight: lift the shadows, take the green out
f = (b / 255.0) ** .62 * 1.06; hsv = cv2.cvtColor(np.float32(np.clip(f, 0, 1)), cv2.COLOR_BGR2HSV)
g = f[..., 1] - np.maximum(f[..., 0], f[..., 2]); f[..., 1] -= np.clip(g, 0, 1) * .95
f = np.clip(f * np.float32([.97, .985, 1.05]), 0, 1); b = (f * 255).astype(np.uint8)
b, a = b[:, ::-1].copy(), a[:, ::-1].copy(); W = b.shape[1]; X = lambda p: (W - p[0], p[1])
q = [X((1182, 372)), X((710.5, 374)), X((724, 1340)), X((1193, 1334))]
full = [X((1180, 318)), X((711, 320)), X((724, 1340)), X((1193, 1334))]
cv2.fillPoly(a, [np.int32(full)], 255); x0, y0, x1, y1 = W - 1330, 268, W, 1781
def status(shot, dark):
    """status bar across the top, in the colour of the site under it"""
    h = int(shot.shape[1] * .118); bar = np.full((h, shot.shape[1], 3), shot[6, 40] if not dark else (12, 10, 9), np.uint8)
    im = Image.fromarray(np.vstack([bar, shot])[:, :, ::-1]); d = ImageDraw.Draw(im); w = im.width; c = (255, 255, 255) if dark or bar.mean() < 120 else (20, 20, 24)
    d.text((w * .1, h * .3), "9:41", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(h * .36)), fill=c)
    for i in range(4): d.rectangle((w * .77 + i * w * .013, h * (.6 - i * .07), w * .77 + i * w * .013 + w * .008, h * .66), fill=c)
    d.rounded_rectangle((w * .85, h * .36, w * .915, h * .66), h * .09, outline=c, width=2); d.rectangle((w * .857, h * .42, w * .9, h * .6), fill=c)
    d.rounded_rectangle((w * .3, -h, w * .7, h * .55), h * .3, fill=(8, 8, 9)); return np.array(im)[:, :, ::-1]
for n in ("easyreach", "world-aid-walk", "island-counselling"):
    s = status(crop(n + "-phone.jpg", 963 / 470), False)
    i = put(b, s, full, .11, gain=.97); o = np.dstack([i, a])[y0:y1, x0:x1]
    if n != "easyreach":  # only the screen changes
        m = cv2.warpPerspective(np.full((100, 100), 255, np.uint8), cv2.getPerspectiveTransform(np.float32([[0, 0], [100, 0], [100, 100], [0, 100]]), np.float32(full)), (W, b.shape[0])); o[..., 3] = cv2.dilate(m, np.ones((9, 9)))[y0:y1, x0:x1]
    cv2.imwrite(f"/tmp/hand-{n}.png", o); Image.fromarray(cv2.cvtColor(o, cv2.COLOR_BGRA2RGBA)).save(O + f"hand-{n}.webp", quality=90, method=6)
