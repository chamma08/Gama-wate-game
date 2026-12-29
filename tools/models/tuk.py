# The three-wheeler. blender --background --python tools/models/tuk.py -- art/models/tuk.glb [preview folder]
# Wheels, seats, lamps and outside measures are where js/machines.js has them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
args = sys.argv[sys.argv.index('--')+1:]; clear()
PAINT, TRIM, HOOD, LINE, SEAT, STEEL = 'paint|paint', 'trim|matte', 'hood|cloth', 'lining|cloth', 'seat|leather', 'steel|chrome'
BLACK, RUB, IRON, GREY, FLAT = '#1c1c1f|matte', '#17171a|leather', '#3a3c3f|matte', '#8d9296|chrome', '#0d0d0e|matte'
W = .645
low = track((-1.42, .44), (-1.3, .36), (-.4, .33)); belt = track((-1.44, .985), (-1.1, 1.0), (-.8, 1.0), (-.62, .84), (-.5, .6), (-.36, .5)); ARCH = (-.92, .33, .27)

# ---- the tub at the back: one sheet from the left side round the corners to the right side
def tub():
    side = [z/1000 for z in range(-360, -1240, -26)] + [-1.24]; C = .2; path = [(W, z, 1, 0) for z in side]
    for i in range(1, 10): a = i/10*pi/2; path.append((W-C+C*cos(a), -1.25-C*sin(a), cos(a), -sin(a)))
    back = [.44, .40, .362, .355, .3, .2, .1, 0]; path += [(x, -1.45, 0, -1) for x in back]
    path += [(-x, z, -nx, nz) for x, z, nx, nz in reversed(path[:-1])]; rows = []
    for x, z, nx, nz in path:
        y0 = low(z)
        if abs(x) > W-.02 and abs(z-ARCH[0]) < ARCH[1]: y0 = max(y0, ARCH[2]+math.sqrt(ARCH[1]**2-(z-ARCH[0])**2))
        T = belt(z); h = T-y0; r = []
        for k in range(23):
            v = k/22; y = y0+h*v; o = .012*sin(pi*min(1, v*1.05))*min(1, h/.3)
            o -= .02*max(0, 1-v/.05)**2*min(1, h/.3) # turned under at the bottom
            bead = min(1, h/.4)*math.exp(-((y-.905)/.011)**2)*.007*(z > -1.3 or abs(nz) < .4); o += bead # a pressed line under the edge
            o -= .05*max(0, (v-.93)/.07)**2.2; r.append((x+nx*o, y, z+nz*o))
        rows.append(r)
    lid = lambda x, y, z: z < -1.4 and abs(x) < .36 and .59 < y < .87
    return shell(sheet(rows, PAINT, grooves=[lid], out=(0, .7, -.9)), .011, .003, inner=BLACK)
tub()
def arch(s): # the rolled edge round the wheel, and the black housing behind it
    L = [(s*(W+.004), ARCH[2]+ARCH[1]*sin(a), ARCH[0]+ARCH[1]*cos(a)) for a in [.32+(pi-.64)*i/22 for i in range(23)]]; tube(L, .0095, PAINT, 8)
    A = [.16+(pi-.32)*i/18 for i in range(19)]; shell(sheet([[(s*x, .27+.325*sin(a), -.92+.325*cos(a)) for a in A] for x in (.36, .45, .55, W-.012)], BLACK, out=(0, .27, -.92)), .008, 0); sheet([[(s*.365, .27+.325*k*sin(a), -.92+.325*k*cos(a)) for a in A] for k in (.05, 1)], BLACK, out=(0, .4, -.92))
mirrored(arch)

