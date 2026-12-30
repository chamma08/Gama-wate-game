# The motorbike. blender --background --python tools/models/bike.py -- art/models/bike.glb [preview folder]
# Wheels, seats, grips, foot rests, lamps and outside measures are where js/machines.js has them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
args = sys.argv[sys.argv.index('--')+1:]; clear()
PAINT, TRIM, SEAT, STEEL, GREY = 'paint|paint', 'trim|matte', 'seat|leather', 'steel|chrome', '#8d9296|chrome'
BLACK, RUB, IRON, CASE, FLAT = '#1c1c1f|matte', '#17171a|leather', '#26282b|matte', '#74797c|matte', '#0d0d0e|matte'
sgn = math.copysign
F, B, R = (.72, .31), (-.66, .31), .31
def between(a, b, prof, m, seg=16): # turned along a line; prof: [radius, 0..1 of the way]
    d = Vector(b)-Vector(a); L = d.length; o = lathe([(r, t*L) for r, t in prof], m, seg); q = Vector((0, 0, 1)).rotation_difference(V(d)); o.data.transform(Matrix.Translation(V(a)) @ q.to_matrix().to_4x4()); return o
def spring(a, b, r, w, n, m): # a coil round a line
    a, b = Vector(a), Vector(b); d = b-a; x = Vector((1, 0, 0)); y = d.cross(x).normalized(); return tube([a+d*(i/(n*12))+(x*cos(i/12*2*pi)+y*sin(i/12*2*pi))*r for i in range(n*12+1)], w, m, 6)
def loft(zs, f, m, n=40, out=(0, 0, 0)): return sheet([[f(z, i/n*2*pi) for i in range(n)] for z in zs], m, closed=True, out=out)

# ---- tank: a drop with hollows for the knees
tw, tt, tb = track((-.17, .001), (-.165, .032), (-.13, .064), (-.04, .098), (.08, .128), (.2, .133), (.31, .112), (.385, .066), (.41, .03), (.415, .001)), track((-.17, .775), (-.15, .80), (-.08, .832), (.05, .884), (.17, .908), (.27, .902), (.36, .865), (.415, .80)), track((-.17, .755), (-.1, .737), (.1, .728), (.3, .735), (.38, .755), (.415, .78))
def tank(z, a, g=0):
    c, s = cos(a), sin(a); t, b, w = tt(z), tb(z), tw(z); y0 = b+(t-b)*.40; k = .62 if s > 0 else .42; y = y0+(t-y0 if s > 0 else y0-b)*sgn(abs(s)**k if s < 0 else abs(s)**.86, s); x = w*sgn(abs(c)**(.80 if s > 0 else .5), c)
    x *= 1-.13*math.exp(-((z+.06)/.09)**2)*math.exp(-((y-.775)/.05)**2); return (x+g*c, y+g*s, z)
ZT = [-.17+.585*(.5-.5*cos(pi*i/36)) for i in range(37)]; loft(ZT, tank, PAINT, 48, (0, .8, .15))
for s in (1, -1):
    for a, w in ((.30, .0032), (.40, .0017)): tube([tank(z, a if s > 0 else pi-a, .0006) for z in [-.12+.47*i/26 for i in range(27)]], w, TRIM, 6)
    sheet([[tank(z, (a if s > 0 else pi-a), .0045) for a in (-.55, -.38, -.2, -.02)] for z in [-.115+.125*i/6 for i in range(7)]], RUB, out=(0, .8, 0)) # knee rubbers
    o = lathe([(0, .004), (.017, .004), (.019, .002), (.019, 0)], CASE, 20); p = tank(.17, .04 if s > 0 else pi-.04, .001); turn(o, p, rz=-s*pi/2)
lathe([(.036, -.006), (.036, .004), (.031, .010), (.022, .012), (.006, .013), (0, .013)], STEEL, 28, (0, .905, .16)); box((0, .922, .16), (.026, .006, .007), STEEL, .002)
tube([(.07, .725, -.06), (.085, .66, -.05), (.06, .57, -.03)], .005, FLAT, 6, soft=8); box((.085, .715, -.06), (.018, .024, .03), CASE, .004)

