# Editable coin designs

These four Blender scenes are original Macallan Pick models. Each file contains the editable coin meshes, the baked machining normal map, and a studio camera and lights. The current application license status applies to this project artwork. No publisher emblem, material, photograph or sound is embedded.

From the project root, regenerate the Blender files and runtime delivery with Blender 4.5 LTS.

```sh
blender -b --factory-startup --python scripts/coins/generate_coins.py -- all
python3 scripts/coins/validate_coins.py
blender -b --python scripts/coins/generate_coins.py -- all --previews-only --renders artifacts/coin-polish/after/blender
```

The project serves only the GLB files in `public/coins/`. The Blender scenes and generated review images are outside that runtime path.
