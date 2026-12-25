"""由角色設定圖裁切去背，輸出 assets/char/*.webp
用法：python3 tools/make_chars.py <Allan> <阿拉蕾> <大魔王> <受稽女> <受稽男>
需要：pip install pillow numpy scipy
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "char")
A, R, D, F, M = [Image.open(p).convert("RGB") for p in sys.argv[1:6]]


def SH(im, xy):
    return im.getpixel(xy)


def cut(im, box, name, h, tol=26, frame=0, keep=1, holes=(), shadow=None):
    """裁切 box，從邊緣把相近底色填成透明，只保留最大（keep 個）物件。"""
    im = im.crop(box)
    a = np.asarray(im).astype(int)
    if frame:
        a = a[frame:-frame or None, frame:-frame or None]
    # 底色取四角附近中位數
    edge = np.concatenate([a[:6].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    near = np.abs(a - bg).max(axis=2) < tol
    if shadow is not None:  # 腳下陰影也視為底色
        near |= np.abs(a - np.array(shadow)).max(axis=2) < 14
    lab, n = nd.label(near)
    # 上、左、右邊緣相連的底色都算背景；另含較大的封閉底色（手臂與身體間的空隙）
    ids = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
    if name.endswith(("full", "devil", "auditee-f", "auditee-m")):
        ids |= set(np.unique(lab[-1])) - {0}
    fg = ~np.isin(lab, list(ids))
    l2, n2 = nd.label(fg)
    size = nd.sum(fg, l2, range(1, n2 + 1))
    top = np.argsort(size)[::-1][:keep] + 1
    fg = np.isin(l2, top)
    ys, xs = np.where(fg)
    for fx, fy in holes:  # 手臂圍住的空隙：以人物外框的相對座標指定
        y, x = int(ys.min() + fy * np.ptp(ys)), int(xs.min() + fx * np.ptp(xs))
        assert lab[y, x], name + " 空隙座標不在底色上"
        fg &= lab != lab[y, x]
    al = Image.fromarray((nd.binary_erosion(fg, iterations=1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.fromarray(a.astype("uint8")).convert("RGBA"); out.putalpha(al)
    out = out.crop(al.getbbox())
    if out.height > h:
        out = out.resize((round(out.width * h / out.height), h), Image.LANCZOS)
    out.save(os.path.join(OUT, name + ".webp"), quality=88, method=6)
    print(name, out.size)


os.makedirs(OUT, exist_ok=True)
cut(A, (60, 78, 768, 1470), "allan-full", 900)
cols = [(760, 1025), (1070, 1335), (1375, 1645), (1636, 1975)]
for (x0, x1), nm in zip(cols, ["smile", "laugh", "think", "confused"]):
    cut(A, (x0, 790, x1, 1124), "allan-" + nm, 340, holes=[(0.26, 0.40)] if nm == "confused" else ())
cols = [(760, 1025), (1040, 1335), (1380, 1645), (1700, 1965)]
for (x0, x1), nm in zip(cols, ["surprised", "point", "wink", "worried"]):
    cut(A, (x0, 1132, x1, 1470), "allan-" + nm, 340)
cut(R, (95, 78, 415, 742), "arale-full", 800)
xs = [(50, 413), (436, 799), (821, 1184), (1208, 1571), (1593, 1956)]
for y0, y1, names in [(805, 1116, ["happy", "laugh", "think", "surprised", "confused"]), (1141, 1452, ["talk", "explain", "sad", "thumb", "fight"])]:
    for (x0, x1), nm in zip(xs, names):
        cut(R, (x0 + 3, y0 + 3, x1 - 3, y1 - 1), "arale-" + nm, 310, keep=2 if nm == "confused" else 1, holes=[(0.24, 0.76)] if nm == "fight" else ())
cut(D, (240, 310, 1290, 1690), "devil", 800, tol=22, shadow=SH(D, (520, 1640)))
cut(F, (260, 220, 1140, 1690), "auditee-f", 800, tol=20, shadow=SH(F, (540, 1640)))
cut(M, (350, 270, 1130, 1690), "auditee-m", 800, tol=20, shadow=SH(M, (500, 1640)))