# ---- frame
for pts, r in (([(0, .90, .435), (0, .72, .52)], .034), ([(0, .74, .50), (0, .52, .335), (0, .36, .235), (0, .235, .19)], .02), ([(0, .80, .46), (0, .73, .2), (0, .695, -.2)], .022)): tube(pts, r, BLACK, 12, soft=12)
def sides(s):
    tube([(s*.05, .70, -.16), (s*.105, .685, -.4), (s*.112, .70, -.70), (s*.095, .725, -.93)], .0125, BLACK, 10, soft=16); tube([(s*.06, .69, -.14), (s*.095, .5, -.16), (s*.098, .30, -.14), (s*.07, .22, -.08), (s*.045, .2, .15)], .015, BLACK, 10, soft=18); tube([(s*.096, .42, -.16), (s*.112, .60, -.46), (s*.11, .69, -.56)], .011, BLACK, 8, soft=10)
    # swinging arm, chain tensioner, axle nut
    tube([(s*.085, .33, -.15), (s*.1, .32, -.4), (s*.098, .31, -.70)], .0165, BLACK, 10, soft=10); box((s*.098, .31, -.69), (.016, .044, .075), CASE, .006); lathe([(0, 0), (.0135, 0), (.0135, .012), (.008, .014), (.008, .022), (0, .022)], GREY, 6, (s*.106, .31, -.66), rz=-s*pi/2); tube([(s*.098, .31, -.72), (s*.098, .31, -.75)], .004, GREY, 6)
    # spring damper
    a, b = (s*.122, .345, -.645), (s*.122, .655, -.495); between(a, b, [(0, 0), (.02, 0), (.023, .02), (.023, .10), (.017, .12), (.017, .5), (.007, .5), (.007, .85), (.024, .85), (.027, .88), (.027, .97), (.014, 1), (0, 1)], GREY); A, C = Vector(a), Vector(b); spring(A+(C-A)*.10, A+(C-A)*.86, .0235, .0042, 9, '#b3261b|matte'); between((s*.10, .655, -.495), (s*.142, .655, -.495), [(0, 0), (.011, 0), (.013, .3), (.013, .8), (.008, 1), (0, 1)], CASE, 12); between((s*.10, .345, -.645), (s*.142, .345, -.645), [(0, 0), (.012, 0), (.012, .9), (0, 1)], CASE, 12)
    # side panel: a pressed, painted lid with a line round it
    E = [(-.13, .685), (-.10, .60), (-.155, .50), (-.30, .515), (-.44, .605), (-.46, .665), (-.30, .69)]; ring = through([(0, y, z) for z, y in E+E[:1]], 40)[:-1]; c = Vector((0, .605, -.27)); rows = []
    for k, o in ((1, 0), (.985, .007), (.93, .0115), (.80, .0125), (.77, .0105), (.74, .0125), (.4, .016), (.001, .017)): rows.append([(s*(.103+o), c.y+(p.y-c.y)*k, c.z+(p.z-c.z)*k) for p in ring])
    sheet(rows, PAINT, closed=True, out=(0, .6, -.27)); rows and tube([(s*(.1175), c.y+(p.y-c.y)*.62, c.z+(p.z-c.z)*.62) for p in ring[21:36]], .0024, TRIM, 5)
    # foot rests, for two
    tube([(s*.09, .27, .02), (s*.225, .275, .02)], .008, IRON, 8); lathe([(0, 0), (.0155, 0)]+[(.0165+.0018*(i % 2), .006+i*.0065) for i in range(14)]+[(.018, .098), (0, .102)], RUB, 14, (s*.125, .275, .02), rz=-s*pi/2); tube([(s*.10, .33, -.38), (s*.112, .35, -.43), (s*.19, .355, -.44)], .008, IRON, 8, soft=8); lathe([(0, 0), (.013, 0), (.014, .004), (.014, .06), (0, .063)], RUB, 12, (s*.13, .355, -.44), rz=-s*pi/2)
    # crash bar
    tube([(s*.02, .60, .40), (s*.12, .575, .40), (s*.205, .52, .395), (s*.215, .43, .36), (s*.17, .31, .28), (s*.05, .245, .205)], .0115, STEEL, 12, soft=34)
mirrored(sides)