# ---- the cowl in front
face = track((.33, .885), (.46, 1.0), (.6, 1.05), (.8, 1.02), (.98, .93), (1.045, .875)); half = track((.33, .44), (.46, .54), (.7, .575), (1.045, .59))
def cowl():
    rows = []; N = 25; M = 40
    for k in range(N+1):
        v = k/N; line = []
        def ring(y):
            f, w = face(y), half(y); p = [(0, f), (w*.4, f-.003), (w*.76, f-.016), (w*.92, f-.06), (w*.988, f-.14), (w, f-.3), (w-.004, min(f-.34, .52))]; return through([(-x, y, z) for x, z in reversed(p[1:])]+[(x, y, z) for x, z in p], M)
        for j in range(M+1):
            x0 = ring(.7)[j].x; y0 = .33+.265*(1-step(.15, .235, abs(x0))); y = y0+(1.045-y0)*v; q = ring(y)[j]; x, z = q.x, q.z; nz = step(.54, .3, abs(x))
            z += .013*step(.21, .185, abs(x)-.03*(y-.7))*step(.60, .66, y)*step(1.0, .95, y) # the raised middle
            z += .006*math.exp(-((y-.675)/.012)**2)*step(.24, .28, abs(x))*step(.53, .47, abs(x)); line.append((x, y, z))
        rows.append(line)
    return shell(sheet(rows, PAINT, out=(0, .7, .4)), .011, .003, inner=BLACK)
cowl()
# The ledge behind the cowl, the dash with its shelf
sheet([[(-hw+2*hw*j/14, y, z-(abs(j/7-1)**4)*curve) for j in range(15)] for hw, y, z, curve in ((.585, 1.047, .872, .16), (.585, 1.054, .84, .13), (.575, 1.05, .72, .02), (.565, 1.02, .665, 0), (.565, .9, .655, 0), (.56, .86, .69, 0), (.555, .84, .86, .1))], '#232427|matte', out=(0, .95, .75))
tube([(-.575, 1.047, .72), (-.56, 1.052, .8), (-.45, 1.054, .862), (0, 1.056, .885), (.45, 1.054, .862), (.56, 1.052, .8), (.575, 1.047, .72)], .011, RUB, 8, soft=30)
box((.3, .965, .66), (.36, .1, .02), '#2f3135|matte', .012); box((.3, .925, .62), (.34, .012, .09), '#2f3135|matte', .004); box((.36, .955, .625), (.09, .055, .06), '#7a5a2c|cloth', .012, ry=.2)
box((-.42, 1.13, .72), (.13, .105, .09), '#26282c|matte', .014, 3); box((-.42, 1.137, .672), (.094, .044, .006), '#e23b22|light', .002); box((-.42, 1.095, .673), (.08, .012, .004), '#9aa0a4|chrome', .001); box((-.42, 1.064, .725), (.05, .04, .05), IRON, .005)

# ---- floor, steps and the frame underneath
box((0, .235, -.15), (1.16, .035, 1.26), '#26262a|matte', .01); box((0, .235, .60), (.72, .035, .34), '#26262a|matte', .01)
for i in range(-13, 14): box((i*.036, .2585, .04), (.017, .008, .74), '#2b2b2e|matte', .003, 1)
box((0, .255, .04), (1.0, .006, .78), '#1d1d20|matte', .002, 1)
def sill(s):
    rows = []
    for i in range(29): z = -.40+.93*i/28; x = W-.006-.075*step(.2, .55, z); rows.append([(s*(x+a), y, z) for a, y in ((-.045, .19), (-.012, .175), (.004, .19), (.011, .25), (.012, .32), (.006, .352), (-.012, .366), (-.05, .366), (-.062, .355), (-.064, .27))])
    shell(sheet(rows, PAINT, out=(s*(W-.03), .28, .1)), .008, .002, inner=BLACK); tube([(s*(W+.009-.075*step(.2, .55, z)), .325, z) for z in [-.37+.86*i/20 for i in range(21)]], .008, TRIM, 6)
    for i in range(9): z = -.27+i*.075; box((s*(W-.036-.075*step(.2, .55, z)), .369, z), (.036, .005, .042), RUB, .002, 1)
    box((s*.3, .195, -.3), (.05, .06, 1.7), IRON, .01)
mirrored(sill)
for z, w in ((-.35, 1.0), (.3, 1.0), (.7, .6)): box((0, .2, z), (w, .04, .05), IRON, .008)

# ---- front fork, spring and mudguard
def guard():
    rows = []
    for i in range(27):
        a = .22+2.62*i/26; c, s = cos(a), sin(a); rows.append([(x*(1-.12*max(0, (abs(i/13-1)-.8)/.2)), .27+(.332+u)*s, 1.1+(.332+u)*c) for x, u in ((-.1, -.045), (-.103, -.02), (-.098, -.004), (-.08, .008), (-.04, .014), (0, .016), (.04, .014), (.08, .008), (.098, -.004), (.103, -.02), (.1, -.045))])
    shell(sheet(rows, PAINT, out=(0, .27, 1.1)), .006, .002, inner=BLACK)
