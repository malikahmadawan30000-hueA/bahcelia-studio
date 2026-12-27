
from pathlib import Path
from PIL import Image
import io

ASSETS_DIR = Path("frontend/assets")

# Logo ko original PNG hi rehne dena.
SKIP_FILES = {"bahcelia-logo.png"}

MAX_DIMENSION = 2000
WEBP_QUALITY = 82

total_before = 0
total_after = 0

for image_path in ASSETS_DIR.iterdir():

    if not image_path.is_file():
        continue

    if image_path.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
        continue

    if image_path.name in SKIP_FILES:
        print(f"Skipped: {image_path.name}")
        continue

    try:
        with Image.open(image_path) as image:

            image.load()

            original_size = image_path.stat().st_size
            total_before += original_size

            # Keep aspect ratio and limit oversized images.
            image.thumbnail(
                (MAX_DIMENSION, MAX_DIMENSION),
                Image.Resampling.LANCZOS
            )

            output_path = image_path.with_suffix(".webp")

            save_options = {
                "format": "WEBP",
                "quality": WEBP_QUALITY,
                "method": 6
            }

            if image.mode in ("RGBA", "LA"):
                image.save(output_path, **save_options)
            else:
                image.convert("RGB").save(
                    output_path,
                    **save_options
                )

            optimized_size = output_path.stat().st_size
            total_after += optimized_size

            print(
                f"{image_path.name}: "
                f"{original_size / 1024 / 1024:.2f} MB "
                f"-> {optimized_size / 1024 / 1024:.2f} MB"
            )

    except Exception as error:
        print(f"Could not optimize {image_path.name}: {error}")

print("\n----- OPTIMIZATION SUMMARY -----")
print(f"Original total: {total_before / 1024 / 1024:.2f} MB")
print(f"WebP total: {total_after / 1024 / 1024:.2f} MB")

if total_before:
    saving = (1 - total_after / total_before) * 100
    print(f"Size reduction: {saving:.1f}%")
