"""Workshop meshes. Model in metre-based warehouse coordinates, save as Blender Z-up."""
import bpy,bmesh,math,json,base64
from pathlib import Path
from mathutils import Matrix,Vector,Euler
import numpy as np
from math import pi,cos,sin
D=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
palette={'paint':0xffbd04,'black':0x171e27,'cast':0x37414b,'steel':0x89929a,'chrome':0xc9d1d5,
         'rubber':0x16191c,'grip':0x25292b,'trim':0x4e5661,'light':0xffefd2,'rear':0xed2c13,
         'orange':0xff7f09,'glass':0x2f495b,'seat':0x292f33,'hi':0xedece7,'cold':0x459abc}
materials={}
for key,color in palette.items():
    mat=bpy.data.materials.new(key)
    mat.diffuse_color=tuple(((color>>k&255)/255)**2.2 for k in (16,8,0))+(1.,)
    mat.roughness=.28 if key in ('paint','chrome','glass') else .61
    mat.metallic=.88 if key in ('chrome','steel') else .16
    materials[key]=mat
def new(label,origin=(0,0,0),parent=None):
    global model,resource,offset
    model=label;offset=origin;resource=bmesh.new()
    parts[model]=(resource,origin,parent)
def part(bm,mat,pos,rot=(0,0,0),radius=0,segments=2):
    if radius:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=radius,segments=segments,affect='EDGES',clamp_overlap=True)
    bm.transform(Matrix.Translation(Vector(pos))@(Euler(rot).to_matrix().to_4x4() if type(rot)==tuple else rot))
    copy={v:resource.verts.new(v.co) for v in bm.verts}
    for f in bm.faces:
        face=resource.faces.new([copy[v] for v in f.verts]);face.material_index=list(palette).index(mat)
        face.smooth=f.smooth
    bm.free()
def box(mat,pos,dims,r=0,rot=(0,0,0),seg=2):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Diagonal((*dims,1)))
    part(bm,mat,pos,rot,r,seg)