guard(); box((0, .505, 1.366), (.282, .084, .011), BLACK, .003, rx=-.72); box((0, .495, 1.353), (.16, .04, .03), BLACK, .005, rx=-.72)
def fork(s):
    tube([(s*.085, .27, 1.1), (s*.095, .31, 1.03), (s*.095, .46, .965), (s*.06, .62, .93)], .02, IRON, 10, soft=14); lathe([(0, 0), (.026, 0), (.03, .008), (.03, .02), (.014, .026), (0, .026)], GREY, 14, (s*.072, .27, 1.1), rz=-s*pi/2)
    helix = [(s*.118+.021*cos(a), .33+.16*a/(6*2*pi), 1.045-.055*a/(6*2*pi)+.021*sin(a)) for a in [i/12*2*pi for i in range(73)]]; tube(helix, .0045, '#a33a22|matte', 5); tube([(s*.118, .3, 1.055), (s*.112, .52, .98)], .011, GREY, 8)
mirrored(fork); tube([(0, .58, .95), (0, .85, .85), (0, 1.03, .60)], .024, IRON, 12)

# ---- lamps in front
def lens(x, y, z, r, ry=0, rx=0):
    f = lambda prof, m, seg=36: lathe(prof, m, seg, (x, y, z), rx=pi/2+rx, ry=ry)
    f([(r*.62, -r*.75), (r*.98, -r*.35), (r*1.13, -.004), (r*1.16, r*.1), (r*1.13, r*.2), (r*1.05, r*.235), (r*.985, r*.19), (r*.965, r*.12)], STEEL)
    f([(r*.965, r*.13), (r*.8, r*.24), (r*.5, r*.33), (r*.2, r*.37), (0, r*.375)], 'lamp|light')
    for i in range(-5, 6): # the ribs in the glass
        w = r*.93; px = i*w/5.6; h = math.sqrt(max(0, w*w-px*px)); L = []
        for k in range(9): v = (k/4-1)*h*.98; d = hyp(px, v)/r; L.append((px, v, r*(.375-.24*d**2.2)+.0005))
        o = tube(L, r*.022, 'lamp|light', 4, caps=False); turn(o, (x, y, z), -rx, ry)
lens(0, .765, 1.052, .098)
def front(s):
    o = lathe([(.03, -.03), (.05, -.012), (.053, .0), (.05, .008), (.045, .009)], BLACK, 24, (s*.46, .885, .935), rx=pi/2, ry=s*.55); lathe([(.045, .007), (.034, .019), (.018, .025), (0, .027)], '#e8862a|light', 24, (s*.46, .885, .935), rx=pi/2, ry=s*.55)
    # mirror on its bent arm
    tube([(s*.555, 1.17, .80), (s*.62, 1.2, .83), (s*.70, 1.205, .85), (s*.765, 1.245, .85)], .0075, BLACK, 8, soft=12); lathe([(0, 0), (.02, 0), (.022, .006), (.014, .014), (0, .014)], BLACK, 12, (s*.553, 1.17, .805), rz=-s*pi/2)
    rows = []
    for d, k in ((.0, .9), (.004, .98), (.012, 1), (.024, .93), (.034, .7), (.039, .35), (.040, .001)): rows.append([(s*.785+.058*k*math.copysign(abs(cos(a))**.6, cos(a)), 1.28+.082*k*math.copysign(abs(sin(a))**.6, sin(a)), .832+d) for a in [i/28*2*pi for i in range(28)]])
    sheet(rows, BLACK, closed=True, out=(s*.785, 1.28, .845)); g = [(s*.785+.053*math.copysign(abs(cos(a))**.6, cos(a)), 1.28+.077*math.copysign(abs(sin(a))**.6, sin(a)), .834) for a in [i/28*2*pi for i in range(28)]]; sheet([g, [(s*.785, 1.28, .834)]*28], '#b4c0c6|chrome', closed=True, out=(s*.785, 1.28, .9))
mirrored(front)

