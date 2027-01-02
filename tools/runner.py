"""Build the original DESHLOK runner. Units are metres, Y up, facing +Z.
Run from the project root with Python 3 and NumPy. No external art assets.
"""
from pathlib import Path
import json
import struct
import numpy as np
from math import sin, cos, pi, copysign

nodes, meshes, views, accessors, data = [], [], [], [], bytearray()
doc = dict(asset=dict(version='2.0', generator='Aarambh Interactive / Runner'),
           scene=0, scenes=[dict(nodes=[0])], nodes=nodes, meshes=meshes,
           bufferViews=views, accessors=accessors,
           materials=[dict(name='Dyed fabrics', doubleSided=True,
                           pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.82))])


def accessor(values, kind='VEC3', dtype='<f4', bounds=False):
    a = np.array(values, dtype=dtype)
    views.append(dict(buffer=0, byteOffset=len(data), byteLength=a.nbytes))
    data.extend(a.tobytes())
    data.extend(bytes(-len(data) % 4))
    acc = dict(bufferView=len(views)-1, componentType={'<f4':5126,'u1':5121,'<u2':5123}[dtype],
               count=len(a), type=kind)
    if bounds:
        acc.update(min=a.min(axis=0).reshape(-1).tolist(), max=a.max(axis=0).reshape(-1).tolist())
    accessors.append(acc)
    return len(accessors)-1


joints, bind = {}, {None: np.zeros(3)}


def bone(name, parent, x, y, z=0):
    bind[name] = np.array([x,y,z])
    joints[name] = len(nodes)
    if parent:
        nodes[joints[parent]].setdefault('children', []).append(len(nodes))
    nodes.append(dict(name=name, translation=(bind[name]-bind[parent]).tolist()))


bone('Hips', None, 0,.90)
bone('Spine','Hips',0,1.01)
bone('Chest','Spine',0,1.25)
bone('Neck','Chest',0,1.445)
bone('Head','Neck',0,1.50)
sides = [(-1,'Right'), (1,'Left')]
for k, s in sides:
    bone(s+'UpperArm','Chest',k*.204,1.36)
    bone(s+'LowerArm',s+'UpperArm',k*.246,1.086,-.013)
    bone(s+'Hand',s+'LowerArm',k*.27,.846,.045)
    bone(s+'UpperLeg','Hips',k*.10,.90)
    bone(s+'LowerLeg',s+'UpperLeg',k*.10,.495,.022)
    bone(s+'Foot',s+'LowerLeg',k*.10,.09)
inv = []
for name in joints:
    mat = np.eye(4)
    mat[:3,3] = -bind[name]
    inv.append(mat.T.flatten())
doc['skins'] = [dict(name='Runner', skeleton=0, joints=list(joints.values()),
                     inverseBindMatrices=accessor(inv,'MAT4'))]

pos, colors, triangles, bones, weights = [], [], [], [], []


def end_mesh(name, parent=None):
    faces = np.array(triangles)
    vertices = np.array(pos) - bind[parent]
    a,b,c = vertices[faces].transpose(1,0,2)
    normal = np.zeros_like(vertices)
    for f in faces.T:
        np.add.at(normal, f, np.cross(b-a,c-a))
    normal /= np.linalg.norm(normal,axis=1,keepdims=True).clip(1e-12)
    attributes = dict(POSITION=accessor(vertices,bounds=True), NORMAL=accessor(normal),
                      COLOR_0=accessor(colors))
    node = dict(name=name, mesh=len(meshes))
    if parent:
        nodes[joints[parent]]['children'].append(len(nodes))
    else:
        node['skin']=0
        attributes.update(JOINTS_0=accessor(bones,'VEC4','u1'),WEIGHTS_0=accessor(weights,'VEC4'))
        doc['scenes'][0]['nodes'].append(len(nodes))
    nodes.append(node)
    meshes.append(dict(name=name, primitives=[dict(attributes=attributes,
                  material=0, indices=accessor(faces.flatten(),'SCALAR','<u2'))]))
    for idx in attributes.values():
        views[accessors[idx]["bufferView"]]["target"]=34962
    views[-1]["target"]=34963
    print(name, len(pos), 'vertices', len(triangles), 'triangles')
    for values in (pos,colors,triangles,bones,weights):
        values.clear()


