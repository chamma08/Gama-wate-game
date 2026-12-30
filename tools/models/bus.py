# The village bus. blender --background --python tools/models/bus.py -- art/models/bus.glb [preview folder]
# Floor, doorways, seats, wheels, lamps and the places of the signs are where js/machines.js has them (BUS and bus()).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
args = sys.argv[sys.argv.index('--')+1:]; clear()
POLE = '#bfc4c7|matte'; PAINT, TRIM, TOP, BOARD, CREAM, STEEL, SEAT = 'paint|paint', 'trim|paint', '#d9d6cb|paint', 'board|matte', '#e4e6df|matte', '#c4c8cb|chrome', 'seat|leather'
BLACK, RUB, IRON, TIN, ALU, FLAT, MAT = '#1a1a1c|matte', '#17171a|leather', '#3a3c3f|matte', '#5d6266|matte', '#a4a9ac|matte', '#0f0f10|matte', '#33363a|matte'
W, H, C = 1.2, 4.12, .26
F = .78; DOOR = [(1.055, 2.005), (-3.755, -2.855)]; ARCH = [(2.62, .54, .44), (-2.25, .54, .44)]
wide = track((.42, 1.185), (.47, 1.198), (.5, 1.2), (.84, 1.212), (1.3, 1.212), (1.38, 1.203), (1.46, 1.2), (2.14, 1.18), (2.44, 1.168), (2.56, 1.135), (2.64, 1.065), (2.70, .93), (2.735, .72), (2.752, .4), (2.758, 0))
lean = track((.42, .02), (.5, 0), (.9, 0), (1.25, .004), (1.38, .012), (2.14, .1), (2.3, .12), (2.5, .155), (2.6, .21), (2.68, .31), (2.73, .48), (2.752, .85), (2.758, 1.3))
back = track((.42, .015), (.5, 0), (1.0, 0), (1.5, .01), (2.1, .05), (2.5, .09), (2.6, .145), (2.68, .26), (2.73, .44), (2.752, .85), (2.758, 1.3))
bow = lambda x: C*(1-math.sqrt(max(0, 1-min(1, abs(x)/W)**8)))

# ---- the outside of the body as one surface. where: 'L' or 'R' (a is z), 'F' or 'B' (a is x)
def S(where, a, y, out=0):
    if out:
        e = .004; p = S(where, a, y); u = S(where, a+e, y)-S(where, a-e, y); v = S(where, a, y+e)-S(where, a, y-e); n = u.cross(v).normalized(); o = Vector((p.x, 0, p.z if where in 'FB' else 0))
        return p+n*(out if n.dot(o) > 0 else -out)
    if where in 'LR':
        z = a
        if a > 2.72: z = a-lean(y)*(a-2.72)/(H-C-2.72)
        if a < -2.72: z = a+back(y)*(-a-2.72)/(H-C-2.72)
        return Vector((wide(y)*(1 if where == 'L' else -1), y, z))
    x = a*wide(y)/W; return Vector((x, y, H-lean(y)-bow(a) if where == 'F' else -H+back(y)+bow(a)))
WIN = (1.46, 2.14); SCREEN = (1.38, 2.14); REAR = (1.54, 2.10); PX = (.03, 1.065); RX = (0, .93)
POST = [-3.79, -2.82, -1.86, -.9, .06, 1.02, 2.04, 2.7, 3.76]; P = .035
side_wins = {'R': [(a+P, b-P) for a, b in zip(POST, POST[1:])], 'L': [(a+P, b-P) for a, b in zip(POST, POST[1:]) if not any(d0 < (a+b)/2 < d1 for d0, d1 in DOOR)]}
def stations():
    must = sorted({-H+C, H-C} | {round(v, 4) for w in side_wins.values() for q in w for v in q} | {v for d in DOOR for v in d} | {c+s*r for c, r, u in ARCH for s in (-1, 1)}); soft = [c+r*cos(i/14*pi) for c, r, u in ARCH for i in range(1, 14)]+[-3.7+i*.2 for i in range(38)]; out = list(must)
    for z in soft:
        if min(abs(z-q) for q in out) > .028: out.append(z)
    return sorted(out)