# ---- windscreen frame, wiper, posts
A, B = (.545, 1.05, .845), (.55, 1.63, .685)
frame = [(-A[0], A[1]+.01, A[2]), (-A[0]-.004, 1.32, .769), (-B[0]+.004, B[1]-.05, B[2]+.014), (-B[0]+.05, B[1], B[2]), (B[0]-.05, B[1], B[2]), (B[0]-.004, B[1]-.05, B[2]+.014), (A[0]+.004, 1.32, .769), (A[0], A[1]+.01, A[2])]
tube(frame, .019, PAINT, 10); tube([(x*.965, y-.012 if y > 1.6 else y, z+.006) for x, y, z in frame], .009, RUB, 6)
tube([(-.06, 1.06, .872), (-.17, 1.21, .822), (-.27, 1.33, .787)], .0045, FLAT, 6); tube([(-.13, 1.235, .82), (-.31, 1.44, .764)], .006, RUB, 5); lathe([(0, 0), (.014, 0), (.014, .016), (0, .022)], BLACK, 12, (-.06, 1.05, .868), rx=.9)
def posts(s):
    tube([(s*.565, .99, .60), (s*.572, 1.08, .605), (s*.570, 1.3, .635), (s*.562, 1.60, .675)], .0125, STEEL, 10, soft=16); tube([(s*(half(y)-.008), y, min(face(y)-.34, .52)) for y in [.36+.685*i/20 for i in range(21)]], .010, RUB, 8); tube([(s*.618, .97, -.70), (s*.612, 1.3, -.69), (s*.6, 1.6, -.66)], .014, IRON, 8, soft=8); tube([(s*.57, 1.545, -.66), (s*.568, 1.56, 0), (s*.555, 1.572, .68)], .012, IRON, 8, soft=10)
    tube([(s*.55, .55, -.30), (s*.552, .95, -.30), (s*.51, 1.0, -.30), (0, 1.0, -.30)], .0125, STEEL, 10, soft=26) # the rail behind the driver
mirrored(posts)

# ---- the hood: canvas over hoops, stretched and a little slack
hoops = (-1.36, -1.02, -.46, .1, .72); topY = track((-1.45, .99), (-1.43, 1.3), (-1.37, 1.52), (-1.24, 1.66), (-.9, 1.725), (-.2, 1.75), (.5, 1.715), (.8, 1.675)); edge = track((-1.45, .975), (-1.0, .975), (-.82, 1.05), (-.7, 1.4), (-.6, 1.52), (.8, 1.555)); wideH = track((-1.45, .56), (-1.38, .62), (-1.25, .648), (-1, .660), (.8, .637))
def sag(z):
    for a, b in zip(hoops, hoops[1:]):
        if a <= z <= b: return abs(sin((z-a)/(b-a)*pi))**.8*.015
    return 0
def canvas(z, k, n=44):
    T = topY(z)-sag(z); e = min(edge(z), T-.005); w = wideH(z)-sag(z)*.6; R = min(.17, T-e); half = [(w, e+(max(e, T-R)-e)*i/8) for i in range(9)]
    half += [(w-R*1.25*(1-cos(a)), T-R+R*sin(a)) for a in [i/9*1.45 for i in range(1, 10)]]; x1, y1 = half[-1]; half += [(x1*(1-i/7), y1+(T+.024-y1)*(1-(1-i/7)**2)) for i in range(1, 8)]
    out = []
    for q, (x, y) in enumerate(half):
        f = noise.fractal(Vector((x*3.2, y*4.4, z*3.1)), 1., 2., 3)*.006; pull = 0
        for h in hoops: d = abs(z-h); pull += math.exp(-(d/.018)**2)*.0045+.0028*math.exp(-(d/.13)**2)*sin((y+x*.6)*46+h*9)
        hem = .005*(y < e+.03); g = f+pull+hem; m = hyp(x, .35*(y-1.2)) or 1; out.append((x+x/m*g*.9, y+g*.7*(y > 1.3), z))
    return [(-x, y, z) for x, y, z in out]+out[-2::-1]