def vertex(point, color, joint):
    rgb = np.array(list(bytes.fromhex(color)))/255
    colors.append(np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4))
    primary,secondary,w = (joint,None,0) if isinstance(joint,str) else joint
    bones.append([joints[primary] if w<1 else 0,joints[secondary] if w>0 else 0,0,0])
    weights.append([1-w,w,0,0])
    pos.append(point)


def loft(rows, color, joint, n=12, power=1):
    """Closed cross sections (y, half width, half depth, centre x, centre z)."""
    base = len(pos)
    def shape(q):
        return copysign(abs(q)**power,q)
    for i,(y,rx,rz,x,z) in enumerate(rows):
        for j in range(n):
            t = 2*pi*j/n
            vertex([x+rx*shape(sin(t)),y,z+rz*shape(cos(t))],
                   color if isinstance(color,str) else color[i],
                   joint(y) if callable(joint) else joint)
        if i:
            lo=base+(i-1)*n
            for j in range(n):
                u,v=lo+j,lo+(j+1)%n
                triangles.extend([[u,v,v+n],[u,v+n,u+n]])
    last=base+(len(rows)-1)*n
    for j in range(1,n-1):
        triangles.extend([[base,base+j+1,base+j],[last,last+j,last+j+1]])


def pad(joint,color,x,y,z,w,h,d,n=10,p=.54):
    loft([(y+h*t/2,w*r/2,d*r/2,x,z) for t,r in
          [(-1,.71),(-.68,1),(.68,1),(1,.71)]], color, joint, n, p)


def cord(joint,color,path,r,n=6):
    points=np.array(path)
    base=len(pos)
    for i,v in enumerate(points):
        axis=points[min(i+1,len(path)-1)]-points[max(i-1,0)]
        axis/=np.linalg.norm(axis)
        u=np.cross(axis,[1,0,0] if abs(axis[0])<.91 else [0,0,1])
        u/=np.linalg.norm(u)
        for j in range(n):
            t=j*2*pi/n
            vertex(v+r*(u*cos(t)+np.cross(axis,u)*sin(t)),color,joint)
            if i:
                a=base+(i-1)*n+j
                b=base+(i-1)*n+(j+1)%n
                triangles.extend([[a,b,b+n],[a,b+n,a+n]])


def blend(y,low,high,pivot,width):
    return low, high, max(0,min(1,.5+(y-pivot)/width))


black,coal,rib,ink,denim,fade='1f2228','25292f','121418','202c3b','2b394b','334357'
yellow,gold,sole,skin='ffcb0b','d68a06','e8e6d8','b87349'
# Tailored jogger jeans, rolled cuffs, running shoes and split rubber soles.
for k,s in sides:
    x=k*.1
    leg,shin,foot=s+'UpperLeg',s+'LowerLeg',s+'Foot'
    loft([(y,w,d,x,z) for y,w,d,z in [
        (.114,.058,.054,0),(.159,.061,.065,0),(.18,.071,.071,.006),(.20,.063,.064,0),
        (.251,.067,.066,-.002),(.342,.079,.081,-.009),(.415,.074,.077,.004),
        (.458,.069,.074,.014),(.48,.077,.077,.021),(.499,.072,.079,.024),
        (.535,.076,.081,.022),(.604,.086,.095,.009),(.728,.099,.112,.003),
        (.816,.102,.112,-.006),(.923,.083,.092,-.005)]],
        [ink,denim,denim,ink,denim,denim,denim,denim,denim,fade,denim,denim,denim,denim,ink],
        lambda y:blend(y,shin,leg,.495,.12))
    for joint,rows in [(leg,[(.52,.074),(.61,.087),(.73,.099),(.83,.102)]),
                       (shin,[(.17,.064),(.34,.079),(.45,.07),(.52,.074)])]:
        cord(joint,ink,[(x+k*r,y,.004) for y,r in rows],.003,5)
    pad(shin,ink,x,.14,0,.125,.042,.125)
    loft([(y,rx,rz,x,z) for y,rx,rz,z in [
        (0,.063,.138,.049),(.014,.072,.146,.052),(.028,.072,.145,.052),(.037,.068,.14,.05),
        (.061,.067,.138,.05),(.072,.066,.127,.041),(.092,.063,.092,.009),
        (.125,.061,.075,-.006),(.142,.058,.063,-.005)]],
        [rib,rib,sole,sole,gold,yellow,yellow,yellow,gold],foot,14,.69)
    for j in range(3):
        pad(foot,coal,x,.102-j*.009,.077+j*.019,.068,.008,.011,6)
    pad(foot,black,x,.079,-.085,.064,.061,.012,8)
    for side in [-1,1]:
        cord(foot,sole,[(x+side*.063,.054,-.042),(x+side*.067,.05,.007),
                        (x+side*.063,.072,.087)],.006)