# ---- engine
box((0, .285, .03), (.17, .19, .33), CASE, .035, 4); box((0, .355, -.07), (.15, .12, .16), CASE, .03, 3)
def covers(s):
    x = s*.085; lathe([(.105, -.01), (.105, .018), (.098, .03), (.07, .036), (.066, .032), (.03, .034), (0, .034)], CASE, 40, (x, .29, .085), rz=-s*pi/2); lathe([(.07, -.01), (.07, .016), (.062, .026), (0, .028)], CASE, 32, (x, .285, -.07), rz=-s*pi/2)
    for i in range(6): a = i/6*2*pi+.3; bolt((x+s*.021, .29+.094*sin(a), .085+.094*cos(a)), 'x' if s > 0 else '-x', .0055)
    for i in range(4): a = i/4*2*pi+.6; bolt((x+s*.018, .285+.059*sin(a), -.07+.059*cos(a)), 'x' if s > 0 else '-x', .005)
mirrored(covers)
up = lambda t: .125-.05*t # the cylinder leans forward a little less than the frame
box((0, .51, .115), (.105, .22, .105), '#4c5053|matte', .012, 2, rx=-.0)
for i in range(11): k = 1-.16*max(0, i-7)/3; box((0, (.40+i*.0190), .115), (.178*k, .0052, .172*k), '#6a6f72|matte', .0024, 1)
box((0, .630, .115), (.105, .04, .11), CASE, .012, 3); lathe([(.03, 0), (.03, .008), (.022, .014), (0, .015)], CASE, 20, (0, .650, .115))
for s in (-1, 1):
    for z in (.075, .155): bolt((s*.04, .651, z), 'y', .0065)
tube([(.05, .56, .165), (.075, .60, .20), (.07, .69, .17), (.04, .75, .08)], .0042, FLAT, 6, soft=16); lathe([(0, 0), (.009, 0), (.011, .01), (.009, .034), (.005, .04), (0, .04)], RUB, 10, (.055, .56, .16), rz=-.9)
box((0, .52, -.005), (.06, .075, .08), '#66696c|matte', .014, 2); lathe([(.026, 0), (.026, .04), (.021, .044), (.021, .075)], RUB, 18, (0, .535, -.035), rx=-pi/2); box((0, .565, -.165), (.135, .15, .115), IRON, .02, 3); tube([(-.03, .545, -.01), (-.075, .60, .06), (-.045, .755, .2)], .0035, FLAT, 5, soft=12)
tube([(-.105, .31, -.11), (-.135, .32, -.12), (-.15, .39, -.18), (-.155, .455, -.195)], .0085, STEEL, 8, soft=12); tube([(-.145, .455, -.195), (-.195, .46, -.20)], .0115, RUB, 10) # kick start
tube([(-.10, .27, .12), (-.145, .262, .14), (-.15, .262, .2)], .0065, STEEL, 8, soft=8); lathe([(0, 0), (.0095, 0), (.0095, .032), (0, .034)], RUB, 10, (-.145, .264, .2), rz=pi/2) # gear pedal
tube([(.10, .245, -.02), (.15, .25, .06), (.155, .262, .19)], .0065, STEEL, 8, soft=8); box((.158, .268, .2), (.034, .01, .03), RUB, .003) # brake pedal
tube([(-.085, .245, -.06), (-.12, .20, -.09), (-.2, .045, -.16)], .0085, IRON, 8, soft=10); box((-.207, .036, -.165), (.05, .008, .035), IRON, .003, rz=.3) # side stand

# ---- chain case, exhaust
rows = []
for x, k in ((-.104, .96), (-.108, 1), (-.126, 1), (-.131, .95), (-.132, .5), (-.132, .01)):
    ring = [(cos(a), sin(a)) for a in [i/40*2*pi for i in range(40)]]; r = []
    for c, s in ring: z = (-.62 if c < 0 else -.10); rad = .062 if c < 0 else .046; r.append((x, .315+rad*k*s, -.36+(z+.36)*k+rad*k*c))
    rows.append(r)
