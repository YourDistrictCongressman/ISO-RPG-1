# Small standalone game prop, exported as one mesh with separate color slots.
import bpy, math, pathlib
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
root=pathlib.Path.cwd()/'models'
def paint(name,rgb,metal=0):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=(*rgb,1)
 shader.inputs['Metallic'].default_value=metal
 shader.inputs['Roughness'].default_value=.55
 m.diffuse_color=(*rgb,1);m.metallic=metal;m.roughness=.55
 return m
shell=paint('Field olive',(.115,.19,.037))
groove=paint('Forest',(.035,.055,.012))
hardware=paint('Steel',(.19,.23,.20),.62)
band=paint('Ochre',(.95,.57,.048),.32)
parts=[]
def piece(mat,bevel=0):
 obj=bpy.context.object
 parts.append(obj);obj.data.materials.append(mat)
 if bevel:
  mod=obj.modifiers.new('Edge highlights','BEVEL');mod.width=bevel;mod.segments=1
  bpy.ops.object.modifier_apply(modifier=mod.name)
def cylinder(r,h,z,mat):
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h,location=(0,0,z));piece(mat,.0015)
def bar(start,end,width,mat):
 from mathutils import Vector
 a,b=Vector(start),Vector(end)
 bpy.ops.mesh.primitive_cube_add(size=1,location=(a+b)/2)
 o=bpy.context.object;o.scale=(width,.022,(b-a).length)
 o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);piece(mat,.001)
bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1)
bpy.context.object.scale=(.052,.052,.071)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
piece(groove)
profile=[(-.067,.031),(-.047,.052),(-.018,.06),(.013,.06),(.043,.052),(.065,.034)]
for (z0,r0),(z1,r1) in zip(profile,profile[1:]):
 for i in range(10):
  points=[]
  for z,r in [(z0+.001,r0),(z1-.001,r1)]:
   for radius,side in [(r-.012,-1),(r,-1),(r,1),(r-.012,1)]:
    a=(i+side*.46)*pi/5
    points.append((radius*cos(a),radius*sin(a),z))
  mesh=bpy.data.meshes.new('Shell panels')
  mesh.from_pydata(points,[],[(3,2,1,0),(4,5,6,7)]+[(j,(j+1)%4,4+(j+1)%4,j+4) for j in range(4)])
  obj=bpy.data.objects.new('Olive',mesh);bpy.context.collection.objects.link(obj)
  bpy.context.view_layer.objects.active=obj
  piece(shell,.002)
cylinder(.031,.012,.066,band)
cylinder(.024,.023,.081,hardware)
bar((-.026,0,.096),(.036,0,.096),.009,hardware)
bar((.036,0,.096),(.068,0,.039),.009,hardware)
bar((.068,0,.039),(.067,0,-.031),.009,hardware)
bpy.ops.mesh.primitive_torus_add(major_radius=.021,minor_radius=.0032,major_segments=14,minor_segments=5,location=(-.04,-.008,.081),rotation=(pi/2,0,0))
piece(hardware)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
bpy.context.object.name='Olive Frag'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Frag.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'frag.glb'),export_format='GLB',export_yup=True)
