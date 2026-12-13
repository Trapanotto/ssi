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
# Tractive unit for the articulated returns trailer. Fifth wheel is the local origin.
new('Tractor',(-11.42,0.,6.0))
box('cast',(-1.39,-.347,0),(5.735,.286,.934),.083)
box('black',(0,-.174,0),(1.064,.091,.952),.036)
box('paint',(-3.421,1.175,0),(2.276,2.274,2.467),.157,seg=5)
box('paint',(-3.252,2.238,0),(2.141,.724,2.446),.224,seg=6)
box('paint',(-3.064,2.734,0),(1.934,.562,2.463),.19,(0,0,-.14),6)
box('black',(-3.525,1.761,0),(1.903,1.123,2.503),.122,(0,0,-.128),5)
box('glass',(-4.519,1.792,0),(.192,.975,2.332),.077,(0,0,-.148),4)
box('black',(-3.507,2.344,0),(2.395,.118,2.494),.043)
box('paint',(-4.585,.566,0),(.151,1.35,2.427),.064)
box('black',(-4.672,.527,0),(.117,1.176,1.857),.048)
box('cast',(-4.591,-.198,0),(.221,.446,2.438),.077)
for j in range(10):box('trim',(-4.736,.052+.107*j,0),(.039,.04,1.741-j*.018),.014)
box('chrome',(-4.76,.977,0),(.049,.06,1.683),.018)
box('hi',(-4.719,-.16,0),(.041,.124,.613),.012)
for s in (-1,1):
    z=1.194*s
    box('paint',(-3.518,1.074,z),(1.779,.451,.132),.055)
    box('glass',(-3.64,1.802,1.252*s),(1.357,.907,.058),.026,(0,0,-.118),4)
    box('black',(-2.652,.936,1.246*s),(.088,.289,.055),.02)
    box('black',(-2.397,1.288,1.171*s),(.063,2.296,.21),.026)
    box('paint',(-2.048,1.473,s*1.17),(.354,2.938,.155),.065)
    box('light',(-4.708,.08,.987*s),(.081,.233,.416),.035)
    box('orange',(-4.709,.267,.987*s),(.072,.069,.386),.021)
    box('trim',(-4.082,-.152,1.147*s),(.85,.273,.202),.026)
    box('paint',(-3.208,.025,s*.989),(1.306,.156,.528),.047)
    box('cast',(-.117,-.004,s*.983),(1.344,.123,.59),.044)
    box('steel',(-1.635,-.346,z*.823),(1.569,.654,.478),.094,seg=4)
    for x in (-2.13,-1.18):box('trim',(x,-.346,z*.827),(.067,.676,.49),.016)
    for y in (1.58,2.177):
        rod('black',(-4.336,y,z),(-4.336,y,1.46*s),.033)
    box('black',(-4.346,1.838,1.468*s),(.237,.686,.208),.063)
    box('chrome',(-4.226,1.838,1.468*s),(.018,.598,.18),.008)
    for i in range(3):box('light',(-4.157+i*.534,2.852,1.212*s),(.157,.079,.077),.023)
    for j in range(4):box('black',(-3.741,.39+.113*j,z*1.035),(.869,.044,.019),.006)
# Flatten split normals and retain articulations and material indices.
out={'palette':palette,'parts':{}}
objects={}
def encode(values,dt):return base64.b64encode(np.ascontiguousarray(values,dtype=dt).tobytes()).decode('ascii')
for label,(bm,off,parent) in parts.items():
    bm.normal_update()
    mesh=bpy.data.meshes.new(label)
    bm.to_mesh(mesh);bm.free()
    for material in materials.values():mesh.materials.append(material)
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
