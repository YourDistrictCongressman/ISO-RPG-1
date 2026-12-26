import bpy,math,pathlib
from mathutils import Vector
root=pathlib.Path.cwd()
bpy.ops.wm.open_mainfile(filepath=str(root/'models/Rifleman.blend'))
sc=bpy.context.scene
sc.render.resolution_x=700;sc.render.resolution_y=440
cam=sc.camera;cam.data.ortho_scale=.81
for frame in [1,67]:
 sc.frame_set(frame)
 gun=bpy.data.objects['Carbine'];inv=gun.matrix_world.inverted()
 for p in bpy.data.objects['Rifleman'].pose.bones:
  if p.name.startswith('forearm'):print(frame,p.name,'elbow',inv@bpy.data.objects['Rifleman'].matrix_world@p.head,'wrist',inv@bpy.data.objects['Rifleman'].matrix_world@p.tail)
 for a in [65,-84]:
  at=gun.matrix_world@Vector((0,-.132,0))
  cam.location=at+Vector((5*math.sin(math.radians(a)),5*math.cos(math.radians(a)),.55))
  cam.rotation_euler=(at-cam.location).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=str(root/'review'/('grip-%d-%d.png'%(frame,a)))
  bpy.ops.render.render(write_still=True)