zs = sorted(set([round(-1.45+2.25*i/46, 4) for i in range(47)]+[-1.445, -1.44, -1.43, -1.41, -1.39]+[h+d for h in hoops[1:] for d in (-.02, 0, .02)])); rows = []
for z in zs: r = canvas(z, 0); rows.append(r)
def pane(): # clear plastic, sewn in
    L = []
    for y in [1.205+.23*i/6 for i in range(7)]: z = min((abs(topY(q)-y), q) for q in [-1.45+.0005*i for i in range(160)])[1]; L.append([(x, y, z-.012+.02*(x/.3)**2*.0) for x in [-.31+.62*i/8 for i in range(9)]])
    shell(sheet(L, '#5d7076|glass', out=(0, 1.3, -1.0)), .004, 0); e = [(-.31, *L[0][0][1:]), (.31, *L[0][0][1:])]+[(.31, *r[0][1:]) for r in L[1:]]+[(-.31, *r[0][1:]) for r in reversed(L[1:])]; tube(e, .008, HOOD, 6, closed=True)
pane()
shell(sheet(rows, HOOD, out=(0, 1.3, -.4)), .007, 0, 1, inner=LINE)
def rolls(s): # the side curtain rolled up and tied, and the piping along the edge
    tube([(s*(wideH(z)-.006+.004*sin(z*31)), edge(z)-.012+.004*sin(z*17), z) for z in [-.60+1.36*i/34 for i in range(35)]], lambda t: .024+.003*sin(t*41), HOOD, 12)
    tube([(s*(wideH(z)+.012), edge(z)+.018, z) for z in [-.72+1.50*i/30 for i in range(31)]], .006, TRIM, 6)
    for z in (-.42, .1, .6):
        c = (s*(wideH(z)-.006), edge(z)-.012); tube([(c[0]+.031*cos(a), c[1]+.031*sin(a), z) for a in [i/14*2*pi for i in range(14)]], .006, RUB, 5, closed=True); tube([(c[0]+s*.03, c[1], z), (c[0]+s*.033, c[1]-.055, z+.006)], .005, RUB, 5)
    for z in (-1.32, -1.16, -1.0, -.86): lathe([(0, 0), (.009, 0), (.008, .005), (0, .006)], GREY, 10, (s*(wideH(z)+.004), edge(z)+.02, z), rz=-s*pi/2)
mirrored(rolls)

# ---- the back: louvres, handle, lamps, bar, mudflaps
for i in range(6):
    y = .648+i*.027; box((0, y, -1.459), (.50, .017, .012), PAINT, .004, 2, rx=.5); box((0, y-.011, -1.4585), (.485, .008, .003), FLAT, .001, 1)
box((0, .838, -1.468), (.12, .018, .016), BLACK, .005); [box((s*.05, .838, -1.46), (.014, .012, .02), BLACK, .003) for s in (-1, 1)]
for s in (-1, 1):
    for y in (.65, .82): lathe([(0, 0), (.011, 0), (.011, .034), (0, .034)], BLACK, 10, (s*.372, y-.017, -1.459))
def rear(s):
    box((s*.5, .745, -1.415), (.13, .325, .05), BLACK, .016, 3, ry=s*.12)
    for y, h, m in ((.815, .15, '#9c1a14|light'), (.695, .07, '#e8862a|light'), (.622, .055, '#dfe3e2|light')):
        box((s*.503, y, -1.437), (.104, h, .022), m, .009, 3, ry=s*.12)
        for k in range(-3, 4): box((s*.503+k*.013, y, -1.4485+abs(k*.013)*.02), (.003, h*.86, .003), m, .001, 1, ry=s*.12)
    tube([(s*.42, .36, -1.36), (s*.42, .39, -1.46), (s*.42, .41, -1.49)], .011, STEEL, 8); shell(sheet([[(s*(.47+.17*i/6), .33-.225*j/8, -1.255-.012*sin(j/8*3)-.006*sin(i)) for i in range(7)] for j in range(9)], RUB, out=(s*.55, .2, -1.0)), .006, .001, 1); box((s*.555, .2, -1.272), (.09, .012, .002), '#c9ccce|matte', .0005, 1)
mirrored(rear); tube([(-.585, .47, -1.40), (-.56, .425, -1.475), (-.44, .415, -1.492), (.44, .415, -1.492), (.56, .425, -1.475), (.585, .47, -1.40)], .0165, STEEL, 12, soft=34)
box((0, .588, -1.472), (.1, .02, .035), BLACK, .006); box((0, .505, -1.468), (.33, .15, .008), BLACK, .004)

