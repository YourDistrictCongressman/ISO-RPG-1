import bpy, pathlib, math
from mathutils import Vector
root=pathlib.Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ['Rifleman','Gunner','Medic','Commander','Behemoth']:
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(root/'Models'/'v01'/(name+'.glb')))
    objs=set(bpy.data.objects)-before
    meshes=[o for o in objs if o.type=='MESH']
    assert meshes and all(len(o.data.polygons) for o in meshes)
    corners=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    assert all(math.isfinite(x) for p in corners for x in p)
    print(name,len(meshes),'meshes',sum(len(o.data.polygons) for o in meshes),'triangles',round(max(p.z for p in corners)-min(p.z for p in corners),2),'m')
    for obj in objs:
        bpy.data.objects.remove(obj, do_unlink=True)
