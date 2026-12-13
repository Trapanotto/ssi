"""Create editable, clothed MakeHuman characters in Blender and pack the deformation data for Three.js."""
import bpy, base64, json, gzip, numpy as np
from pathlib import Path
from mathutils import Vector
D = Path(__file__).resolve().parent
A = D/'sources'
def info(name): return json.loads((A/(name+'.json')).read_text(encoding='utf8'))
def data(name, desc=None):
    buf=gzip.decompress((A/(name+'.bin.gz')).read_bytes())
    attrs={}
    for key, (off,num,code,*flags) in (desc or info(name))['layout'].items():
        dim=3 if flags==['xyz'] else 1
        if flags:
            packed=np.frombuffer(buf,dtype='u1',count=2*num,offset=off)
            array=packed.reshape(2,dim,-1).transpose(2,1,0).copy().reshape(-1).view(code)
        else: array=np.frombuffer(buf,dtype=code,count=num,offset=off)
        attrs[key]=array
    return attrs

rig=info('rig')
bones=rig['bones']
base=data('base')
skin=data('skin',rig)
macro=data('macros')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def origin(spec,points):
    j=rig['cubes'][spec['cube']] if 'cube' in spec else spec['mean']
    return points[j].mean(axis=0)
def transform(arr):return arr[:,[0,2,1]]*[1,-1,1]
def put(arr,dt):return base64.b64encode(np.ascontiguousarray(arr,dtype=dt).tobytes()).decode('ascii')
def cloth_fit(name,v):
    desc=info('items/'+name)
    geo=data('items/'+name)
    idx=geo['refs'].reshape(-1,3)
    w=geo['weights'].reshape(-1,3)
    scale=np.ones(3)
    for k,a in enumerate('xyz'):
        if a in desc['scale']:
            m,n,r=desc['scale'][a]
            scale[k]=abs(v[m,k]-v[n,k])/r
    p=(v[idx]*w[:,:,None]).sum(axis=1)+geo['offsets'].reshape(-1,3)*scale
    influences=np.zeros((len(idx),len(bones)))
    J=skin['joints'].reshape(-1,4)
    W=skin['weights'].reshape(-1,4)
    for k in range(3):
        np.add.at(influences,(np.arange(len(idx))[:,None],J[idx[:,k]]),W[idx[:,k]]*w[:,k,None])
    indices=np.argsort(-influences,axis=1)[:,:4]
    weights=np.take_along_axis(influences,indices,axis=1).clip(0,1)
    weights/=np.maximum(1e-9,weights.sum(axis=1))[:,None]
    return geo,p,indices,weights,'eye_brown.jpg' if name=='low-poly' else desc['texture'],desc['cutout']