# ---- engine, silencer, swinging arms with their springs
box((.02, .33, -1.1), (.36, .2, .34), '#4a4d50|matte', .03, 3); [box((.02, .27+i*.02, -1.285), (.3, .008, .05), '#6c7074|matte', .002, 1) for i in range(7)]
tube([(.2, .24, -1.0), (.27, .21, -1.12), (.3, .22, -1.22)], .017, '#6b5a4c|chrome', 10, soft=10); lathe([(0, 0), (.045, .004), (.052, .02), (.052, .28), (.045, .30), (.014, .302), (.014, .37), (.010, .37), (.010, .33)], '#6f675f|chrome', 20, (.02, .245, -1.35), rz=-pi/2)
def swingarm(s):
    tube([(s*.3, .23, -.5), (s*.42, .25, -.72), (s*.47, .27, -.92)], .026, IRON, 10, soft=10); tube([(s*.15, .3, -.98), (s*.48, .27, -.92)], .016, IRON, 8); lathe([(.03, 0), (.042, .01), (.03, .02), (.04, .03), (.028, .04), (.036, .05), (.02, .06)], RUB, 14, (s*.2, .295, -.971), rz=-s*pi/2)
    tube([(s*.42+.03*cos(a), .3+.2*a/(5*2*pi), -.80+.03*sin(a)) for a in [i/12*2*pi for i in range(61)]], .0055, '#a33a22|matte', 5)
mirrored(swingarm)

# ---- inside: bench, driver's seat, handlebar, pedals
box((0, .40, -.545), (1.14, .27, .02), '#2f3135|matte', .006); [box((x, .41, -.533), (.24, .16, .006), '#26282b|matte', .004) for x in (-.36, 0, .36)]
cushion((0, .665, -.76), (1.14, .125, .50), SEAT, pleats=17, along='x', seam=TRIM, crown=.012, n=(85, 10)); box((0, .59, -.76), (1.12, .05, .48), BLACK, .008)
cushion((0, .945, -1.055), (1.14, .13, .47), SEAT, pleats=17, along='x', seam=TRIM, crown=.012, n=(85, 10), rx=1.45)
sheet([[(-.62+1.24*i/10, y, z) for i in range(11)] for y, z in ((.60, -1.12), (.96, -1.18), (.985, -1.24), (.985, -1.43))], '#2b2c2f|matte', out=(0, .7, -1.35))
cushion((0, .60, .17), (.55, .13, .34), SEAT, pleats=8, along='x', seam=TRIM, crown=.012, n=(48, 12)); box((0, .52, .17), (.52, .05, .31), BLACK, .01); box((0, .38, .17), (.44, .24, .26), '#2a2a2d|matte', .012); cushion((0, .905, -.262), (.50, .055, .17), SEAT, crown=.01, rx=1.5, seam=TRIM, n=(20, 10))
box((0, 1.035, .60), (.25, .11, .13), '#232427|matte', .03, 4, rx=-.35); lathe([(.052, -.004), (.056, .006), (.052, .013), (.046, .012), (.045, .006)], GREY, 28, (0, 1.095, .572), rx=-.55); lathe([(0, .006), (.046, .006)], '#ece9dc|matte', 28, (0, 1.095, .572), rx=-.55)
tube([(-.004, 1.104, .574), (-.022, 1.108, .592)], .0016, '#c4201a|matte', 4); None
tube([(-.35, 1.045, .485), (-.2, 1.04, .50), (-.08, 1.035, .56), (.08, 1.035, .56), (.2, 1.04, .50), (.35, 1.045, .485)], .0135, IRON, 10, soft=24)
def grip(s):
    o = lathe([(0, -.002), (.019, 0), (.0225, .004)]+[(.0205+.002*(i % 2), .008+i*.0052) for i in range(22)]+[(.027, .125), (.027, .131), (.016, .133)], RUB, 16, (s*.352, 1.045, .485), rz=s*pi/2)
    box((s*.21, 1.05, .503), (.05, .042, .045), BLACK, .01); tube([(s*.215, 1.045, .53), (s*.27, 1.035, .55), (s*.35, 1.03, .54)], .0055, GREY, 8, soft=8); box((s*.206, 1.075, .497), (.014, .01, .012), '#a8261e|matte', .003)
    tube([(s*.21, 1.03, .52), (s*.17, .97, .60), (s*.08, .9, .66), (s*.03, .75, .74)], .0045, FLAT, 6, soft=14)