def axle(mat,pos,r,d,axis='x',edge=0,n=24):
    bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r,depth=d)
    for f in bm.faces:f.smooth=len(f.verts)==4
    part(bm,mat,pos,{'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis],edge)
def rod(mat,start,end,r,n=12):
    diff=Vector(end)-Vector(start)
    bm=bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r,depth=diff.length)
    for f in bm.faces:f.smooth=len(f.verts)==4
    part(bm,mat,(Vector(start)+Vector(end))*.5,Vector((0,0,1)).rotation_difference(diff.normalized()).to_matrix().to_4x4())
def path(mat,pts,r):
    for a,b in zip(pts,pts[1:]):rod(mat,a,b,r)
def hoop(mat,pos,axis,r,t,n=32):
    bm=bmesh.new()
    rings=[]
    for i in range(n):
        a=i*2*pi/n
        rings.append([bm.verts.new(((r+cos(j*pi/5)*t)*cos(a),(r+cos(j*pi/5)*t)*sin(a),sin(j*pi/5)*t)) for j in range(10)])
    for i in range(n):
        for j in range(10):
            bm.faces.new((rings[i-1][j-1],rings[i][j-1],rings[i][j],rings[i-1][j])).smooth=True
    part(bm,mat,pos,{'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis])
def shell(mat,outline,width,r=.03):
    bm=bmesh.new()
    a,b=([bm.verts.new((k*width/2,y,z)) for z,y in outline] for k in (-1,1))
    bm.faces.new(a);bm.faces.new(b[::-1])
    for i in range(len(a)):bm.faces.new([a[i],b[i],b[i-1],a[i-1]])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    part(bm,mat,(0,0,0),radius=r,segments=4)

parts={}
smooth=set() # models with automatic hard edges instead of flat bevels
new('Chassis')
box('cast',(0,.346,-.161),(1.087,.337,2.055),.067,seg=4)
shell('paint',[(-1.352,.463),(-1.274,.305),(-1.077,.256),(-.998,.532),(-.655,.658),(-.437,.482),(-.327,.312),(.136,.312),(.147,.893),(-.202,.976),(-.898,1.05),(-1.238,.952),(-1.345,.663)],1.182,.052)
box('black',(0,.978,-.857),(1.139,.169,.809),.076,seg=5)
box('paint',(0,1.083,-.897),(1.097,.177,.679),.072,seg=5)
box('cast',(0,.57,.389),(1.149,.126,.772),.022)
box('rubber',(0,.642,.318),(.781,.028,.491),.008)
box('black',(0,.885,.736),(.909,.55,.182),.043)
box('trim',(0,1.156,.71),(.909,.077,.204),.025)
box('paint',(0,.754,-1.31),(.941,.106,.071),.022)
box('black',(0,.58,-1.333),(.754,.184,.057),.019)
for j in range(6):box('grip',(0,.506+j*.026,-1.366),(.677,.007,.019))
for s in (-1,1):
    x=s*.589
    box('black',(x,.413,.278),(.044,.318,.548),.013)
    for y in (.277,.509):
        box('trim',(x*1.042,y,.274),(.127,.042,.469),.012)
        for k in range(12):box('rubber',(x*1.056,y+.022,.079+k*.035),(.092,.006,.013))
    box('paint',(s*.494,.687,.717),(.302,.15,.706),.044,seg=4)
    box('paint',(s*.494,.578,.429),(.299,.307,.14),.037,(.47,0,0),4)
    box('black',(x,.766,-.532),(.046,.24,.973),.018)
    for p in range(6):box('trim',(x*1.046,.77,-.96+p*.075),(.031,.135,.029),.007,(.183,0,0))
    box('cast',(s*.455,.925,-1.251),(.202,.181,.126),.038)
    box('rear',(s*.455,.955,-1.318),(.151,.057,.028),.011)
    box('orange',(s*.455,.882,-1.318),(.151,.039,.029),.008)
    box('black',(s*.515,1.625,-.621),(.082,1.232,.117),.012)
    box('black',(s*.507,1.617,.666),(.086,1.234,.112),.013,(-.159,0,0))
    box('black',(s*.507,1.018,.672),(.08,.378,.129),.019)
    path('grip',[(s*.496,1.223,.675),(s*.499,1.284,.538),(s*.499,1.665,.474),(s*.501,1.722,.551)],.019)
    box('cast',(s*.509,2.207,-.014),(.101,.104,1.511),.021)
    box('trim',(s*.524,2.076,.605),(.166,.118,.126),.019)
    box('light',(s*.524,2.079,.67),(.125,.079,.014),.005)
    rod('black',(s*.513,1.93,.61),(s*.646,1.906,.604),.014)
    box('black',(s*.672,1.82,.601),(.181,.235,.064),.026,(0,s*.3,0))
    box('chrome',(s*.657,1.82,.569),(.148,.195,.012),.005,(0,s*.3,0))
    for k in [1.3,1.89]:axle('steel',(s*.561,k,-.622),.014,.012,'x',0,8)
    for j in range(4):box('rubber',(s*.162,.662,.436+j*.013),(.104,.012,.009))
    box('black',(s*.253,1.189,-.167),(.059,.312,.052),.013)
    box('seat',(s*.268,1.327,-.144),(.089,.067,.358),.03)
for z in (-.706,.629):box('black',(0,2.201,z),(1.032,.111,.135),.028)
for j in range(-3,4):box('cast',(j*.134,2.221,-.024),(.049,.047,1.268),.012)
box('black',(0,1.001,-.189),(.538,.131,.535),.043)
box('seat',(0,1.083,-.178),(.496,.115,.526),.052,seg=4)
box('seat',(0,1.326,-.421),(.509,.586,.151),.067,(-.109,0,0),5)
box('seat',(0,1.646,-.482),(.356,.171,.132),.056)
for i in (-1,1):
    box('trim',(i*.205,1.347,-.362),(.092,.431,.094),.034,(-.105,0,0))
rod('black',(0,.869,.664),(0,1.453,.276),.036)
box('trim',(-.275,1.21,.583),(.227,.195,.108),.022,(-.512,0,0))
box('glass',(-.275,1.238,.531),(.193,.141,.012),.003,(-.512,0,0))
for i in range(3):box('cold',(-.287,1.25+i*.02,.522-i*.012),(.156-.037*i,.01,.013))
for i in range(3):
    rod('chrome',(.317+i*.043,1.048,.353),(.317+i*.043,1.329,.238),.008)
    axle('grip',(.317+i*.043,1.335,.237),.021,.067,'y',.008)
axle('black',(-.377,2.291,-.661),.079,.084,'y',.009)
axle('orange',(-.377,2.375,-.661),.063,.127,'y',.012)
new('Steering',(0,1.454,.263),'Chassis')
hoop('grip',(0,0,0),'y',.144,.014)
axle('black',(0,0,0),.059,.047,'y',.009)
for j in range(3):
    a=j*2*pi/3;rod('cast',(0,0,0),(.145*cos(a),0,.145*sin(a)),.014)
axle('black',(-.118,.027,.075),.024,.053,'y',.009)
for s in (-1,1):
    new('Wheel'+str(s),(s*.516,.301,.753),'Chassis')
    axle('rubber',(0,0,0),.293,.224,'x',.026,48)
    for n in range(32):
        a=n*pi/16
        for k in (-1,1):box('grip',(.047*k,.289*cos(a),.289*sin(a)),(.092,.02,.034),0,(a,0,0))
    for rr in (.242,.267,.179):hoop('grip',(s*.11,0,0),'x',rr,.003)
    axle('cast',(s*.107,0,0),.167,.033,'x',.008,36)
    axle('steel',(s*.124,0,0),.141,.031,'x',.007,36)
    axle('black',(s*.147,0,0),.082,.04,'x',.006)
    for j in range(8):axle('chrome',(s*.15,.109*cos(j*pi/4),.109*sin(j*pi/4)),.012,.022,'x',0,6)
new('Mast',(0,.15,1.115),'Chassis')
for s in (-1,1):
    x=s*.437
    box('cast',(x,1.421,0),(.132,2.985,.149),.009)
    box('black',(x,1.422,.079),(.081,2.916,.023),.008)
    box('steel',(x-.048*s,1.423,.092),(.009,2.846,.014))
    axle('black',(.331*s,.694,0),.051,1.479,'y',.008)
    axle('chrome',(.331*s,2.138,0),.032,1.415,'y')
    axle('trim',(.27*s,2.78,.038),.102,.043,'x',.009)
    for z in [-.066,.144]:box('grip',(.27*s,1.533,z),(.029,2.49,.028))
    for n in range(48):box('steel',(.269*s,.387+n*.049,-.082),(.022,.018,.005))
    path('rubber',[(s*.374,.531,-.041),(s*.358,.306,-.22),(s*.346,.263,-.351)],.02)
for y in (.164,2.61,2.853):box('cast',(0,y,0),(.911,.095,.123),.013)
new('Carriage',(0,-.15,0),'Mast')
for y in (.124,.551,.923):box('cast',(0,y,.083),(1.049,.055,.064),.009)
for s in (-1,1):
    for x in (.492,.358,.131):box('cast',(x*s,.517,.083),(.032,.833,.057),.004)
    for y in (.193,.502):
        axle('steel',(.427*s,y,.055),.069,.164,'x',.007)
    box('black',(.224*s,.345,.137),(.116,.541,.055),.007)
    box('steel',(.224*s,.097,.854),(.113,.052,1.263),.006)
    box('steel',(.224*s,.097,.177),(.113,.052,.123),.006)
    box('paint',(.224*s,.623,.135),(.085,.026,.046),.006)
# Tractive unit for the articulated trailers. Fifth wheel is the local origin,
# the cab faces -X. The shell is lofted through rounded horizontal sections.
new('Tractor',(-11.42,0.,6.0))
smooth.add('Tractor')
def curve(rows,y):
    for (a,*u),(b,*v) in zip(rows,rows[1:]):
        if y<=b or (b,*v)==rows[-1]:
            t=max(0,min(1,(y-a)/(b-a)));t=t*t*(3-2*t)
            return [p+(q-p)*t for p,q in zip(u,v)]
# height: front, rear, half width, front corner radius
CAB=[(-.46,-4.63,-3.93,1.19,.20),(-.30,-4.70,-3.93,1.235,.24),(.10,-4.735,-2.36,1.242,.27),(.95,-4.735,-2.36,1.245,.29),(1.26,-4.70,-2.36,1.245,.31),
     (2.20,-4.47,-2.36,1.225,.33),(2.46,-4.36,-2.36,1.205,.36),(2.78,-4.02,-2.36,1.16,.40),(3.02,-3.42,-2.36,1.08,.40)]
def skin(y,s,off=0,table=CAB):
    f,b,w,r=curve(table,y);k=1 if s>=0 else -1;s=abs(s)
    if s<w-r:x,z,nx,nz=f,s,-1,0
    elif s<w-r+r*pi/2:
        a=(s-w+r)/r;x,z,nx,nz=f+r-r*cos(a),w-r+r*sin(a),-cos(a),sin(a)
    else:x,z,nx,nz=min(b,f+r+s-(w-r+r*pi/2)),w,0,1
    return Vector((x+nx*off,y,k*(z+nz*off)))
def side(y,x):
    f,b,w,r=curve(CAB,y);return w-r+r*pi/2+x-(f+r)
def patch(mat,y0,y1,s0,s1,off,ny=6,ns=10,edge=.012,wrap=True):
    """Panel that follows the shell. s may be numbers or functions of the height."""
    bm=bmesh.new();S=lambda s,y:s(y) if callable(s) else s
    ys=[y0+(y1-y0)*i/ny for i in range(ny+1)]
    rows=[[bm.verts.new(skin(y,S(s0,y)+(S(s1,y)-S(s0,y))*j/ns,off)) for j in range(ns+1)] for y in ys]
    def quad(*v):
        bm.faces.new(v)
    for a,b in zip(rows,rows[1:]):
        for j in range(ns):quad(a[j],a[j+1],b[j+1],b[j])
    if wrap:
        rim=rows[0]+[r[-1] for r in rows[1:-1]]+rows[-1][::-1]+[r[0] for r in rows[1:-1]][::-1]
        inner=[]
        for i,y in enumerate([y0]*(ns+1)+ys[1:-1]+[y1]*(ns+1)+ys[1:-1][::-1]):
            v=rim[i].co;inner.append(bm.verts.new((v.x+edge*1.5 if abs(v.z)<1.0 else v.x,v.y,v.z-math.copysign(edge*1.5,v.z) if abs(v.z)>=1.0 else v.z)))
        n=len(rim)
        for i in range(n):quad(rim[i],inner[i],inner[(i+1)%n],rim[(i+1)%n])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    c=sum((f.normal.dot(f.calc_center_median()-Vector((-3.4,f.calc_center_median().y,0))) for f in list(bm.faces)[:ny*ns]))
    if c<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    part(bm,mat,(0,0,0))
def loft(mat,heights,off=0,n=64,cap=True):
    bm=bmesh.new();rows=[]
    for y in heights:
        f,b,w,r=curve(CAB,y);L=side(y,b)
        half=[L*j/(n/2) for j in range(int(n/2)+1)]
        # Resolve the corner radius rather than the straight flank.
        keys=sorted(set([0,(w-r)*.5]+[w-r+r*pi/2*j/9 for j in range(10)]+[side(y,x) for x in (-3.9,-3.4,-2.9)]+[L]))
        pts=[skin(y,-s,off) for s in keys[::-1]]+[skin(y,s,off) for s in keys[1:]]
        rows.append([bm.verts.new(p) for p in pts])
    m=len(rows[0])
    for a,b in zip(rows,rows[1:]):
        for j in range(m):bm.faces.new((a[j],a[(j+1)%m],b[(j+1)%m],b[j]))
    if cap:bm.faces.new(rows[-1]);bm.faces.new(rows[0][::-1])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    part(bm,mat,(0,0,0))
loft('paint',[.10,.3,.5,.75,.95,1.1,1.26,1.5,1.75,2.0,2.2,2.33,2.46,2.6,2.7,2.78,2.86,2.93,2.98,3.02])
loft('black',[-.46,-.38,-.30,-.15,.0,.10],-.004)
# Glazing sits in a black mask. The mask joins windscreen and side windows.
patch('black',1.235,2.235,-1.17,1.17,.004,10,28)
patch('glass',1.30,2.17,-1.10,1.10,.010,10,28)
for k in (-1,1):
    lo=lambda y,k=k:k*side(y,-4.23+max(0,y-1.3)*.16);hi=lambda y,k=k:k*side(y,-3.13)
    patch('black',1.27,2.14,lambda y,k=k:k*side(y,-4.29+max(0,y-1.27)*.16),lambda y,k=k:k*side(y,-3.07),.004,6,8)
    patch('glass',1.33,2.08,lo,hi,.010,6,8)
    # Sleeper window, door gap, handle and side air deflector.
    for x,w in ((-3.01,.012),(-4.335,.012)):
        patch('black',.13,2.16,lambda y,x=x,k=k:k*side(y,x),lambda y,x=x,w=w,k=k:k*side(y,x+w),.002,8,1,wrap=False)
    for y in (.13,2.155):patch('black',y,y+.012,lambda q,k=k:k*side(q,-4.33),lambda q,k=k:k*side(q,-3.0),.002,1,8,wrap=False)
    patch('black',.93,1.02,lambda y,k=k:k*side(y,-3.33),lambda y,k=k:k*side(y,-3.10),.006,2,4)
    patch('trim',.955,.990,lambda y,k=k:k*side(y,-3.30),lambda y,k=k:k*side(y,-3.13),.032,2,4)
    patch('trim',.50,.60,lambda y,k=k:k*side(y,-4.25),lambda y,k=k:k*side(y,-2.45),.006,2,6)
    box('paint',(-2.10,1.55,k*1.205),(.56,2.72,.045),.02,(0,-k*.05,0),3)
    # Headlamp with separate main beam, dipped beam and daytime running light.
    patch('black',-.05,.23,k*.74,k*1.36,.008,5,12)
    patch('light',.165,.205,k*.80,k*1.30,.016,1,12)
    for s in (.86,1.02):
        p=skin(.055,k*s,.012);axle('chrome',p,.072,.02,'x',.006,20);axle('glass',p+Vector((-.012,0,0)),.052,.012,'x',.004,20)
    patch('orange',.02,.14,k*1.20,k*1.32,.016,2,4)
    patch('trim',-.36,-.16,k*.80,k*1.16,.006,3,6);axle('light',skin(-.26,k*.94,.012),.045,.02,'x',.005,16)
    # Mirrors on two arms.
    for y in (1.50,2.08):rod('black',(-4.31,y,k*1.23),(-4.44,y-.02,k*1.47),.02)
    box('black',(-4.45,1.86,k*1.50),(.13,.52,.23),.05,(0,k*.16,0),4);box('black',(-4.45,1.46,k*1.50),(.13,.21,.22),.045,(0,k*.16,0),4)
    box('chrome',(-4.383,1.86,k*1.495),(.008,.45,.18),.003,(0,k*.16,0));box('chrome',(-4.383,1.46,k*1.495),(.008,.16,.17),.003,(0,k*.16,0))
    # Entry steps ahead of the wheel arch.
    for i,y in enumerate((-.34,-.06)):
        box('trim',(-4.06,y,k*1.17),(.40,.05,.17),.012);box('grip',(-4.06,y+.028,k*1.18),(.36,.01,.13),0)
    box('black',(-4.02,-.13,k*1.07),(.34,.62,.06),.02)
    rod('chrome',(-4.31,.62,k*1.285),(-4.31,1.18,k*1.285),.013)
    # Front wing around the steered wheel, centre x=-3.21, y=-.657.
    def arch(cx,r,a0,a1,z0,z1,mat,t=.035,n=14):
        bm=bmesh.new();ring=[]
        for i in range(n+1):
            a=a0+(a1-a0)*i/n
            ring.append([bm.verts.new((cx+q*cos(a),-.657+q*sin(a),z)) for q,z in ((r,z0),(r+t,z0),(r+t,z1),(r,z1))])
        for a,b in zip(ring,ring[1:]):
            for j in range(4):bm.faces.new((a[j],a[(j+1)%4],b[(j+1)%4],b[j]))
        bm.faces.new(ring[0]);bm.faces.new(ring[-1][::-1])
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));part(bm,mat,(0,0,0))
    arch(-3.21,.625,.10,pi-.35,k*.80,k*1.245,'black')
    arch(-.15,.63,.25,pi-.25,k*.76,k*1.26,'black')
    # Tank, battery case and side skirt between the axles.
    box('steel',(-1.72,-.40,k*.94),(1.12,.60,.50),.13,seg=5)
    for x in (-2.02,-1.42):box('trim',(x,-.40,k*.94),(.05,.625,.525),.13,seg=5)
    axle('black',(-1.30,-.13,k*1.07),.06,.05,'y',.01)
    box('paint',(-1.70,-.36,k*1.225),(1.62,.60,.035),.015);box('trim',(-1.70,-.69,k*1.21),(1.62,.07,.05),.015)
    box('orange',(-1.70,-.16,k*1.245),(.10,.04,.012),.004)
    box('cast',(-1.05,-.255,k*.43),(5.3,.27,.075),.012)
    # Tail lamp cluster and air bellows at the drive axle.
    box('black',(.86,-.33,k*.98),(.07,.15,.40),.02);box('rear',(.90,-.33,k*1.04),(.02,.11,.17),.008);box('orange',(.90,-.33,k*.86),(.02,.11,.12),.008)
    axle('rubber',(.24,-.42,k*.43),.13,.24,'y',.03,20);axle('rubber',(-.54,-.42,k*.43),.13,.24,'y',.03,20)
# Grille: honeycomb ground, five blades and an upper trim bar.
patch('black',.30,1.13,-.80,.80,.006,8,18)
for j in range(5):patch('trim',.36+j*.145,.425+j*.145,-.76,.76,.026,2,18)
patch('chrome',1.095,1.125,-.80,.80,.020,1,18)
patch('trim',-.28,-.06,-.62,.62,.012,3,12)
for j in range(4):patch('black',-.255+j*.05,-.235+j*.05,-.58,.58,.018,1,12)
patch('hi',-.225,-.108,-.30,.30,.022,1,4)
# Smoked visor, wipers, roof lamps.
patch('black',2.235,2.44,-1.05,1.05,.085,4,24,.05)
for s in (-.52,.18):
    a=skin(1.29,s,.03);b=skin(1.40,s+.62,.026);rod('black',a,b,.010)
for s in (-.62,-.31,.31,.62):
    p=skin(2.62,s,.012);box('light',p,(.05,.06,.17),.018,(0,0,-.9))
for k in (-1,1):box('orange',(-3.0,3.05,k*.86),(.20,.07,.13),.03,seg=4)
# Rear wall, air and power lines, catwalk, fifth wheel.
box('trim',(-2.33,1.3,0),(.03,2.2,2.2),.01)
for z,m in ((-.22,'rear'),(-.08,'orange'),(.06,'grip'),(.20,'cold')):
    path(m,[(-2.31,.92,z),(-2.18,.66,z*1.1),(-1.94,.46,z*1.2),(-1.70,.52,z*1.2),(-1.52,.78,z)],.013)
box('steel',(-1.92,-.10,0),(.70,.035,.80),.006)
box('cast',(0,-.12,0),(.98,.06,.90),.03,seg=3)
hoop('cast',(0,-.115,0),'y',.40,.035);axle('grip',(0,-.085,0),.40,.012,'y',.002,40);axle('black',(0,-.09,0),.06,.04,'y',0,20)
for k in (-1,1):box('cast',(.06,-.20,k*.36),(.34,.16,.10),.02)
axle('cast',(-3.21,-.657,0),.075,1.7,'z');axle('cast',(-.15,-.657,0),.11,1.7,'z');axle('cast',(-.15,-.657,0),.24,.42,'z',.05,28)
for z in (-.4,.4):box('cast',(-3.25,-.5,z),(1.5,.05,.09),.012)
box('cast',(-3.6,-.22,0),(1.9,.30,.86),.06)

# ---- Four-axis palletiser with parallel links. X is the reach, Y is up.
smooth.update(['RobotBase','RobotColumn','RobotArm','RobotFore','RobotKnee','RobotRear','RobotTop','RobotWrist','RobotTool'])
def hull(ax,ay,ar,bx,by,br,n=12):
    d=math.hypot(bx-ax,by-ay);t=math.atan2(by-ay,bx-ax);k=math.acos((ar-br)/d)
    return [(ax+ar*cos(t+k+(2*pi-2*k)*i/n),ay+ar*sin(t+k+(2*pi-2*k)*i/n)) for i in range(n+1)]+[(bx+br*cos(t-k+2*k*i/n),by+br*sin(t-k+2*k*i/n)) for i in range(n+1)]
def plate(mat,outline,z,depth,r=.02,seg=3):
    bm=bmesh.new();a=[bm.verts.new((x,y,z-depth/2)) for x,y in outline];b=[bm.verts.new((x,y,z+depth/2)) for x,y in outline]
    bm.faces.new(a[::-1]);bm.faces.new(b)
    for i in range(len(a)):bm.faces.new((a[i-1],a[i],b[i],b[i-1]))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if r:
        rim=[e for f in bm.faces if len(f.verts)>4 for e in f.edges]
        bmesh.ops.bevel(bm,geom=list(set(rim)),offset=r,segments=seg,affect='EDGES',clamp_overlap=True)
    part(bm,mat,(0,0,0))
def bolts(x,y,z,r,n,size=.012,axis='z',mat='steel'):
    for i in range(n):
        a=2*pi*(i+.5)/n
        axle(mat,(x+r*cos(a),y+r*sin(a),z) if axis=='z' else (x+r*cos(a),y,z+r*sin(a)),size,.018,axis,0,6)
def motor(x,y,z,s,r=.085,l=.26):
    axle('black',(x,y,z+s*l/2),r,l,'z',.012,28)
    for i in range(7):hoop('grip',(x,y,z+s*(.05+i*l*.115)),'z',r,.005,24)
    axle('cast',(x,y,z+s*(l+.02)),r*.86,.05,'z',.014,24);box('black',(x,y+r,z+s*l*.55),(.09,.07,.10),.012)
    axle('trim',(x,y+r+.05,z+s*l*.55),.022,.05,'y',.004,12)
new('RobotBase',(0,0,0))
# Fabricated pedestal with gussets and dowelled foot plate, then the base casting.
box('trim',(0,.02,0),(1.22,.04,1.18),.006);box('cast',(0,.38,0),(.74,.70,.74),.012);box('trim',(0,.735,0),(.98,.05,.98),.008)
for a in range(4):
    c,s=cos(a*pi/2),sin(a*pi/2)
    for k in (-.22,.22):box('cast',(c*.44+s*k,.22,s*.44+c*k),(.20,.36,.022) if a%2==0 else (.022,.36,.20),.004)
    for k in (-1,1):axle('steel',(c*.53+s*k*.5,.052,s*.53+c*k*.48),.02,.03,'y',0,6)
axle('paint',(0,.80,0),.43,.09,'y',.02,48);axle('paint',(0,.885,0),.375,.10,'y',.018,48);bolts(0,.852,0,.40,12,.013,'y')
box('black',(-.43,.83,0),(.17,.15,.34),.02)
for i in range(3):axle('trim',(-.525,.83,-.1+i*.1),.028,.04,'x',.005,14)
new('RobotColumn',(0,.94,0),'RobotBase')
axle('black',(0,.035,0),.385,.10,'y',.012,48);axle('paint',(0,.125,0),.40,.10,'y',.03,48)
for z in (-.205,.205):plate('paint',[(-.36,.12),(-.40,.26),(-.30,.40),(-.10,.46),(.10,.64),(.28,.67),(.43,.57),(.46,.42),(.38,.12)],z,.11,.025)
box('paint',(-.03,.24,0),(.66,.20,.36),.03)
motor(-.17,.30,.26,1,.10,.30);axle('cast',(.28,.48,-.285),.19,.06,'z',.015,36);bolts(.28,.48,-.32,.15,10)
motor(.28,.48,-.30,-1,.095,.27)
# Gas counterbalance cylinder behind the column.
axle('black',(-.35,.36,-.02),.105,.44,'x',.03,32)
for x in (-.50,-.22):hoop('trim',(x,.36,-.02),'x',.106,.008,28)
for z in (-.07,.07):plate('paint',hull(-.06,.58,.055,-.06,.42,.075),z,.035,.008)
axle('steel',(-.06,.58,0),.030,.26,'z',.004,16)
box('hi',(.02,.30,.265),(.16,.07,.004),0);box('orange',(.40,.30,.264),(.06,.06,.004),0)
L1,L2=1.15,1.60
new('RobotArm',(.28,1.42,0),'RobotColumn')
plate('paint',hull(0,0,.185,L1,0,.145),0,.17,.035,4)
for z in (-.09,.09):
    plate('paint',hull(.20,0,.105,L1-.19,0,.078),z,.03,.012)
    plate('cast',hull(.27,0,.058,L1-.27,0,.042),z*1.13,.012,.004)
    for x in (.42,.62,.80):box('paint',(x,0,z*1.12),(.022,.10,.02),.004)
for x,r in ((0,.150),(L1,.115)):
    for k in (-1,1):axle('trim',(x,0,k*.105),r,.045,'z',.01,36);bolts(x,0,k*.13,r*.76,10)
path('black',[(-.20,.16,.21),(-.06,.21,.19),(.12,.185,.17),(L1*.45,.165,.165),(L1*.74,.155,.165)],.032)
for x in (.20,.52,.80):box('trim',(x,.16,.14),(.05,.085,.10),.01)
new('RobotFore',(0,0,0),'RobotArm')
plate('cast',hull(0,0,.135,.42,0,.105),0,.20,.03,4)
plate('cast',hull(.30,0,.098,L2,0,.058),0,.105,.028,4)
for z in (-.055,.055):plate('trim',hull(.50,0,.045,L2-.30,0,.026),z,.012,.004)
plate('paint',hull(-.24,0,.085,0,0,.12),0,.17,.025);motor(-.24,0,.085,1,.078,.22)
axle('trim',(0,0,.125),.10,.05,'z',.01,32);bolts(0,0,.152,.076,8);axle('steel',(L2,0,0),.032,.24,'z',.004,18)
path('black',[(.24,.115,.10),(.5,.11,.085),(.95,.095,.075),(L2-.30,.085,.075)],.028)
for x in (.36,.80,1.20):box('trim',(x,.095,.055),(.045,.075,.07),.008)
A,B=(-.34,.10),(.10,.30)
new('RobotKnee',(0,0,0),'RobotArm')
for z in (-.155,.155):
    plate('paint',hull(0,0,.085,*A,.052),z,.032,.009);plate('paint',hull(0,0,.085,*B,.050),z,.032,.009);plate('paint',hull(*A,.036,*B,.036),z,.026,.007)
    for p,r in ((A,.030),(B,.030),((0,0),.05)):axle('steel',(*p,z),r,.06,'z',.004,18)
for p in (A,B):axle('steel',(*p,0),.022,.32,'z',0,14)
new('RobotRear',(0,0,0),'RobotColumn')
plate('paint',hull(0,0,.055,L1,0,.055),0,.050,.012)
for x in (0,L1):axle('paint',(x,0,0),.062,.09,'z',.012,24)
new('RobotTop',(0,0,0),'RobotKnee')
rod('trim',(.06,0,0),(L2-.06,0,0),.027,18)
for x in (0,L2):axle('trim',(x,0,0),.052,.075,'z',.010,22);box('steel',(abs(x-.10),0,0),(.09,.06,.06),.008)
new('RobotWrist',(0,0,0),'RobotFore')
for z in (-.085,.085):plate('paint',[(-.065,-.03),(-.03,-.075),(.24,-.115),(.30,-.08),(.26,-.01),(.16,.13),(.15,.33),(.10,.365),(.05,.33),(.03,.12),(-.05,.05)],z,.034,.010)
for p in ((0,0),B):axle('steel',(*p,0),.034,.22,'z',.004,18)
axle('paint',(.17,-.085,0),.125,.075,'y',.015,32);motor(.17,.02,.10,1,.062,.15);axle('steel',(.17,-.135,0),.105,.032,'y',.004,32)
new('RobotTool',(.17,-.15,0),'RobotWrist')
# Vacuum gripper: flange, aluminium profiles, valve block and four bellows cups.
axle('steel',(0,-.012,0),.10,.026,'y',.003,32);bolts(0,-.028,0,.08,8,.009,'y');box('cast',(0,-.05,0),(.22,.05,.18),.008)
for z in (-.115,.115):box('chrome',(0,-.095,z),(.56,.045,.045),.004);box('black',(0,-.095,z+math.copysign(.0235,z)),(.55,.008,.002),0)
for x in (-.19,0,.19):box('chrome',(x,-.135,0),(.045,.04,.36),.004)
box('black',(-.05,-.055,.0),(.30,.05,.10),.008)
for i in range(4):axle('cold',(-.15+i*.065,-.022,.0),.014,.02,'y',.003,10)
box('trim',(.19,-.055,0),(.10,.07,.12),.01);axle('steel',(.19,-.012,0),.03,.02,'y',.004,14)
for x in (-.19,.19):
    for z in (-.121,.121):
        axle('steel',(x,-.185,z),.014,.09,'y',0,12);axle('trim',(x,-.165,z),.024,.03,'y',.003,14)
        axle('black',(x,-.235,z),.030,.03,'y',.004,18)
        for i,r in enumerate((.036,.031,.038,.032,.042)):axle('grip',(x,-.252-i*.0125,z),r,.014,'y',.004,20)
        path('cold',[(x*.4,-.045,z*.4),(x*.75,-.02,z*.75),(x*1.02,-.08,z*1.06),(x*1.0,-.19,z*1.12)],.0055)
box('black',(0,-.17,.165),(.06,.05,.035),.006);box('rear',(0,-.19,.184),(.03,.012,.004),0)
# Flatten split normals and retain articulations and material indices.
out={'palette':palette,'parts':{}}
objects={}
def encode(values,dt):return base64.b64encode(np.ascontiguousarray(values,dtype=dt).tobytes()).decode('ascii')
for label,(bm,off,parent) in parts.items():
    bm.normal_update()
    mesh=bpy.data.meshes.new(label)
    bm.to_mesh(mesh);bm.free()
    for material in materials.values():mesh.materials.append(material)
    if label in smooth:
        mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),bool))
        mesh.set_sharp_from_angle(angle=.62)
    mesh.update();mesh.calc_loop_triangles()
    p=np.empty(len(mesh.vertices)*3,np.float32)
    mesh.vertices.foreach_get('co',p)
    p=p.reshape(-1,3)
    ids=np.empty(len(mesh.loops),np.int32)
    mesh.loops.foreach_get('vertex_index',ids)
    n=np.empty(len(mesh.loops)*3,np.float32)
    mesh.corner_normals.foreach_get('vector',n)
    m=np.empty(len(mesh.polygons),np.int32)
    mesh.polygons.foreach_get('material_index',m)
    mat=np.repeat(m,[len(f.vertices) for f in mesh.polygons])
    idx=np.empty(len(mesh.loop_triangles)*3,np.int32)
    mesh.loop_triangles.foreach_get('loops',idx)
    units=5000 if label=='Tractor' else 10000
    arr=np.column_stack((np.rint(p[ids]*units),np.rint(n.reshape(-1,3)*127),mat))
    u,remap=np.unique(arr,axis=0,return_inverse=True)
    assert abs(u[:,:3]).max()<32767 and len(u)<65536
    out['parts'][label]=dict(units=units,p=encode(u[:,:3],'i2'),n=encode(u[:,3:6],'i1'),c=encode(u[:,6],'u1'),i=encode(remap.reshape(-1)[idx],'u2'),parent=parent,origin=off)
    mesh.transform(Matrix.Rotation(pi/2,4,'X'))
    obj=bpy.data.objects.new(label,mesh)
    objects[label]=obj
    bpy.context.collection.objects.link(obj)
    if parent:obj.parent=objects[parent]
    obj.location=(off[0],-off[2],off[1])
    print(label,len(u),'vertices',len(idx)//3,'triangles')
(D/'machines.json').write_text(json.dumps(out,separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Flurfoerderzeuge.blend'),compress=True)
