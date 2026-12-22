"""Puts our client sites on the screens in the stock photos. Run: python3 tools/screens.py <folder of raw photos>"""
import cv2, numpy as np, sys
R, S, O = sys.argv[1] + "/", "src/shots/", "src/scenes/"

def line(a, b, c, d):
    """where the line a-b crosses the line c-d"""
    a, b, c, d = map(np.float64, (a, b, c, d)); A = np.array([b - a, c - d]).T
    return tuple(a + np.linalg.solve(A, c - a)[0] * (b - a))

def crop(name, ratio, top=0):
    i = cv2.imread(S + name); h = int(i.shape[1] * ratio); return i[top:top + h]

def corners(h, w, r, which="tl tr br bl"):
    m = np.full((h, w), 255, np.uint8)
    if not r: return m
    r = int(r * w); k = np.zeros((r, r), np.uint8); cv2.circle(k, (r, r), r, 255, -1, cv2.LINE_AA)
    if "tl" in which: m[:r, :r] = k
    if "tr" in which: m[:r, -r:] = k[:, ::-1]
    if "bl" in which: m[-r:, :r] = k[::-1]
    if "br" in which: m[-r:, -r:] = k[::-1, ::-1]
    return m

def put(base, shot, quad, r=0, which="tl tr br bl", gain=1.0, glare=0.0, occ=None, soft=.7, warm=(1, 1, 1)):
    H, W = base.shape[:2]; k = 2; h, w = shot.shape[:2]
    # shrink the screenshot first, so small text doesn't shimmer
    big = max(np.linalg.norm(np.subtract(quad[1], quad[0])), np.linalg.norm(np.subtract(quad[2], quad[3]))) * k
    if w > big * 1.15: shot = cv2.resize(shot, (int(big), int(h * big / w)), interpolation=cv2.INTER_AREA); h, w = shot.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(quad) * k)
    warp = cv2.resize(cv2.warpPerspective(shot, M, (W * k, H * k), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), (W, H), interpolation=cv2.INTER_AREA)
    m = cv2.resize(cv2.warpPerspective(corners(h, w, r, which), M, (W * k, H * k), flags=cv2.INTER_LINEAR), (W, H), interpolation=cv2.INTER_AREA)
    m = cv2.GaussianBlur(m, (0, 0), soft)
    if occ is not None: m = cv2.min(m, 255 - occ)
    a = m.astype(np.float32)[..., None] / 255; s = warp.astype(np.float32) * np.float32(warm) * gain
    if glare:  # keep the light that was already falling on the glass
        g = cv2.GaussianBlur(base, (0, 0), 14).astype(np.float32) * glare; s = 255 - (255 - np.clip(s, 0, 255)) * (255 - g) / 255
    return np.clip(base * (1 - a) + s * a, 0, 255).astype(np.uint8)

def grain(i, n=3.2):
    g = np.random.default_rng(4).normal(0, n, i.shape[:2]).astype(np.float32)[..., None]; return np.clip(i + g, 0, 255).astype(np.uint8)

def save(n, i, q=93): cv2.imwrite(O + n + ".jpg", i, [cv2.IMWRITE_JPEG_QUALITY, q])

# a phone in a hand, dark grass behind
b = cv2.imread(R + "1664316006808-c0ac894facc5.jpg")
q = [(710.5, 374), (1182, 372), (1193, 1334), (724, 1340)]
cv2.fillPoly(b, [np.int32([(716, 398), (1180, 396), (1180, 340), (716, 340)])], (9, 9, 9)) if False else None
save("phone-grass", grain(put(b, crop("world-aid-walk-phone.jpg", 963 / 470), q, .115, "br bl", gain=.93)))

# a dark laptop by a window
b = cv2.imread(R + "1515803171005-2d5e90f7b4d3.jpg")
m = np.zeros(b.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32([(1272, 1196), (1368, 1212), (1366, 1240), (1270, 1224)])], 255); b = cv2.inpaint(b, m, 5, cv2.INPAINT_TELEA)
q = [(1010, 404), (1993, 436), (1866, 1274), (884, 1108)]
save("laptop-window", grain(put(b, crop("world-aid-walk-tall.jpg", .66), q, .008, gain=.92, glare=.05), 2.4))

# a cafe table
b = cv2.imread(R + "1484788984921-03950022c9ef.jpg")
save("laptop-cafe", grain(put(b, crop("island-counselling-tall.jpg", .63), [(878, 437), (1838, 438), (1839, 1041), (877, 1041)], .004, gain=.95, glare=.04), 2))

# our desk at night: two screens
b = cv2.imread(R + "1650661926447-9efb2610f64c.jpg")
A, B = [(918, 745), (1443.6, 718), (1446, 1052), (930.5, 1094)], [(1802, 545), (2720, 604), (2720, 1151), (1769, 1031)]
P = 620  # more dark room on the left, for the headline
def desk(n, g1, g2):
    d = put(b, crop("easyreach-tall.jpg", .64), A, gain=g1, warm=(.97, .97, 1)); d = put(d, crop("world-aid-walk-tall.jpg", .5625), B, gain=g2, soft=1.3)
    left = cv2.GaussianBlur(d[:, :P][:, ::-1], (0, 0), 7); d = np.hstack([left, d]); r = np.clip((np.arange(d.shape[1]) - 60) / (P + 260), 0, 1)[None, :, None]
    save(n, cv2.resize(grain((d * (.25 + .75 * r)).astype(np.uint8), 3), (2800, int(d.shape[0] * 2800 / d.shape[1])), interpolation=cv2.INTER_AREA), 88)
desk("desk-night", .8, .84); desk("desk-off", .05, .04)

# a shop counter
b = cv2.imread(R + "1787209516537-a8e66a1b4360.jpg"); f = lambda p: (1000 + p[0] / 1.4, 1160 + p[1] / 1.4)
occ = np.zeros(b.shape[:2], np.uint8)
cv2.fillPoly(occ, [np.int32([f(p) for p in [(811, 388), (815, 376), (828, 368), (850, 361), (885, 345), (925, 320), (965, 300), (1064, 270), (1064, 700), (1010, 560), (950, 395), (915, 398), (880, 406), (845, 411), (824, 406)]])], 255, cv2.LINE_AA)
occ = cv2.GaussianBlur(occ, (0, 0), 1)
save("shop-counter", grain(put(b, crop("easyreach-tall.jpg", .72), [f((91, 75)), f((848, 76)), f((976, 636)), f((187, 687))], .006, gain=.97, occ=occ), 2))

# a phone held over a path
b = cv2.imread(R + "1706097081328-35d159b45eb9.jpg"); L, T, Rr, B = [(768, 1490), (945, 2250)], [(790, 1443), (1100, 1458)], [(1150, 1490), (1351, 2190)], [(985, 2292), (1310, 2259)]
q = [line(*L, *T), line(*T, *Rr), line(*Rr, *B), line(*B, *L)]
save("phone-path", grain(put(b, crop("easyreach-phone.jpg", 2.0), q, .15, gain=.8, glare=.12), 3))