ZS = stations(); XS = [0, .03, .22, .42, .62, .8, .93, 1.0, 1.065, 1.11, 1.145, 1.172, 1.188, 1.197]
YS = [.42, .445, .47, .5, .6, .72, .84, .98, 1.12, 1.3, 1.36, 1.38, 1.46, 1.54, 1.7, 1.9, 2.1, 2.14, 2.25, 2.35, 2.44, 2.5, 2.55, 2.595, 2.635, 2.67, 2.7, 2.722, 2.74, 2.7505, 2.7565, 2.758]
def shell_of_bus():
    ring = [('L', z) for z in ZS]+[('F', x) for x in reversed(XS)]+[('F', -x) for x in XS[1:]]+[('R', z) for z in reversed(ZS)]+[('B', -x) for x in reversed(XS)]+[('B', x) for x in XS[1:]]
    bm = bmesh.new(); known = {}
    def vert(w, a, y):
        if w in 'LR':
            for c, r, u in ARCH:
                if abs(a-c) < r: y = max(y, u+math.sqrt(r*r-(a-c)**2))
        p = S(w, a, y); k = tuple(round(v, 4) for v in p)
        if k not in known: known[k] = bm.verts.new(V(p))
        return known[k]
    G = [[vert(w, a, y) for y in YS] for w, a in ring]; n = len(ring)
    for i in range(n):
        (w, a), (w2, a2) = ring[i], ring[(i+1) % n]; m = (a+a2)/2 if w == w2 else None
        for j in range(len(YS)-1):
            y = (YS[j]+YS[j+1])/2
            if m is not None:
                if w == 'L' and y < 2.44 and any(p < m < q for p, q in DOOR): continue
                if w in 'LR' and WIN[0] < y < WIN[1] and any(p < m < q for p, q in side_wins[w]): continue
                if w == 'F' and SCREEN[0] < y < SCREEN[1] and PX[0] < abs(m) < PX[1]: continue
                if w == 'B' and REAR[0] < y < REAR[1] and abs(m) < RX[1]: continue
            q = [G[i][j], G[(i+1) % n][j], G[(i+1) % n][j+1], G[i][j+1]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
            if len(q) < 3: continue
            try: f = bm.faces.new(q)
            except ValueError: continue
            f.material_index = 2 if y > 2.62 else 3 if y > 1.46 else 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.calc_center_median().dot(f.normal)*f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    o = obj(bm, [PAINT, TRIM, TOP, PAINT, BOARD, BOARD, CREAM, CREAM]); o.vertex_groups.new(name='keep').add([v.index for v in o.data.vertices if min(abs(v.co.z-1.3), abs(v.co.z-1.36)) < .001 and abs(v.co.y) > H-C-.01], 1, 'REPLACE')
    mod(o, 'SOLIDIFY', thickness=.034, offset=-1, use_even_offset=False, material_offset=4, material_offset_rim=0)
shell_of_bus()
def stripe(): # a band of its own, so that it stays straight in the lighter form
    for a, b in ((-2.855, 1.055), (2.005, H-C), (-H+C, -3.755)): keep.append(sheet([[S('L', a+(b-a)*i/8, y, .0032) for y in (1.3, 1.36)] for i in range(9)], TRIM, out=(0, 1.33, 0)))
    keep.append(sheet([[S('R', -H+C+(H-C)*2*i/20, y, .0032) for y in (1.3, 1.36)] for i in range(21)], TRIM, out=(0, 1.33, 0)))
    for w in 'FB': keep.append(sheet([[S(w, x, y, .0032) for y in (1.3, 1.36)] for x in [-W]+[-v for v in reversed(XS[1:])]+XS+[W]], TRIM, out=(0, 1.33, 0)))
stripe()

# ---- a frame, a gasket or a bead that runs round an opening, on the surface
def loop(a0, a1, y0, y1, r=.05, n=6, k=5):
    L = []
    for cx, cy, t in ((a1-r, y1-r, 0), (a0+r, y1-r, 1), (a0+r, y0+r, 2), (a1-r, y0+r, 3)):
        arc = [(cx+r*cos((t+i/k)*pi/2), cy+r*sin((t+i/k)*pi/2), cos((t+i/k)*pi/2), sin((t+i/k)*pi/2)) for i in range(k+1)]
        if L: p, q = L[-1], arc[0]; L += [tuple(p[h]+(q[h]-p[h])*i/n for h in range(4)) for i in range(1, n)]
        L += arc
    p, q = L[-1], L[0]; return L+[tuple(p[h]+(q[h]-p[h])*i/n for h in range(4)) for i in range(1, n)]
def frame(where, a0, a1, y0, y1, prof, m, r=.05, n=6, k=5):
    # prof: [outwards from the opening, off the surface]
    L = loop(a0, a1, y0, y1, r, n, k); inner = prof[0]
    if inner[1] < -.03: sheet([[S(where, a+na*d, y+ny*d, -.040) for a, y, na, ny in L] for d in (.016, inner[0])], m, closed=True, out=S(where, (a0+a1)/2, (y0+y1)/2, .5)) # the edge seen from inside
    return sheet([[S(where, a+na*d, y+ny*d, o or 1e-4) for a, y, na, ny in L] for d, o in prof], m, closed=True, out=S(where, (a0+a1)/2, (y0+y1)/2, -.5))
glass = []
def pane(where, a0, a1, y0, y1, depth, n=1, k=2):
    sheet([[S(where, a0+(a1-a0)*i/n, y0+(y1-y0)*j/k, -depth) for j in range(k+1)] for i in range(n+1)], 'pane|glass', out=(0, 1.8, 0)); glass.append(parts.pop())
GAP = [.36, 0, .52, 0, .30, .44, 0, .4]
for w, wins in side_wins.items():
    for i, (a, b) in enumerate(wins):
        y0, y1 = WIN; frame(w, a, b, y0, y1, [(-.020, -.040), (-.020, .003), (-.016, .007), (.012, .007), (.016, .003), (.016, -.002)], ALU, .035, 3, 3)
        if b-a < .7 or a > 2.6: # small panes and the driver's window, in one piece with a rubber edge
            pane(w, a+.012, b-.012, y0+.012, y1-.012, .012); continue
        m = (a+b)/2; open_ = GAP[(i*3+(w == 'L')) % 8]*(b-a)/2 # two panes that slide past each other; many stand open for the wind
        for a0, a1, d in ((a+.012, m+.014, .010), (m-.014-open_, b-.012-open_, .024)):
            pane(w, a0, a1, y0+.012, y1-.012, d)
            for q in (a0, a1): c = S(w, q, (y0+y1)/2, -d); box(c, (.009, y1-y0-.03, .024), ALU, .002, 1, rz=(.029 if w == 'L' else -.029))
        c = S(w, m, 1.66, -.03); tube([S(w, a+.004, 1.64, -.028), S(w, b-.004, 1.64, -.028)], .0065, STEEL, 6)
GASK = [(-.030, -.040), (-.030, -.012), (-.030, .006), (-.018, .013), (.010, .013), (.024, .006), (.026, -.003)]
for s in (-1, 1):
    a, b = (PX[0], PX[1]) if s > 0 else (-PX[1], -PX[0]); frame('F', a, b, *SCREEN, GASK, RUB, .075, 10); pane('F', a+.01, b-.01, SCREEN[0]+.01, SCREEN[1]-.01, .006, 10, 2)
    a, b = (.012, RX[1]) if s > 0 else (-RX[1], -.012); frame('B', a, b, *REAR, GASK, RUB, .06, 8); pane('B', a+.01, b-.01, REAR[0]+.01, REAR[1]-.01, .006, 6, 2)

# ---- mouldings, rivets, wheel arches
def bead(where, a0, a1, y, r=.007, m=ALU, n=None, off=.002): tube([S(where, a0+(a1-a0)*i/(n or max(2, int(abs(a1-a0)/.5))), y, off) for i in range((n or max(2, int(abs(a1-a0)/.5)))+1)], r, m, 6)
kerb = [(-2.855, 1.055), (2.005, H-C)]
for y, r, m in ((1.3, .007, ALU), (1.36, .007, ALU)):
    for a, b in kerb: bead('L', a, b, y, r, m)
    bead('L', -H+C, -3.755, y, r, m); bead('R', -H+C, H-C, y, r, m); bead('F', -1.197, 1.197, y, r, m, 24); bead('B', -1.197, 1.197, y, r, m, 24)
for w in 'LR': bead(w, -H+C, H-C, 2.475, .012, '#8a8d8f|matte'); bead(w, -1.66, 1.02 if w == 'L' else 2.02, .52, .013, STEEL)
def rivets(w, zs, ys):
    bm = bmesh.new()
    for z in zs:
        for y in ys:
            if any(math.hypot(z-c, y-u) < r+.03 for c, r, u in ARCH) or (w == 'L' and any(p-.02 < z < q+.02 for p, q in DOOR)): continue
            t = bm.verts.new(V(S(w, z, y, .0042))); q = [bm.verts.new(V(S(w, z+.0085*cos(i*pi/3), y+.0085*sin(i*pi/3), .0002))) for i in range(6)]
            for i in range(6): bm.faces.new((t, q[i], q[(i+1) % 6]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.x*(1 if w == 'L' else -1) < 0: f.normal_flip()
    obj(bm, PAINT)
for w in 'LR':
    rivets(w, [-3.8+i*.12 for i in range(64)], [1.405]); rivets(w, [-3.8+i*.12 for i in range(64)], [.458]); rivets(w, [z for z in (-3.62, -2.9, 1.98, 3.2, 3.55)], [.55+.09*i for i in range(8)])
def arch(s):
    w = 'L' if s > 0 else 'R'
    for c, r, u in ARCH:
        a = [-.02+(pi+.04)*i/26 for i in range(27)]; tube([S(w, c+r*cos(t), u+r*sin(t), .004) for t in a], .014, PAINT, 8)
        A = [-.05+(pi+.1)*i/18 for i in range(19)]; sheet([[(s*x, u+(r-.004)*sin(t), c+(r-.004)*cos(t)) for t in A] for x in (.775, .9, 1.05, 1.18)], BLACK, out=(s, 3, c)); sheet([[(s*.775, u+(r-.004)*k*sin(t), c+(r-.004)*k*cos(t)) for t in A] for k in (.02, 1)], BLACK, out=(0, .7, c))
        box((s*1.0, .24, c-r-.03), (.36, .36, .012), RUB, .003, 1)
mirrored(arch)
# underneath
plate = lambda z0, z1, w: box((0, .43, (z0+z1)/2), (w*2, .012, z1-z0), FLAT, 0)
plate(-H+.12, -2.79, 1.17); plate(-2.79, -1.71, .78); plate(-1.71, 2.08, 1.17); plate(2.08, 3.16, .78); plate(3.16, H-.12, 1.17)
for c, r, u in ARCH: tube([(-.8, .46, c), (.8, .46, c)], .06, IRON, 10); lathe([(0, -.15), (.1, -.14), (.17, -.06), (.17, .06), (.1, .14), (0, .15)], IRON, 14, (0, .44, c), rz=pi/2) if c < 0 else None
tube([(-.45, .38, .8), (-.45, .37, -1.4), (-.5, .33, -2.0)], .032, '#6a5a4c|matte', 8); lathe([(0, -.3), (.1, -.29), (.11, -.2), (.11, .2), (.1, .29), (0, .3)], '#6a5a4c|matte', 14, (-.45, .37, -.5), rx=pi/2)

# ---- the face
def disc(p, r, dirz, ring=STEEL, lens='lamp|light', deep=.03, rx=0):
    f = dict(rx=pi/2*dirz+rx); lathe([(r*.99, -deep), (r*1.18, -deep*.6), (r*1.2, .002), (r*1.12, .012), (r*1.0, .010), (r*.96, 0)], ring, 28, p, **f); lathe([(r*1.0, .001), (r*.86, .010), (r*.6, .017), (r*.3, .021), (0, .022)], lens, 28, p, **f)
def eyes(s):
    c = (s*.80, .735, H-.004); q = [(s*.80+.27*math.copysign(abs(cos(t))**.4, cos(t)), .735+.135*math.copysign(abs(sin(t))**.4, sin(t))) for t in [i/40*2*pi for i in range(40)]]
    zz = lambda x: H-bow(x); sheet([[(c[0]+(x-c[0])*k, c[1]+(y-c[1])*k, zz(c[0]+(x-c[0])*k)+o) for x, y in q] for k, o in ((1.06, -.004), (1.05, .012), (1.0, .018), (.95, .014), (.93, .007), (.8, .008), (.65, .008), (.4, .006), (.001, .006))], [STEEL, BLACK], pick=lambda i, j, c: 0 if i < 3 else 1, closed=True, out=(c[0], c[1], H-1))
    disc((s*.905, .735, H-.012), .082, 1); disc((s*.70, .735, H+.010), .082, 1)
    box((s*1.125, .735, H-.135), (.075, .13, .05), '#e8862a|light', .014, 2, ry=s*.95); box((s*1.118, .735, H-.142), (.095, .155, .045), BLACK, .012, 2, ry=s*.95)
    # mirror on its bent arm, wiper
    m0 = S('L' if s > 0 else 'R', H-.34, 2.3, -.012); m1 = S('L' if s > 0 else 'R', H-.34, 1.43, -.012); tube([m0, (s*1.26, 2.32, H-.05), (s*1.36, 2.24, H+.08), (s*1.36, 1.83, H+.09)], .013, BLACK, 8, soft=14); tube([m1, (s*1.30, 1.42, H-.02), (s*1.36, 1.5, H+.09), (s*1.36, 1.6, H+.09)], .010, BLACK, 8, soft=10)
    box((s*1.36, 1.64, H+.085), (.20, .42, .045), BLACK, .02, 3); box((s*1.36, 1.64, H+.0605), (.172, .385, .004), '#b4c0c6|chrome', .001, 1)
    p = S('F', s*.16, 1.335, .03); e = S('F', s*.66, 1.76, .034); tube([p, S('F', s*.4, 1.545, .05), e], .007, FLAT, 6, soft=8); tube([S('F', s*.36, 1.80, .020), S('F', s*.66, 1.76, .022), S('F', s*.93, 1.70, .022)], .0065, FLAT, 6, soft=10); lathe([(0, 0), (.022, 0), (.020, .022), (0, .026)], FLAT, 12, S('F', s*.16, 1.335, .006), rx=pi/2)
mirrored(eyes)
rz = lambda x: H-bow(x); q = [(.47*math.copysign(abs(cos(t))**.3, cos(t)), .675+.175*math.copysign(abs(sin(t))**.3, sin(t))) for t in [i/48*2*pi for i in range(48)]]
sheet([[(x*k, .675+(y-.675)*(1-(1-k)*2.2 if k > .8 else k), H+o) for x, y in q] for k, o in ((1.03, -.004), (1.025, .016), (1.0, .022), (.98, .018), (.97, .003), (.4, .003), (.001, .003))], [STEEL, FLAT], pick=lambda i, j, c: 0 if i < 3 else 1, closed=True, out=(0, .675, H-1))
for i in range(8): box((0, .55+i*.036, H+.013), (.90, .012, .02), STEEL if i % 2 else ALU, .003, 1, rx=.3)
for x in (-.22, .22): box((x, .675, H+.010), (.014, .30, .02), ALU, .003, 1)
frame('F', -.80, .80, .93, 1.225, [(-.004, .0005), (-.003, .004), (.003, .004), (.004, .0005)], PAINT, .05, 10) # the lid under the screen
def bumper(z, d, y0, y1, m, xs, n=28):
    rows = []; yy = (y0+y1)/2; h = (y1-y0)/2
    for i in range(n+1):
        u = 2*i/n-1; x = math.copysign(1-(1-abs(u))**2.2, u)*xs; b = d*bow(x*W/xs)*1.05; p = [(h, -.09), (h, -.012), (h*.9, .0), (h*.45, .006), (h*.40, .013), (-h*.40, .013), (-h*.45, .006), (-h*.9, .0), (-h, -.012), (-h, -.09)]; rows.append([(x, yy+a, z-b+o*(1 if d > 0 else -1)) for a, o in p])
    cap = lambda r: [(r[0][0], yy, r[4][2]-d*.05)]*len(r)
    return sheet([cap(rows[0])]+rows+[cap(rows[-1])], m, closed=True, out=(0, yy, z-d*.04))
bumper(H+.045, 1, .20, .405, 'bumper|chrome', W+.02, 40); bumper(-H-.05, -1, .27, .43, 'bumper|chrome', W+.01, 40)
box((0, .41, H+.036), (.49, .125, .014), BLACK, .004, 1); box((0, .72, -H-.001), (.46, .22, .012), BLACK, .004, 1); box((0, .85, -H-.02), (.2, .03, .045), BLACK, .008, 1)
box((0, 2.36, H-.120), (1.72, .29, .056), PAINT, .022, 3, rx=-.12); box((0, 2.36, H-.0915), (1.655, .24, .006), FLAT, .002, 1, rx=-.12)
for s in (-1, 1): [box((s*(.97-.0*i), 2.30+i*.085, H-.150-i*.012), (.075, .045, .03), '#e8862a|light', .012, 2, rx=-.12, ry=s*.12) for i in range(2)]

# ---- the back: lamps, ladder, lid
def tail(s):
    z = -H-.008; box((s*.97, .745, z+.004), (.17, .43, .03), BLACK, .02, 3)
    for y, m in ((.87, '#a3170f|light'), (.71, '#e8862a|light')): disc((s*.97, y, z-.012), .056, -1, STEEL, m, .012)
    box((s*.97, .59, z-.014), (.11, .06, .012), '#d8d8d0|light', .006, 2)
    for y in (2.40,): box((s*.98, y, -H+.065), (.09, .04, .03), '#a3170f|light', .012, 2)
mirrored(tail)
frame('B', -.80, .80, .53, .925, [(-.004, .0005), (-.003, .004), (.003, .004), (.004, .0005)], PAINT, .05, 8)
for x in (-.5, .5): tube([(x-.05, .93, -H-.006), (x+.05, .93, -H-.006)], .010, STEEL, 8)
for x in (-.95, -.72): tube([(x, 1.02, -H+.005), (x, 1.04, -H-.045), (x, 1.5, -H-.045), (x, 2.45, -H+.02), (x, 2.70, -H+.17), (x, 2.83, -H+.42), (x, 2.80, -H+.6)], .012, STEEL, 8, soft=22)
for i in range(6): y = 1.12+i*.25; z = -H-.045+(0 if y < 1.5 else (y-1.5)/.95*.065); tube([(-.95, y, z), (-.72, y, z)], .010, STEEL, 8)
# the rack on the roof, two hatches
for s in (-1, 1):
    tube([(s*.95, 2.86, -2.8), (s*.95, 2.86, 1.6)], .014, '#8a8d8f|matte', 8)
    for z in (-2.7, -1.3, .1, 1.5): tube([(s*.95, 2.86, z), (s*.95, 2.69, z)], .010, '#8a8d8f|matte', 6)
for z in (-2.8, 1.6): tube([(-.95, 2.86, z), (.95, 2.86, z)], .014, '#8a8d8f|matte', 8)
for i in range(9): z = -2.6+i*.5; tube([(-.95, 2.80, z), (.95, 2.80, z)], .009, '#8a8d8f|matte', 6)
for z in (2.45, -3.2): box((0, 2.768, z), (.62, .05, .62), TOP, .02, 2)
def ribs():
    for z in [-3.3+i*.75 for i in range(10)]: tube([S('L', z, y, .001) for y in (2.50, 2.60, 2.67, 2.72, 2.745)]+[(0, 2.759, z)]+[S('R', z, y, .001) for y in (2.745, 2.72, 2.67, 2.60, 2.50)], .006, TOP, 6)
ribs()

# ================= inside
def floor(x0, x1, z0, z1): box(((x0+x1)/2, F-.0125, (z0+z1)/2), (x1-x0, .025, z1-z0), MAT, 0)
IN = .79; floor(-IN, .655, -3.95, 3.8)
for a, b in ((-3.85, -2.80), (-1.70, 2.07), (3.17, 3.8)): floor(-1.17, -IN, a, b)
floor(.655, IN, -2.855, 1.055); floor(.655, IN, 2.005, 3.8); floor(IN, 1.17, -1.70, 1.055); floor(IN, 1.17, -2.855, -2.80); floor(IN, 1.17, 3.17, 3.8); floor(IN, 1.17, 2.005, 2.07)
for i in range(7): box((-.24+i*.08, F+.001, -.3), (.03, .006, 7.0), '#26282c|matte', .002, 1)
for c, r, u in ARCH:
    for s in (-1, 1):
        box((s*.985, .987, c), (.39, .014, 1.12), TIN, .004, 1); box((s*.797, .88, c), (.014, .22, 1.12), TIN, .004, 1)
        for e in (-1, 1): box((s*.985, .87, c+e*.555), (.38, .24, .014), TIN, .003, 1)
# doorways: two steps with worn yellow edges, a leaf folded back on each side, rails
for a, b in DOOR:
    z, w = (a+b)/2, b-a; STEP, EDGE = '#80868a|matte', '#d9ab25|matte'
    box((1.02, .43, z), (.34, .026, w-.01), STEP, .004, 1); box((1.186, .432, z), (.022, .034, w-.01), EDGE, .005, 1); box((.785, .52, z), (.25, .185, w-.01), STEP, .004, 1); box((.906, .600, z), (.022, .034, w-.01), EDGE, .005, 1); box((.652, .69, z), (.014, .17, w-.01), TIN, .002, 1); box((.655, F-.004, z), (.045, .018, w-.01), EDGE, .004, 1)
    for i in range(7): box((1.02, .4445, a+.1+i*(w-.2)/6), (.28, .004, .02), ALU, .001, 1); box((.785, .614, a+.1+i*(w-.2)/6), (.2, .004, .02), ALU, .001, 1)
    for q in (a+.006, b-.006): box((.92, .60, q), (.52, .36, .012), TIN, 0); tube([S('L', q, y, -.012) for y in (.45, .9, 1.4, 1.9, 2.43)], .016, RUB, 8)
    tube([S('L', a, 2.435, -.012), S('L', b, 2.435, -.012)], .016, RUB, 8); box((1.10, 2.475, z), (.09, .075, w), IRON, .01, 1)
    for k in (0, 1):
        zz = b-.04-k*.05
        for x in (.735, 1.125): box((x, 1.43, zz), (.05, 1.84, .026), PAINT, .006, 2)
        for y, h in ((.56, .10), (1.16, .09), (2.32, .07)): box((.93, y, zz), (.36, h, .026), PAINT, .004, 1)
        box((.93, .84, zz), (.35, .56, .010), PAINT, .001, 1); box((.93, 1.75, zz), (.35, 1.10, .006), '#2b3a40|glass', 0)
    for q in (a+.05, b-.15): tube([(1.15, .84, q), (1.105, .90, q), (1.095, 1.4, q), (1.095, 1.86, q), (1.14, 1.93, q)], .013, POLE, 8, soft=14)
    for q in (a-.0, b+.0): tube([(.62, F, q), (.62, 2.70, q)], .016, POLE, 10); lathe([(.045, 0), (.042, .010), (.017, .014)], STEEL, 14, (.62, F, q))
# benches for two
RIGHT = [1.95, 1.2, .45, -.3, -1.05, -1.8, -2.55, -3.3]; LEFT = [.4, -.35, -1.1, -1.85, -2.55, 2.45]; y = 1.24
for s, zs in ((-1, RIGHT), (1, LEFT)):
    for z in zs:
        m = s*.71; cushion((m, y-.20, z+.09), (.83, .10, .45), SEAT, 2, 'z', crown=.012, dip=.010, n=(16, 6)); cushion((m, y-.075, z-.225), (.83, .07, .56), SEAT, 2, 'z', rx=pi/2-.1, crown=.014, dip=.010, n=(16, 6)); box((m, y-.075, z-.272), (.79, .52, .012), '#4b4e50|matte', .004, 1, rx=-.1); box((m, y-.262, z+.09), (.78, .02, .40), '#4b4e50|matte', .003, 1)
        i, o = s*.325, s*1.095; tube([(i, y-.27, z-.17), (i, y+.05, z-.265), (i, y+.27, z-.29), (s*.37, y+.325, z-.297), (m, y+.325, z-.297), (s*1.05, y+.325, z-.297), (o, y+.27, z-.29), (o, y-.05, z-.255)], .0125, STEEL, 8, soft=30)
        for zz in (z-.15, z+.27): tube([(i, F, zz), (i, y-.265, zz)], .013, STEEL, 8); lathe([(.034, 0), (.032, .008), (.013, .011)], STEEL, 10, (i, F, zz))
        tube([(i, y-.262, z-.17), (i, y-.262, z+.30)], .012, STEEL, 6)
# rails and straps, bell cord, lamps
for s in (-1, 1):
    tube([(s*.3, 2.72, -3.62), (s*.3, 2.50, -3.58), (s*.3, 2.44, -3.48), (s*.3, 2.44, 0), (s*.3, 2.44, 2.44), (s*.3, 2.50, 2.54), (s*.3, 2.72, 2.58)], .014, STEEL, 8, soft=34)
    for i in range(5): tube([(s*.3, 2.44, -2.9+i*1.2), (s*.3, 2.72, -2.9+i*1.2)], .009, STEEL, 6)
    for i in range(7):
        z = -2.6+i*.6; box((s*.3, 2.375, z), (.006, .14, .026), RUB, .002, 1); lathe([(0, 0), (.021, 0), (.021, .028), (0, .028)], RUB, 10, (s*.3-.014, 2.445, z), rz=-pi/2)
        tube([(s*.3, 2.27+.043*sin(t), z+.043*cos(t)) for t in [k/16*2*pi for k in range(16)]], .0065, '#e4dfcf|matte', 6, closed=True)
    box((s*.62, 2.712, -.6), (.03, .02, 6.2), ALU, .004, 1)
for i in range(6): z = 2.6-i*1.04; tube([(-.12, 2.70, z), (-.12, 2.625, z-.52), (-.12, 2.70, z-1.04)], .0042, '#b5301f|matte', 5)
lathe([(0, 0), (.05, .004), (.055, .02), (.03, .045), (0, .05)], '#c9a24a|chrome', 18, (-.12, 2.655, 2.72))
for z in (-2.6, -.6, 1.4): box((0, 2.706, z), (.18, .035, .60), ALU, .01, 1); box((0, 2.690, z), (.14, .022, .54), '#fff6dd|light', .009, 2)
box((-.725, F+.475, 2.52), (.87, .95, .022), BOARD, .005, 1); tube([(-.29, F, 2.52), (-.29, 2.71, 2.52)], .016, POLE, 10); tube([(-1.14, 1.95, 2.52), (-.29, 1.95, 2.52)], .012, STEEL, 8); tube([(-1.16, 1.745, 2.52), (-.29, 1.745, 2.52)], .012, STEEL, 8)
# the driver's place
cushion((-.62, .99, 3.10), (.52, .13, .50), RUB, 3, 'z', crown=.015, n=(18, 8)); cushion((-.62, 1.34, 2.84), (.50, .09, .66), RUB, 3, 'z', rx=pi/2-.12, crown=.02, n=(18, 8)); box((-.62, .85, 3.1), (.36, .16, .36), IRON, .01, 1); box((-.62, .965, 3.10), (.50, .10, .48), RUB, .04, 4); box((-.62, 1.34, 2.815), (.50, .68, .10), RUB, .045, 4, rx=-.12); tube([(-.80, 1.0, 2.86), (-.80, .90, 2.90), (-.44, .90, 2.90), (-.44, 1.0, 2.86)], .014, IRON, 8, soft=14)
def cover(): # the engine cover beside the driver, quilted leather with a towel on it
    rows = []
    for i in range(13):
        v = i/12*2-1; e = (1-abs(v)**6)**.4 if abs(v) < 1 else 0; rows.append([(.14+.34*u*(.93+.07*e), F+(.0 if j in (0, 16) else .40*(1-abs(u)**7)**.35*(.35+.65*e)+.012*abs(cos(u*pi*2))*e), 3.25+.52*v) for j, u in [(j, j/8-1) for j in range(17)]])
    sheet(rows, '#54362c|leather', out=(.14, .8, 3.25))
cover(); box((.16, F+.418, 3.12), (.34, .012, .46), '#b9c4a8|cloth', .004, 1)
tube([(-.22, .80, 3.36), (-.24, 1.15, 3.22), (-.27, 1.42, 3.10)], .010, STEEL, 8, soft=12); lathe([(0, -.02), (.018, -.018), (.026, .008), (.02, .026), (0, .032)], RUB, 14, (-.27, 1.43, 3.095)); lathe([(.075, 0), (.05, .05), (.02, .10)], RUB, 14, (-.225, .80, 3.35))
def dash():
    prof = [(F, H-.36), (1.12, H-.36), (1.20, H-.52), (1.33, H-.56), (1.405, H-.53), (1.42, H-.46), (1.42, H-.20)]; sheet([[(x, y, z-bow(x)*.8) for y, z in prof] for x in [-1.13+i*2.26/16 for i in range(17)]], '#2c2f33|matte', out=(0, 1.0, H))
    box((-.62, 1.44, H-.46), (.56, .10, .16), '#26282b|matte', .03, 2)
    for x, r in ((-.72, .052), (-.59, .052), (-.485, .030)): p = (x, 1.448, H-.545); lathe([(r*1.12, -.006), (r*1.14, .004), (r, .006)], STEEL, 22, p, rx=-pi/2); lathe([(r, .002), (0, .003)], '#e9e6da|matte', 22, p, rx=-pi/2); box((x+r*.25, 1.448+r*.2, H-.5495), (r*1.1, .005, .002), '#a8261e|matte', 0, rz=.6)
    for i in range(6): box((-.32+i*.05, 1.36, H-.553), (.022, .034, .02), '#d8d8d0|matte' if i % 3 else '#a8261e|matte', .004, 1)
dash()
ax = -.554; c = Vector((-.62, 1.72, H-.72)); up = Vector((0, cos(ax), sin(ax))); fw = Vector((0, -sin(ax), cos(ax))); sd = Vector((1, 0, 0)); tube([c+sd*(.235*cos(t))+fw*(.235*sin(t)) for t in [i/40*2*pi for i in range(40)]], .0155, RUB, 8, closed=True)
for t in (pi/2, pi*7/6, pi*11/6): tube([c-up*.03+(sd*cos(t)+fw*sin(t))*.03, c-up*.012+(sd*cos(t)+fw*sin(t))*.228], .010, IRON, 6)
turn(lathe([(0, -.05), (.05, -.05), (.052, -.015), (.035, 0), (0, .004)], RUB, 18), tuple(c), rx=ax); tube([c-up*.04, (-.62, 1.24, H-.43)], .022, RUB, 10)
for i in range(3): box((-.74+i*.11, .87, H-.42), (.06, .09, .012), RUB, .003, 1, rx=-.5)
def flowers(): # a string of temple flowers over the screen
    bm = bmesh.new(); cols = ['#f2b61b|matte', '#e8862a|matte', '#fff6dd|matte']
    for i in range(29):
        x = -.95+i*.068; yy = 2.175-.105*(1-abs((i % 14)/7-1)**1.7); m = Matrix.Translation(V((x, yy, H-.235-bow(x)))) @ Matrix.Diagonal((.024, .024, .021, 1)); n = len(bm.faces); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1, matrix=m); bm.faces.ensure_lookup_table()
        for f in bm.faces[n:]: f.material_index = i % 3
    obj(bm, cols)
flowers()
body = finish('bus', levels=(1, .27), samples=48, light=('paint', '#d9d6cb', '#e4e6df'))

# ---- the panes, which are drawn with their own see-through material
parts.extend(glass); panes = finish('panes', levels=(1, 1), samples=1, ground=False)

# ---- wheels at 0 0 0, the axle along x: r .46, the front one .27 wide, the pair at the back .36
def wheel(name, T, double):
    R = .46; t = T/2; TY = '#1c1c1f|tyre'
    def tyre(x, t): p = [(.292, -t*.70), (.305, -t*.84), (.335, -t*.98), (.375, -t), (.415, -t*.95), (.442, -t*.86), (.455, -t*.76), (.459, -t*.60), (.459, -t*.42), (.450, -t*.40), (.450, -t*.32), (.46, -t*.30), (.46, 0)]; lathe([(r, x+a) for r, a in p]+[(r, x-a) for r, a in reversed(p[:-1])], TY, 56, rz=-pi/2)
    if double: tyre(-.095, .085); tyre(.095, .085)
    else: tyre(0, t)
    for s in (-1, 1):
        e = s*(t-.012); P = [(.294, e*.70), (.300, e*.88), (.296, e*.93), (.285, e*.90), (.279, e*.6)]; lathe(P, 'rim|rim', 44, rz=-pi/2)
        x0, x1, x2 = (e*.30, e*.24, e*.20) if double else (e*.42, e*.62, e*.60) # the disc: deep in the pair behind, bulging in front
        bm = bmesh.new(); N = 60; rr = [(.281, e*.55), (.262, x0), (.245, x0+(x1-x0)*.2), (.205, x0+(x1-x0)*.7), (.185, x1), (.10, x2)]; G = [[bm.verts.new(V((x, r*sin(i/N*2*pi), r*cos(i/N*2*pi)))) for i in range(N)] for r, x in rr]
        for k in range(len(rr)-1):
            for i in range(N):
                if k == 2 and i % 6 in (0, 1, 2): continue
                bm.faces.new([G[k][i], G[k][(i+1) % N], G[k+1][(i+1) % N], G[k+1][i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum(f.normal.x*f.calc_area() for f in bm.faces)*s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        obj(bm, 'rim|rim'); lathe([(.279, e*.12), (.10, e*.12)], '#141416|matte', 30, rz=-pi/2)
        for i in range(10): a = (i+.5)/10*2*pi; o = lathe([(0, -.004), (.015, -.004), (.015, .016), (.009, .022), (0, .022)], '#8d9296|chrome', 6, rz=-pi/2*s); o.data.transform(Matrix.Translation(V((x1*.98, .150*sin(a), .150*cos(a)))))
        hub = [(.105, x2-s*.004), (.098, x2+s*.02), (.088, x2+s*(.075 if double else .03)), (.070, x2+s*(.095 if double else .042)), (.02, x2+s*(.10 if double else .047)), (0, x2+s*(.10 if double else .047))]; lathe(hub, 'cap|matte', 24, rz=-pi/2)
        for i in range(8): a = i/8*2*pi; h = hub[3][1]; o = lathe([(0, -.004), (.007, -.004), (.007, .006), (0, .006)], '#8d9296|chrome', 6, rz=-pi/2*s); o.data.transform(Matrix.Translation(V((h, .056*sin(a), .056*cos(a)))))
    return finish(name, levels=(1, .28), samples=48, reach=.14, ground=False)
w1 = wheel('wheel', .27, False); w2 = wheel('wheel2', .36, True)
export(os.path.abspath(args[0]), body+panes+w1+w2)
if len(args) > 1:
    import preview; preview.ROLE.update(paint='#b3271f', trim='#f2b61b', seat='#2b4c73', board='#8fa9a3', bumper='#d2d6d9', rim='#b9bdbf', cap='#7b8084', pane='#1c262b'); preview.show(args[1], 'bus', body[0], w1[0], [(1.02, 2.62), (-1.02, 2.62), (1.0, -2.25), (-1.0, -2.25)], .46, views=((5.6, 2.3, 8.6), (-6.0, 2.6, -8.4), (10.5, 1.9, .3), (0, 2.05, -3.3)), at=(0, 1.35, 0))