pad('Hips',denim,0,.858,-.008,.375,.19,.234,14,.72)

# Ribbing, dropped shoulders, hood, drawstrings and kangaroo pocket.
def torso(y):
    if y<1.11:
        return blend(y,'Hips','Spine',1,.20)
    return blend(y,'Spine','Chest',1.235,.19)
loft([(y,x,z,0,d) for y,x,z,d in [
    (.856,.183,.13,0),(.919,.188,.133,0),(.94,.20,.141,-.002),(.97,.197,.14,.005),
    (1.015,.201,.14,0),(1.086,.186,.128,0),(1.189,.19,.132,0),(1.277,.212,.141,0),
    (1.344,.234,.134,0),(1.393,.214,.106,0),(1.434,.128,.086,0),(1.46,.08,.077,0)]],
    [rib,black,black,black,black,black,black,black,black,black,black,rib],torso,18,.88)
loft([(.961,.154,.032,0,.114),(1.028,.151,.041,0,.115),(1.112,.091,.025,0,.118)],
     [black,coal,black],'Spine',12,.6)
loft([(1.296,.078,.055,0,-.127),(1.359,.157,.088,0,-.102),(1.412,.181,.117,0,-.066),
      (1.469,.139,.147,0,-.026),(1.492,.119,.123,0,-.038)],
     [black,coal,black,coal,rib],'Chest',18)
pad('Neck',skin,0,1.49,.008,.131,.145,.136,14,.95)
for k,s in sides:
    cord('Chest','827f78',[(k*.043,1.445,.112),(k*.039,1.358,.139),(k*.05,1.28,.144),
                          (k*.047,1.222+k*.027,.139)],.0036)
    pad('Chest',gold,k*.047,1.222+k*.027,.139,.009,.024,.011,6)
    cord('Spine','32353a',[(k*.147,1.022,.139),(k*.091,1.104,.139)],.004)
    for j in range(2):
        cord('Chest',coal,[(k*(.12-j*.013),1.405,.094),
                          (k*(.13-j*.017),1.44,.097),(k*(.1-j*.012),1.473,.065)],.009)
    upper,lower,hand=s+'UpperArm',s+'LowerArm',s+'Hand'
    loft([(y,r,r*1.07,k*x,z) for y,r,x,z in [
        (.837,.044,.27,.045),(.887,.049,.267,.036),(.904,.063,.267,.034),
        (.936,.057,.264,.025),(.998,.073,.256,.004),(1.047,.069,.249,-.01),
        (1.083,.076,.246,-.016),(1.106,.068,.241,-.013),(1.136,.077,.239,-.007),
        (1.227,.081,.224,0),(1.321,.091,.207,0),(1.363,.087,.199,0),
        (1.396,.066,.189,0),(1.414,.031,.182,0)]],
        [rib,black,black,black,black,black,black,black,black,black,black,black,black,black],
        lambda y:blend(y,lower,upper,1.086,.115),10)
    pad(hand,skin,k*.272,.803,.049,.063,.102,.085,10,.82)
    for j in range(4):
        pad(hand,skin,k*(.27-.002*j),.753+.003*abs(1-j),.019+j*.02,.037,.076-.008*abs(j-1),.019,6)
    pad(hand,skin,k*.245,.79,.087,.032,.069,.035,7)
end_mesh('RunnerBody')

# Self-contained portrait for standalone viewers. In-game the Head socket
# takes the player's existing detailed face, hair, expression and helmet.
loft([(y,w,d,0,z) for y,w,d,z in [(1.489,.038,.044,.045),(1.524,.074,.079,.026),
    (1.583,.088,.10,.011),(1.63,.089,.102,.009),(1.68,.084,.098,.002),
    (1.712,.057,.069,0)]],skin,'Head',18,.92)