mirrored(grip)
tube([(.18, .27, .62), (.18, .33, .585), (.18, .36, .555)], .008, IRON, 8); box((.18, .366, .55), (.07, .012, .05), RUB, .004, rx=.6)
for s in (-1, 1): # a little fan for the driver on one side, a holder with a bottle on the other
    if s < 0: lathe([(0, 0), (.028, 0), (.03, .01), (.03, .15), (.026, .165), (.012, .185), (.012, .2), (0, .2)], '#a9c8cf|glass', 16, (.47, .90, .60)); tube([(.47+.034*cos(a), .96, .60+.034*sin(a)) for a in [i/16*2*pi for i in range(16)]], .004, IRON, 5, closed=True)
body = finish('tuk', levels=(.55, .16), samples=64)

# ---- a wheel, standing at 0 0 0, r .27 and .125 wide, the axle along x
R, T = .27, .0625
tyre = [(.150, -.050), (.158, -.058), (.175, -.0615), (.20, -T), (.225, -.0615), (.245, -.057), (.259, -.047), (.2675, -.033)]
prof = tyre+[(.27, -.022), (.2705, -.0185), (.2645, -.0165), (.2645, -.0125), (.2712, -.0105), (.2715, 0)]; prof = prof+[(r, -x) for r, x in reversed(prof[:-1])]
lathe(prof, '#1c1c1f|tyre', 72, rz=-pi/2)
for s in (-1, 1): # blocks along the shoulders
    for i in range(36): a = (i+(s > 0)*.5)/36*2*pi; r = .2625; o = box((0, 0, 0), (.026, .011, .030), '#1c1c1f|tyre', .002, 1); o.data.transform(Matrix.Translation(V((s*.0385, r*sin(a), r*cos(a)))) @ Matrix.Rotation(a-pi/2, 4, 'X').inverted() @ Matrix.Rotation(s*.42, 4, 'Y'))
    rim = [(.152, s*.0505), (.150, s*.056), (.145, s*.055), (.143, s*.044), (.132, s*.036), (.128, s*.014)]; lathe(rim, 'rim|rim', 40, rz=-pi/2)
disc = lambda t: [(0, t+.012), (.03, t+.012), (.045, t+.010), (.055, t+.003), (.09, t), (.115, t+.006), (.129, t+.010)]
def plate(s):
    bm = bmesh.new(); prof = disc(.008); N = 48; Rg = [[bm.verts.new(V((s*y, r*sin(i/N*2*pi), r*cos(i/N*2*pi)))) for i in range(N)] for r, y in prof[1:]]; Rg.insert(3, None); Rg = [q for q in Rg if q]
    mid = bm.verts.new(V((s*prof[0][1], 0, 0)))
    for i in range(N): bm.faces.new([mid, Rg[0][i], Rg[0][(i+1) % N]])
    for k in range(len(Rg)-1):
        for i in range(N):
            if k == 3 and i % 6 in (0, 1, 2): continue # holes round the disc
            bm.faces.new([Rg[k][i], Rg[k][(i+1) % N], Rg[k+1][(i+1) % N], Rg[k+1][i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); shell(obj(bm, 'rim|rim'), .003, 0, offset=0)
    for i in range(4): a = (i+.5)/4*2*pi; bolt((s*.014, .072*sin(a), .072*cos(a)), 'x' if s > 0 else '-x', .0085, '#6c7074|chrome')
    lathe([(.034, 0), (.034, .018), (.028, .028), (.012, .032), (0, .0325)], 'cap|chrome', 24, (s*.016, 0, 0), rz=-s*pi/2)
mirrored(plate); lathe([(0, -.012), (.085, -.012), (.09, -.008), (.09, .008), (.085, .012), (0, .012)], '#3d3f42|matte', 28, rz=-pi/2)
wheel = finish('wheel', levels=(.5, .16), samples=48, reach=.12, ground=False)
export(os.path.abspath(args[0]), body+wheel)

if len(args) > 1: # quick pictures with stand-in colours
    from preview import show; show(args[1], 'tuk', body[0], wheel[0], [(0, 1.1), (-.56, -.92), (.56, -.92)], .27)