def human(name,kind,style,hair,beard,texture,col):
    v=base['positions'].copy().reshape(-1,3)
    key=kind+'-young'
    v[np.cumsum(macro[key+':g'])-1]+=macro[key+':d'].reshape(-1,3)*info('macros')['quant']
    parts={}
    visible=np.ones(len(v),dtype=bool)
    for part in [*style,'low-poly','eyebrow004','eyelashes01',hair]+(['beard_short'] if beard else []):
        val=cloth_fit(part,v)
        parts[part]=val
        visible[val[0]['delete']]=False
    parts['skin']=(base,v,skin['joints'].reshape(-1,4),skin['weights'].reshape(-1,4),texture,False)
    ground=min(p[:,1].min() for n,(_,p,*_) in parts.items() if n.startswith('shoes'))
    def metres(pts):return (pts-[0,ground,0])*[-.1,.1,-.1]
    V=metres(v)
    H=np.array([origin(b['head'],V) for b in bones])
    T=np.array([origin(b['tail'],V) for b in bones])
    print('Skeleton',name,[(b['name'],H[i].round(3).tolist()) for i,b in enumerate(bones) if i in [1,2,3,4,5,10,11,12,15,16,17,21,22,23,29,47,53]])
    arm=bpy.data.armatures.new(name+' Rig')
    obj=bpy.data.objects.new(name,arm)
    obj.location.x=col*2.1
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.mode_set(mode='EDIT')
    for b,start,end in zip(bones,transform(H),transform(T)):
        e=arm.edit_bones.new(b['name'])
        e.head=start;e.tail=end
        if (e.head-e.tail).length<.0001:e.tail.z+=.015
        if b['parent']>=0:e.parent=arm.edit_bones[bones[b['parent']]['name']]
    bpy.ops.object.mode_set(mode='OBJECT')
    result={'name':name,'head':H.round(6).tolist(),'tail':T.round(6).tolist(),'meshes':[]}
    for part,(geo,p,j,w,tex,alpha) in parts.items():
        p=metres(p)
        src=geo['source']
        tris=geo['indices'].reshape(-1,3)
        if part=='skin':
            tris=tris[visible[src[tris]].all(axis=1)]
            # Do not ship anatomy under the uniform.
            lo=p[src[tris],1].mean(1)
            reach=np.abs(p[src[tris],0]).mean(1)
            tris=tris[(lo>H[21,1]-.081)|((reach>.226)&(lo>H[1,1]-.04))]
        draw,idx=np.unique(tris.reshape(-1),return_inverse=True)
        s=src[draw]
        uv=geo['uv'].reshape(-1,2)[draw]
        use,remap=np.unique(s,return_inverse=True)
        faces=remap[idx.reshape(-1)].reshape(-1,3)
        mesh=bpy.data.meshes.new(part)
        mesh.from_pydata(transform(p[use]).tolist(),[],faces.tolist())
        mesh.update()
        mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
        mesh.uv_layers.new().data.foreach_set('uv',np.array(uv[idx.reshape(-1)],dtype='f').reshape(-1))
        model=bpy.data.objects.new(part,mesh)
        bpy.context.collection.objects.link(model)
        model.parent=obj
        mat=bpy.data.materials.new(part+' surface')
        mat.use_nodes=True
        tree=mat.node_tree;shader=tree.nodes['Principled BSDF']
        img=tree.nodes.new('ShaderNodeTexImage')
        img.image=bpy.data.images.load(str(A/'textures'/tex),check_existing=True)
        tree.links.new(img.outputs['Color'],shader.inputs['Base Color'])
        if alpha:tree.links.new(img.outputs['Alpha'],shader.inputs['Alpha'])
        mesh.materials.append(mat)
        mod=model.modifiers.new(name='Skin',type='ARMATURE')
        mod.object=obj
        groups=[model.vertex_groups.new(name=b['name']) for b in bones]
        for a,orig in enumerate(use):
            for ji,weight in zip(j[orig],w[orig]):
                if weight>.0001:groups[ji].add([a],float(weight),'REPLACE')
        nrm=np.zeros(len(use)*3,dtype='f')
        mesh.vertices.foreach_get('normal',nrm)
        nrm=nrm.reshape(-1,3)[remap][:,[0,2,1]]*[1,1,-1]
        pos=p[s]
        print(part,len(draw),len(faces),pos.min(axis=0).round(3),pos.max(axis=0).round(3))
        result['meshes'].append(dict(name=part,tex=tex,alpha=alpha,
            p=put(np.rint(pos*15000),'i2'),n=put(np.rint(nrm*127),'i1'),uv=put(uv,'f2'),
            j=put(j[s],'u1'),w=put(np.rint(w[s]*255),'u1'),i=put(idx,'u2')))
    return result

variants=[
    human('Jonas','caucasian-male',['male_worksuit01','shoes03'],'short04',True,'skin_middleage_caucasian_male.jpg',0),
    human('Sina','asian-female',['male_worksuit01','shoes03'],'ponytail01',False,'skin_young_asian_female.jpg',1),
    human('Davide','african-male',['male_worksuit01','shoes03'],'short02',False,'skin_young_african_male.jpg',2),
    human('Lea','caucasian-female',['male_worksuit01','shoes03'],'short04',False,'skin_young_caucasian_female.jpg',3)
]
export=dict(names=[b['name'] for b in bones],parents=[b['parent'] for b in bones],variants=variants)
export['images']={k:base64.b64encode((A/'textures'/k).read_bytes()).decode('ascii') for k in {g['tex'] for v in variants for g in v['meshes']}}
(D/'crew.json').write_text(json.dumps(export,separators=(',',':')))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Schicht.blend'),compress=True)