for k,s in sides:
    pad('Head',skin,k*.088,1.585,0,.032,.058,.041)
    pad('Head','37251c',k*.036,1.603,.105,.029,.009,.007)
    pad('Head',black,k*.036,1.619,.104,.044,.006,.008)
pad('Head','824434',0,1.54,.106,.054,.006,.006)
loft([(1.559,.016,.015,0,.107),(1.573,.014,.017,0,.112),(1.61,.008,.006,0,.104)],skin,'Head',8)
loft([(1.543,.077,.063,0,-.054),(1.608,.095,.093,0,-.028),(1.651,.097,.118,0,-.006),
      (1.692,.101,.12,.003,0),(1.728,.078,.093,.013,.01),(1.75,.041,.055,.021,.024)],
     [rib,black,rib,black,'211f20',rib],'Head',18)
end_mesh('Portrait')

# One rigid pack node attached to the spine. All positions become bone-local.
pad('Spine',rib,0,1.155,-.15,.333,.429,.103,16)
pad('Spine',yellow,0,1.158,-.207,.337,.415,.159,18,.45)
pad('Spine',black,0,1.078,-.286,.289,.198,.04,16)
pad('Spine',gold,0,1.071,-.303,.282,.184,.058,16)
pad('Spine',yellow,0,1.074,-.308,.274,.165,.061,16)
pad('Spine',rib,0,1.251,-.288,.104,.056,.011,10)
pad('Spine',sole,0,1.029,-.34,.176,.013,.005,8)
cord('Spine',rib,[(-.05,1.344,-.20),(-.04,1.402,-.199),(.04,1.402,-.199),(.05,1.344,-.2)],.012)
cord('Spine',black,[(-.168,.998,-.216),(-.167,1.29,-.216),(-.112,1.364,-.217),
                   (.112,1.364,-.217),(.167,1.29,-.216),(.168,.998,-.216)],.005)
for k,s in sides:
    pad('Spine',black,k*.139,1.11,-.331,.012,.054,.009,6)
    cord('Spine','e7a308',[(k*.11,1.183,-.285),(k*.124,1.214,-.282),
                          (k*.124,1.28,-.282),(k*.084,1.337,-.269)],.003)
    cord('Spine',yellow,[(k*.032,1.238,-.296),(0.,1.266,-.296)],.006)
    pad('Spine',black,k*.164,1.052,-.206,.042,.142,.135,10)
    pad('Spine',gold,k*.165,1.109,-.206,.044,.022,.137,10)
    strap=[(k*.151,1.02,-.162),(k*.19,1.062,-.026),(k*.158,1.148,.087),
           (k*.126,1.315,.124),(k*.136,1.406,.082),(k*.148,1.426,-.021),
           (k*.146,1.401,-.126),(k*.117,1.318,-.18)]
    cord('Spine',black,strap,.023,8)
    cord('Spine',yellow,[(x,y,z+.022) for x,y,z in strap[2:5]],.005)
    pad('Spine',rib,k*.137,1.249,.134,.051,.044,.021)
end_mesh('Backpack','Spine')

# A seamless four-second idle. Lower body stays planted.
times=accessor([0.,1.,2.,3.,4.],'SCALAR',bounds=True)
tracks,channels=[],[]
for name,axis,amp in [('Spine',0,.018),('Chest',2,.012),('Head',1,.066),
                      ('RightUpperArm',0,.047),('LeftUpperArm',0,-.047)]:
    rotations=[]
    for u in [0,1,0,-1,0]:
        q=[0.,0.,0.,cos(u*amp/2)]
        q[axis]=sin(u*amp/2)
        rotations.append(q)
    channels.append(dict(sampler=len(tracks),target=dict(node=joints[name],path='rotation')))
    tracks.append(dict(input=times,output=accessor(rotations,'VEC4')))
doc['animations']=[dict(name='Idle',channels=channels,samplers=tracks)]
doc['buffers']=[dict(byteLength=len(data))]
meta=json.dumps(doc,separators=(',',':')).encode()
meta+=b' '*(-len(meta)%4)
glb=struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(data),len(meta),b'JSON')+meta
glb+=struct.pack('<I4s',len(data),b'BIN\0')+data
path=Path('dist/models/runner.glb')
path.parent.mkdir(exist_ok=True)
path.write_bytes(glb)
