//! Snapshot the game's rigid joint trees into glTF 2 for review in Blender.
//! Run with cargo test --offline export_roster -- --ignored --nocapture
use crate::models::*;
use crate::units::{Faction, UnitKind};
use bevy::prelude::*;
use serde_json::{Value, json};
use std::collections::HashMap;

#[derive(Default)]
struct File {
    nodes: Vec<Value>,
    meshes: Vec<Value>,
    materials: Vec<Value>,
    accessors: Vec<Value>,
    views: Vec<Value>,
    bytes: Vec<u8>,
    cache: HashMap<(AssetId<Mesh>, AssetId<StandardMaterial>), usize>,
}
impl File {
    fn buffer(&mut self, bytes: Vec<u8>, vectors: bool) -> usize {
        let i = self.views.len();
        self.views
            .push(json!({"buffer":0,"byteOffset":self.bytes.len(),"byteLength":bytes.len()}));
        self.accessors.push(if vectors {
            json!({"bufferView":i,"componentType":5126,"count":bytes.len()/12,"type":"VEC3"})
        } else {
            json!({"bufferView":i,"componentType":5125,"count":bytes.len()/4,"type":"SCALAR"})
        });
        self.bytes.extend(bytes);
        i
    }
    fn node(
        &mut self,
        world: &World,
        e: Entity,
        meshes: &Assets<Mesh>,
        mats: &Assets<StandardMaterial>,
    ) -> usize {
        let t = world.get::<Transform>(e).unwrap();
        let mut n = json!({"translation":t.translation.to_array(),"rotation":t.rotation.to_array(),"scale":t.scale.to_array()});
        if let Some(part) = world.get::<Part>(e) {
            n["name"] = json!(format!("{:?}", part.kind));
        }
        if let Some(h) = world.get::<Mesh3d>(e) {
            let mat = &world.get::<MeshMaterial3d<StandardMaterial>>(e).unwrap().0;
            let key = (h.0.id(), mat.id());
            let index = if let Some(i) = self.cache.get(&key) {
                *i
            } else {
                let mesh = meshes.get(&h.0).unwrap();
                let material = mats.get(mat).unwrap();
                let p = mesh
                    .attribute(Mesh::ATTRIBUTE_POSITION)
                    .unwrap()
                    .as_float3()
                    .unwrap();
                let norm = mesh
                    .attribute(Mesh::ATTRIBUTE_NORMAL)
                    .unwrap()
                    .as_float3()
                    .unwrap();
                let pos = self.buffer(
                    p.iter().flatten().flat_map(|v| v.to_le_bytes()).collect(),
                    true,
                );
                let normals = self.buffer(
                    norm.iter()
                        .flatten()
                        .flat_map(|v| v.to_le_bytes())
                        .collect(),
                    true,
                );
                let mut low = Vec3::splat(f32::MAX);
                let mut high = Vec3::splat(f32::MIN);
                for v in p {
                    low = low.min(Vec3::from(*v));
                    high = high.max(Vec3::from(*v));
                }
                self.accessors[pos]["min"] = json!(low.to_array());
                self.accessors[pos]["max"] = json!(high.to_array());
                let mut primitive = json!({"attributes":{"POSITION":pos,"NORMAL":normals},"material":self.materials.len()});
                if let Some(indices) = mesh.indices() {
                    primitive["indices"] = json!(
                        self.buffer(
                            indices
                                .iter()
                                .flat_map(|x| (x as u32).to_le_bytes())
                                .collect(),
                            false
                        )
                    );
                }
                self.materials.push(json!({"pbrMetallicRoughness":{"baseColorFactor":material.base_color.to_linear().to_f32_array(),"metallicFactor":material.metallic,"roughnessFactor":material.perceptual_roughness}}));
                let id = self.meshes.len();
                self.meshes.push(json!({"primitives":[primitive]}));
                self.cache.insert(key, id);
                id
            };
            n["mesh"] = json!(index);
        }
        if let Some(kids) = world.get::<Children>(e) {
            let children: Vec<_> = kids
                .iter()
                .map(|child| self.node(world, child, meshes, mats))
                .collect();
            n["children"] = json!(children);
        }
        self.nodes.push(n);
        self.nodes.len() - 1
    }
    fn write(&self, name: &str, root: usize) {
        let doc = json!({"asset":{"version":"2.0","generator":"Orange Alarm"},"scene":0,"scenes":[{"nodes":[root]}],"nodes":self.nodes,"meshes":self.meshes,"materials":self.materials,"accessors":self.accessors,"bufferViews":self.views,"buffers":[{"byteLength":self.bytes.len()}]});
        let mut data = serde_json::to_vec(&doc).unwrap();
        while data.len() % 4 != 0 {
            data.push(32)
        }
        let mut out = b"glTF".to_vec();
        for x in [
            2,
            (28 + data.len() + self.bytes.len()) as u32,
            data.len() as u32,
            0x4e4f534a,
        ] {
            out.extend(x.to_le_bytes());
        }
        out.extend(data);
        out.extend((self.bytes.len() as u32).to_le_bytes());
        out.extend(0x004e4942u32.to_le_bytes());
        out.extend(&self.bytes);
        std::fs::create_dir_all("Models/v01").unwrap();
        std::fs::write(format!("Models/v01/{name}.glb"), out).unwrap();
    }
}

#[test]
#[ignore = "Writes editable model snapshots to Models/v01"]
fn export_roster() {
    for (name, kind) in [
        ("Rifleman", UnitKind::Infantry),
        ("Gunner", UnitKind::Gunner),
        ("Medic", UnitKind::Medic),
        ("Commander", UnitKind::Hero),
        ("Behemoth", UnitKind::Tank),
    ] {
        let mut world = World::new();
        let mut meshes = Assets::<Mesh>::default();
        let mut mats = Assets::<StandardMaterial>::default();
        let tank = kind == UnitKind::Tank;
        let root = world
            .spawn(Transform::from_scale(Vec3::splat(if tank {
                2.64
            } else {
                1.6
            })))
            .id();
        let red = Color::srgb(0.80, 0.12, 0.10);
        if tank {
            build_tank(&mut world.commands(), &mut meshes, &mut mats, root, red);
        } else {
            build_soldier(
                &mut world.commands(),
                &mut meshes,
                &mut mats,
                root,
                kind,
                Faction::Red,
                red,
            );
        }
        world.flush();
        let mut file = File::default();
        let id = file.node(&world, root, &meshes, &mats);
        file.nodes[id]["name"] = json!(name);
        assert!(file.meshes.len() > 5);
        file.write(name, id);
    }
}