sheet(rows, '#232427|matte', closed=True, out=(-.115, .315, -.36)); bolt((-.133, .33, -.30), '-x', .006)
tube([(.03, .565, .185), (.045, .555, .25), (.085, .47, .285), (.118, .33, .25), (.135, .245, .12), (.142, .232, -.08), (.147, .245, -.26)], lambda t: .0185, '#b8a48c|chrome', 14, soft=48); lathe([(.021, 0), (.028, .002), (.028, .012), (.021, .014)], CASE, 18, (.032, .562, .19), rx=pi/2+.2)
sil = lambda a, b, p, m, g=28: between(a, b, p, m, g); s0, s1 = (.147, .243, -.24), (.158, .335, -.90)
sil(s0, s1, [(.018, 0), (.021, .02), (.040, .16), (.044, .2), (.045, .84), (.042, .86), (.042, .875), (.038, .95), (.030, .985), (.024, 1), (.017, 1), (.016, .93), (0, .93)], STEEL)
for q in (.21, .83): d = Vector(s1)-Vector(s0); between(Vector(s0)+d*q, Vector(s0)+d*(q+.012), [(.044, 0), (.0475, .1), (.0475, .9), (.044, 1)], STEEL, 28)
def shield(): # a guard against burns, with slots
    d = Vector(s1)-Vector(s0); rows = []
    for i in range(25):
        t = .27+.44*i/24; c = Vector(s0)+d*t; e = 1-(abs(i/12-1))**6*.35; rows.append([(c.x+.053*cos(a), c.y+.053*sin(a), c.z) for a in [(-.75+1.75*j/10)*e+.12 for j in range(11)]])
    shell(sheet(rows, STEEL, out=tuple(Vector(s0)+d*.5)), .002, .0008, 1)
    for i in range(6): t = .33+.32*i/5; c = Vector(s0)+d*t; tube([(c.x+.0542*cos(a), c.y+.0542*sin(a), c.z-.012*j) for j, a in enumerate((-.3, .05, .4, .72))], .0026, FLAT, 5)
shield(); tube([(.12, .40, -.62), (.14, .355, -.62)], .007, IRON, 6)

# ---- seat for two, piping, rail
sw, st = track((-.92, .001), (-.915, .06), (-.89, .095), (-.80, .118), (-.62, .126), (-.45, .134), (-.30, .122), (-.18, .092), (-.12, .072), (-.10, .05), (-.095, .001)), track((-.92, .80), (-.85, .826), (-.70, .824), (-.56, .806), (-.44, .772), (-.30, .765), (-.18, .782), (-.095, .795))
sb = track((-.92, .765), (-.6, .725), (-.4, .70), (-.2, .725), (-.095, .765))
def seat(z, a, g=0):
    c, s = cos(a), sin(a); t, b, w = st(z), sb(z), sw(z); m = b+(t-b)*.45; y = m+((t-m) if s > 0 else (m-b))*sgn(abs(s)**.5, s); x = w*sgn(abs(c)**.42, c)
    if s > .2 and -.86 < z < -.2: k = abs(cos((z+.2)*pi/.055)); y -= .0055*(1-k)**4*min(1, (s-.2)*2)
    return (x+g*c, y+g*s, z)
ZS = sorted([-.92+.825*(.5-.5*cos(pi*i/16)) for i in range(17)]+[-.86+.66*i/96 for i in range(97)]); loft(ZS, seat, SEAT, 44, (0, .76, -.5))
for s in (1, -1): tube([seat(z, .12 if s > 0 else pi-.12, .001) for z in [-.905+.79*i/50 for i in range(51)]], .0038, 'piping|leather', 6)
box((0, .715, -.52), (.19, .02, .74), IRON, .006, rx=.03); tube([seat(-.535, .02+(pi-.04)*i/20, .003) for i in range(21)], .006, RUB, 6)
tube([(.118, .70, -.60), (.146, .755, -.70), (.142, .835, -.90), (.10, .85, -.975), (0, .853, -.99), (-.10, .85, -.975), (-.142, .835, -.90), (-.146, .755, -.70), (-.118, .70, -.60)], .0095, STEEL, 12, soft=50)

