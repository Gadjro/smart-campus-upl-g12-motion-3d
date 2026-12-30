#!/usr/bin/env python3
"""
Pipeline 3D Blender (bpy) headless — Smart Campus UPL Groupe 12 NOC
Exécution : blender --background --python scripts/build_3d_assets.py
Génère dans public/models/ :
  - rack_noc.glb      (Baie 19" minimaliste)
  - router_core.glb   (Routeur Core FRR avec LEDs émissives)
  - switch_l2.glb     (Switch L2 24 ports)
  - phone_noc.glb     (Smartphone Telegram NOC)
"""
import os
import sys

try:
    import bpy
except ImportError:
    print("Blender (bpy) n'est pas installé dans cet environnement.")
    print("Le moteur Three.js utilise automatiquement le repli PBR procédural haute fidélité.")
    sys.exit(0)

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, rgba, metallic=0.2, roughness=0.3, emission=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = 2.0
    return mat


def add_beveled_box(name, size, location, mat, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(scale=True)
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = bevel
    mod.segments = 3
    obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False)
    print(f"[bpy] Exporté : {path}")


def build_rack():
    clear_scene()
    alu = make_material("Aluminum", (0.86, 0.89, 0.93, 1.0), metallic=0.75, roughness=0.26)
    shell = make_material("WhiteShell", (0.97, 0.98, 0.99, 1.0), metallic=0.1, roughness=0.32)
    for sx in (-1.45, 1.45):
        for sy in (-0.85, 0.85):
            add_beveled_box(f"Post_{sx}_{sy}", (0.12, 0.12, 3.85), (sx, sy, 0), alu, 0.015)
    add_beveled_box("TopCap", (3.08, 1.88, 0.14), (0, 0, 1.92), shell, 0.03)
    add_beveled_box("BaseCap", (3.16, 1.96, 0.18), (0, 0, -1.86), shell, 0.03)
    export_glb("rack_noc.glb")


def build_router():
    clear_scene()
    body = make_material("Chassis", (0.96, 0.97, 0.99, 1.0), metallic=0.25, roughness=0.28)
    bezel = make_material("Bezel", (0.06, 0.09, 0.16, 1.0), metallic=0.45, roughness=0.35)
    accent = make_material("Indigo", (0.15, 0.39, 0.92, 1.0), metallic=0.3, roughness=0.25)
    led = make_material("LedGreen", (0.06, 0.73, 0.51, 1.0), emission=(0.06, 0.73, 0.51, 1.0))
    add_beveled_box("RouterBody", (2.66, 1.38, 0.56), (0, 0, 0), body, 0.05)
    add_beveled_box("FrontBezel", (2.50, 0.06, 0.40), (0, -0.71, 0), bezel, 0.02)
    add_beveled_box("AccentStripe", (2.50, 0.03, 0.04), (0, -0.73, 0.21), accent, 0.008)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=(1.08, -0.74, 0.08))
    bpy.context.active_object.data.materials.append(led)
    export_glb("router_core.glb")


def build_switch():
    clear_scene()
    body = make_material("SwitchBody", (0.96, 0.97, 0.99, 1.0), metallic=0.22, roughness=0.3)
    bezel = make_material("SwitchBezel", (0.06, 0.09, 0.16, 1.0), metallic=0.4, roughness=0.38)
    emerald = make_material("Emerald", (0.06, 0.73, 0.51, 1.0), emission=(0.06, 0.73, 0.51, 1.0))
    add_beveled_box("SwitchBody", (2.66, 1.38, 0.48), (0, 0, 0), body, 0.045)
    add_beveled_box("SwitchBezel", (2.50, 0.06, 0.34), (0, -0.71, 0), bezel, 0.02)
    add_beveled_box("EmeraldStripe", (2.50, 0.03, 0.04), (0, -0.73, 0.17), emerald, 0.008)
    export_glb("switch_l2.glb")


def build_phone():
    clear_scene()
    frame = make_material("Titanium", (0.06, 0.09, 0.16, 1.0), metallic=0.85, roughness=0.18)
    screen = make_material("Screen", (0.97, 0.98, 0.99, 1.0), metallic=0.0, roughness=0.12)
    add_beveled_box("PhoneBody", (1.16, 0.12, 2.28), (0, 0, 0), frame, 0.06)
    add_beveled_box("PhoneScreen", (1.02, 0.02, 2.12), (0, -0.065, 0), screen, 0.01)
    export_glb("phone_noc.glb")


if __name__ == "__main__":
    build_rack()
    build_router()
    build_switch()
    build_phone()
    print("[bpy] Tous les assets 3D PBR ont été générés avec succès.")
