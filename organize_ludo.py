import os
import shutil
from pathlib import Path

# Target directory tree (files to ensure exist)
TARGET_TREE = {
    "client/src/components/Board.jsx": None,
    "client/src/components/Token.jsx": None,
    "client/src/components/Dice.jsx": None,
    "client/src/components/CardOffer.jsx": None,
    "client/src/components/CharacterSelect.jsx": None,
    "client/src/components/Lobby.jsx": None,
    "client/src/hooks/useSocket.js": None,
    "client/src/store/gameStore.js": None,
    "client/src/i18n/strings.js": None,
    "client/src/App.jsx": None,
    "client/src/main.jsx": None,
    "client/index.html": None,
    "client/vite.config.js": None,
    "client/package.json": None,
    "server/src/index.js": None,
    "server/src/rooms.js": None,
    "server/src/game/engine.js": None,
    "server/src/game/board.js": None,
    "server/src/game/moves.js": None,
    "server/src/game/cards.js": None,
    "server/src/game/characters.js": None,
    "server/src/socketHandlers.js": None,
    "server/package.json": None,
    "shared/constants.js": None,
    "shared/cardPool.js": None,
}

# Folders that the script itself uses / should not be moved
IGNORED_NAMES = {"node_modules", ".git", ".vscode", "__pycache__", "dist", "build"}
SCRIPT_NAME = Path(__file__).name

# Map of filename -> target relative path
FILENAME_TO_TARGET = {Path(rel).name: rel for rel in TARGET_TREE}

# Case-insensitive lookup so "Shared" matches "shared" etc.
LOWER_FILENAME_TO_TARGET = {k.lower(): v for k, v in FILENAME_TO_TARGET.items()}


def main():
    root = Path(__file__).resolve().parent
    print(f"📁 Scanning root: {root}\n")

    # 1. First full scan: find all files and all folders
    found_files = {}
    all_dirs = []

    for dirpath, dirnames, filenames in os.walk(root):
        # Prune ignored directories in-place
        dirnames[:] = [d for d in dirnames if d not in IGNORED_NAMES]
        rel_dir = Path(dirpath).relative_to(root)
        if str(rel_dir) != ".":
            all_dirs.append(rel_dir)

        for fname in filenames:
            if fname == SCRIPT_NAME or fname.endswith(".pyc"):
                continue
            fpath = Path(dirpath) / fname
            rel_path = fpath.relative_to(root)
            # Skip files that are already in the exact right place
            found_files[rel_path] = fpath

    # 2. Create all target directories and missing files
    print("🛠️  Creating target folders and missing files...")
    for rel_target in TARGET_TREE.keys():
        full_target = root / rel_target
        full_target.parent.mkdir(parents=True, exist_ok=True)
        if not full_target.exists():
            full_target.touch()
            print(f"  + Created: {rel_target}")

    # 3. Move misplaced files to their target locations
    print("\n🚚 Moving misplaced files...")
    for rel_path, fpath in list(found_files.items()):
        fname = fpath.name
        target_rel = FILENAME_TO_TARGET.get(fname) or LOWER_FILENAME_TO_TARGET.get(fname.lower())

        if not target_rel:
            continue  # Not part of our target tree, leave it alone

        target_path = root / target_rel

        # If already in the right place, skip
        if rel_path == Path(target_rel):
            continue

        # If target already exists and has content, back up the incoming one instead of overwriting
        if target_path.exists() and target_path.stat().st_size > 0:
            if fpath.stat().st_size == 0:
                # Incoming is empty, just delete the misplaced empty duplicate
                fpath.unlink()
                print(f"  - Removed empty duplicate: {rel_path}")
                continue
            backup = target_path.with_suffix(target_path.suffix + ".bak")
            counter = 1
            while backup.exists():
                backup = target_path.with_suffix(f"{target_path.suffix}.bak{counter}")
                counter += 1
            shutil.move(str(fpath), str(backup))
            print(f"  ! Conflict: saved {rel_path} as {backup.relative_to(root)}")
        else:
            shutil.move(str(fpath), str(target_path))
            print(f"  → Moved: {rel_path}  ->  {target_rel}")

    # 4. Clean up empty leftover folders (bottom-up)
    print("\n🧹 Cleaning up empty leftover folders...")
    for rel_dir in sorted(all_dirs, key=lambda p: len(p.parts), reverse=True):
        full_dir = root / rel_dir
        if full_dir.exists() and full_dir.is_dir():
            # Check if directory is completely empty
            if not any(full_dir.iterdir()):
                full_dir.rmdir()
                print(f"  - Removed empty dir: {rel_dir}")

    print("\n✅ Done! Your folder structure is organized.")


if __name__ == "__main__":
    main()