# ---- mudguards
def guard(c, r, w, a0, a1, m, n=34, flat=.35):
    rows = []
    for i in range(n+1):
        a = a0+(a1-a0)*i/n; k = 1-.25*max(0, (abs(i/n*2-1)-.86)/.14)**2; rows.append([(x*k, c[1]+(r+u)*sin(a), c[0]+(r+u)*cos(a)) for x, u in [(sgn(1, q)*w*abs(q)**.8, .020*(1-abs(q)**2.6)-.018*max(0, abs(q)-.9)/.1) for q in [j/8-1 for j in range(17)]]])
    return shell(sheet(rows, m, out=(0, c[1], c[0])), .003, .001, 1, inner=BLACK)
guard(F, .333, .056, .42, 2.62, PAINT); guard(B, .345, .068, .62, 2.9, BLACK)
for s in (1, -1):
    for a in (1.05, 2.35): tube([(s*.068, .325, .725), (s*.062, F[1]+.325*sin(a), F[0]+.325*cos(a)), (s*.045, F[1]+.349*sin(a), F[0]+.349*cos(a))], .0042, STEEL, 6)
# tail: a painted hump under the seat with the lamp
rows = []
for i in range(17):
    v = i/16; z = -.70-.285*v; w = .112-.030*v**2; t = .755-.012*v; b = .66+.012*v; e = 1 if v < .95 else .93; rows.append([(w*e*sgn(abs(cos(a))**.4, cos(a)), (t+b)/2+(t-b)/2*e*sgn(abs(sin(a))**.45, sin(a)), z) for a in [j/28*2*pi for j in range(28)]])
rows.append([(0, .713, -.986)]*28); sheet(rows, PAINT, closed=True, out=(0, .71, -.85))
box((0, .705, -.988), (.125, .07, .022), BLACK, .009, 2); box((0, .706, -1.0), (.112, .058, .024), '#a3170f|light', .010, 3); [box((k*.018, .706, -1.0125), (.002, .05, .002), '#7c100b|light', .0005, 1) for k in range(-2, 3)]
tube([(0, .67, -.96), (0, .6, -1.0), (0, .5, -1.02)], .009, IRON, 8, soft=8); box((0, .56, -1.03), (.21, .148, .006), BLACK, .003); box((0, .465, -1.035), (.05, .02, .016), '#a3170f|light', .004)
def blink(p, d, s): # a stalk and an amber lamp. d: 1 to the front, -1 to the back
    tube([(s*.05, p[1], p[2]-d*.012), (s*(p[0]-.02), p[1], p[2]-d*.008)], .0062, BLACK, 8); q = pi/2*d
    lathe([(0, -.036), (.012, -.034), (.026, -.018), (.031, 0), (.031, .006)], BLACK, 20, (s*p[0], p[1], p[2]), rx=q); lathe([(.0295, .004), (.027, .014), (.016, .021), (0, .023)], '#e8862a|light', 20, (s*p[0], p[1], p[2]), rx=q)
mirrored(lambda s: (blink((.13, .66, -.985), -1, s), blink((.17, .84, .535), 1, s)))

# ---- fork, clamps, headlamp, clocks
def fork(s):
    a, b = (s*.078, .29, .728), (s*.078, .955, .43); P = lambda t: tuple(Vector(a)+(Vector(b)-Vector(a))*t); between(P(0), P(.42), [(0, 0), (.019, 0), (.023, .05), (.023, .9), (.026, .92), (.026, 1), (.017, 1)], '#7b8083|matte', 18)
    between(P(.42), P(.66), [(.021, 0)]+[(.030 if i % 2 else .0235, .04+.92*i/18) for i in range(19)]+[(.021, 1)], RUB, 18); between(P(.66), P(1.0), [(.0185, 0), (.0185, .98), (.012, 1), (0, 1)], STEEL, 18)
    lathe([(0, 0), (.0125, 0), (.0125, .012), (0, .013)], GREY, 6, (s*.092, .31, .72), rz=-s*pi/2); lathe([(0, 0), (.013, 0), (.013, .004), (0, .005)], '#e8862a|light', 14, (s*.103, .52, .625), rz=-s*pi/2)
mirrored(fork); between((0, .765, .515), (0, .795, .502), [(0, 0), (.05, 0), (.05, 1), (0, 1)], BLACK, 20)
for y, z in ((.76, .517), (.935, .439)): box((0, y, z), (.205, .024, .062), CASE if y > .9 else BLACK, .010, 3, rx=-.42)
def lens(x, y, z, r):
    f = lambda prof, m, seg=40: lathe(prof, m, seg, (x, y, z), rx=pi/2)
    f([(0, -r*1.25), (r*.45, -r*1.18), (r*.82, -r*.85), (r*1.02, -r*.4), (r*1.07, -.004)], PAINT); f([(r*1.07, -.006), (r*1.13, -.002), (r*1.15, r*.1), (r*1.11, r*.19), (r*1.03, r*.22), (r*.975, r*.18), (r*.96, r*.11)], STEEL)
    f([(r*.965, r*.12), (r*.8, r*.23), (r*.5, r*.32), (r*.2, r*.36), (0, r*.365)], 'lamp|light')
    for i in range(-5, 6):
        w = r*.93; px = i*w/5.6; h = math.sqrt(max(0, w*w-px*px)); tube([(x+px, y+(k/4-1)*h*.98, z+r*(.365-.24*(hyp(px, (k/4-1)*h*.98)/r)**2.2)+.0005) for k in range(9)], r*.02, 'lamp|light', 4, caps=False)
lens(0, .862, .545, .084); [tube([(s*.098, .862, .53), (s*.078, .862, .475)], .009, BLACK, 8) for s in (1, -1)]
for s in (1, -1): # two clocks
    o = (s*.052, .985, .452); lathe([(0, -.045), (.03, -.043), (.043, -.028), (.046, 0), (.046, .006), (.0425, .009), (.040, .004)], '#1f2022|matte', 28, o, rx=-.62); lathe([(0, .003), (.040, .003)], '#ece9dc|matte', 28, o, rx=-.62); lathe([(.0425, .0085), (.045, .0095), (.0475, .006), (.0465, 0)], STEEL, 28, o, rx=-.62)
    for i in range(9): a = -2.2+4.4*i/8; q = lathe([(0, .0036), (.0022, .0036)], FLAT, 6, (0, 0, 0)); q.data.transform(Matrix.Translation(V((sin(a)*.032, 0, cos(a)*.032)))); turn(q, o, rx=-.62)
    q = box((0, .0045, .012), (.0022, .001, .034), '#c4201a|matte', 0); turn(q, o, rx=-.62, ry=0)
# ---- handlebar with grips, levers, switches, mirrors, cables. The middle of a grip is at .32, 1.024, .268
tube([(-.375, 1.0195, .232), (-.26, 1.0285, .307), (-.17, 1.03, .345), (-.09, .985, .405), (-.04, .972, .415), (.04, .972, .415), (.09, .985, .405), (.17, 1.03, .345), (.26, 1.0285, .307), (.375, 1.0195, .232)], .0108, STEEL, 12, soft=70); [box((s*.035, .962, .418), (.026, .03, .036), CASE, .006) for s in (1, -1)]
def hand(s):
    a, b = Vector((s*.268, 1.028, .302)), Vector((s*.376, 1.0194, .2315)); between(a, b, [(.012, 0), (.021, .01), (.021, .04), (.0165, .06)]+[(.0168+.0016*(i % 2), .08+i*.042) for i in range(21)]+[(.0195, .95), (.0195, .985), (.012, 1), (0, 1)], RUB, 16)
    box((s*.238, 1.031, .319), (.046, .036, .036), IRON, .008, 3, ry=s*.55); box((s*.232, 1.046, .306), (.012, .008, .01), '#a8261e|matte' if s > 0 else '#d8d8d0|matte', .002)
    tube([(s*.232, 1.028, .345), (s*.262, 1.024, .362), (s*.32, 1.018, .327), (s*.385, 1.012, .272)], lambda t: .0055+.002*(t > .93), GREY, 8, soft=18)
    tube([(s*.215, 1.035, .335), (s*.215, 1.09, .335), (s*.25, 1.17, .34), (s*.29, 1.205, .345)], .0052, STEEL, 8, soft=14); rows = []
    for d, k in ((.0, .92), (.004, .99), (.010, 1), (.018, .9), (.025, .62), (.028, .25), (.0285, .001)): rows.append([(s*.305+.060*k*cos(a), 1.225+.044*k*sgn(abs(sin(a))**.8, sin(a)), .338+d) for a in [i/28*2*pi for i in range(28)]])
    sheet(rows, BLACK, closed=True, out=(s*.305, 1.225, .35)); g = [(s*.305+.0545*cos(a), 1.225+.039*sgn(abs(sin(a))**.8, sin(a)), .339) for a in [i/28*2*pi for i in range(28)]]; sheet([g, [(s*.305, 1.225, .339)]*28], '#b4c0c6|chrome', closed=True, out=(s*.305, 1.225, .4))
    tube([(s*.225, 1.02, .35), (s*.16, .97, .47), (s*.06, .86, .47), (s*.05, .74, .40)], .0038, FLAT, 6, soft=16)
mirrored(hand); tube([(.21, 1.015, .35), (.15, .95, .56), (.10, .7, .60), (.06, .42, .69), (.055, .36, .705)], .0036, FLAT, 6, soft=22)
# sari guard beside the back wheel, as every village bike has
G = [(-.118, .625, -.60), (-.128, .60, -.86), (-.128, .47, -.93), (-.125, .385, -.86), (-.122, .37, -.70)]; tube(G, .0058, STEEL, 8, soft=24); [tube([(-.123, .612, -.66-i*.05), (-.125, .385, -.72-i*.045)], .0036, STEEL, 6) for i in range(4)]
body = finish('bike', levels=(.6, .17), samples=64)

# ---- a wheel at 0 0 0: r .31 and .09 wide, the axle along x; wire spokes, a drum and an alloy rim
T = .045
prof = [(.243, -.026), (.25, -.034), (.264, -.0415), (.28, -T), (.293, -.0425), (.302, -.034), (.3065, -.024), (.3085, -.016), (.3095, -.012), (.3055, -.0105), (.3055, -.0075), (.3102, -.006), (.3105, 0)]; prof = prof+[(r, -x) for r, x in reversed(prof[:-1])]
lathe(prof, '#1c1c1f|tyre', 72, rz=-pi/2); rim = [(.247, -.027), (.243, -.0305), (.236, -.029), (.233, -.021), (.226, -.013), (.223, 0)]; lathe(rim+[(r, -x) for r, x in reversed(rim[:-1])], 'rim|rim', 56, rz=-pi/2)
for s in (-1, 1):
    for i in range(44): a = (i+(s > 0)*.5)/44*2*pi; r = .3005; o = box((0, 0, 0), (.022, .009, .024), '#1c1c1f|tyre', .0016, 1); o.data.transform(Matrix.Translation(V((s*.026, r*sin(a), r*cos(a)))) @ Matrix.Rotation(a-pi/2, 4, 'X').inverted() @ Matrix.Rotation(s*.5, 4, 'Y'))
lathe([(0, -.05), (.012, -.05), (.012, -.040), (.030, -.038), (.066, -.034), (.074, -.028), (.074, -.018), (.066, -.016), (.066, .012), (.074, .014), (.074, .024), (.058, .030), (.028, .034), (.012, .038), (.012, .05), (0, .05)], '#6f7477|matte', 40, rz=-pi/2)
for i in range(36):
    s = 1 if i % 2 else -1; a = i/36*2*pi; q = a+(.42 if (i//2) % 2 else -.42); tube([(s*.021, .071*sin(q), .071*cos(q)), (s*.004, .226*sin(a), .226*cos(a))], .0017, 'spoke|chrome', 5, caps=False); lathe([(0, 0), (.0034, 0), (.003, .012), (0, .012)], GREY, 6, (0, 0, 0)).data.transform(Matrix.Translation(V((s*.003, .214*sin(a), .214*cos(a)))) @ Matrix.Rotation(a-pi/2, 4, 'X').inverted())
wheel = finish('wheel', levels=(.55, .2), samples=48, reach=.12, ground=False)
export(os.path.abspath(args[0]), body+wheel)
if len(args) > 1:
    import preview; preview.ROLE.update(paint='#1f4f9e', trim='#e6e0d0', seat='#1b1b1e', piping='#8d9296', spoke='#c4c8cb'); preview.show(args[1], 'bike', body[0], wheel[0], [(0, F[0]), (0, B[0])], R, views=((1.9, 1.15, 1.7), (-1.9, 1.1, -1.6), (2.6, .8, 0), (.75, 1.35, -.45)), at=(0, .6, -.02))
