"""Build the page data and the local backup images for the Teyvat birthday calendar.

Reads the birthday dataset under research/ and writes, inside this project:
``public/data.js`` (page data, shipped with the build) and ``backup/art``,
``backup/icon`` (WebP copies of the birthday artworks and the chibi character
sprites, kept in the project only).

The page shows every image from its image host: the Miyoushe CDN for the
official artworks (the one artwork taken from Bilibili from its CDN), and the
BWIKI CDN for the sprites. The local copies are only backups, tried by the page
when a host image fails to load, so they are kept at WebP quality 90. Nothing
here copies the originals: each backup is a reduced derivative, and the dataset
under research/ keeps the originals.

The chibi sprites are the frames the BWIKI birthday calendar shows for each
character, nearly all of them frames of the game's own chat emotes. The page
and the images are downloaded into ``cache/birthday-calendar/bwiki`` and only
read back from there.

The detail dialog also links, per character and year, to the Bilibili video in
which the character's voice actor reads that year's birthday letter. Those
links come from ``cv_readings.json`` next to the dataset (see
tools/scripts/characters/collect_cv_readings.mjs); nothing is downloaded for
them, the page only carries the addresses.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

PROJECT_DIR = Path(__file__).resolve().parents[1]
ROOT = next(p for p in PROJECT_DIR.parents if (p / "tools/workspace/layout.json").is_file())
DATASET_DIR = ROOT / "research/Extracted/characters/character_birthdays"
BWIKI_CACHE = ROOT / "cache/birthday-calendar/bwiki"
PUBLIC_DIR = PROJECT_DIR / "public"
BACKUP_DIR = PROJECT_DIR / "backup"
BWIKI_CALENDAR = "https://wiki.biligame.com/ys/" + urllib.parse.quote("生日日历")
ART_SIZE = 480
# 本地兜底图统一 WebP 90%
ART_QUALITY = 90
ICON_QUALITY = 90
ICON_SIZE = 96
# 米游社图床（阿里云 OSS）能按参数即时缩放并转 WebP，页面用它加载贺图
OSS_HOST = "upload-bbs.miyoushe.com"
OSS_VARIANT = "?x-oss-process=image/resize,w_1000/format,webp/quality,q_90"
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
CELL = re.compile(r'<a href="(/ys/[^"]*)" title="([^"]+)"><img alt="([^"]+)" src="([^"]+)"')


def download(url: str, target: Path) -> Path:
    """Fetch *url* into *target* unless it is already there."""
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(request, timeout=60) as response:
            target.write_bytes(response.read())
        time.sleep(0.25)
    return target


def chibi_sprites() -> dict[str, str]:
    """Character name → address of the chibi sprite the BWIKI calendar uses."""
    page = download(BWIKI_CALENDAR, BWIKI_CACHE / "calendar.html").read_text(encoding="utf-8")
    frame = page[page.index('id="frameNpc"'):]
    sprites = {}
    for _, name, _, url in CELL.findall(frame):
        sprites.setdefault(name, url)
    if not sprites:
        raise ValueError("BWIKI 生日日历页里没有解析到任何角色头像，页面结构可能已变")
    (BWIKI_CACHE / "sprites.json").write_text(
        json.dumps(sprites, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    return sprites


def save_webp(image: Image.Image, path: Path, quality: int) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=quality, method=6)
    return path.stat().st_size


def cv_readings() -> tuple[dict[tuple[str, int], dict], str]:
    """(character name, year) → the video where the character's voice actor reads
    that year's birthday letter, plus the time this file was generated.

    The file is written by tools/scripts/characters/collect_cv_readings.mjs. It is
    part of the dataset, so a missing file is an error rather than a page without
    the links.
    """
    path = DATASET_DIR / "cv_readings.json"
    if not path.is_file():
        raise ValueError(f"找不到 {path}。先运行 tools/scripts/characters/collect_cv_readings.mjs 生成它")
    data = json.loads(path.read_text(encoding="utf-8"))
    readings = {(entry["name"], entry["year"]): entry for entry in data["entries"]}
    if len(readings) != len(data["entries"]):
        raise ValueError("cv_readings.json 里有同一个“角色 + 年份”的两条读信视频")
    return readings, data["generated_at"]


def build() -> dict:
    dataset = json.loads((DATASET_DIR / "character_birthdays.json").read_text(encoding="utf-8"))
    wanted = [c for c in dataset["characters"] if c["birthday"]]
    sprites = chibi_sprites()
    missing = [c["name"] for c in wanted if c["name"] not in sprites]
    if missing:
        raise ValueError(f"BWIKI 生日日历页上没有这些角色的头像：{missing}")

    characters = []
    art_bytes = icon_bytes = 0
    readings, readings_generated_at = cv_readings()
    linked_readings: set[tuple[str, int]] = set()
    for character in wanted:
        name = character["name"]
        years = []
        for entry in character["years"]:
            artwork, mail = entry["artwork"], entry["mail"]
            record = {"year": entry["year"], "date": entry["date"], "art": None, "mail": None}
            if artwork:
                image = artwork["images"][0]
                # The one artwork taken from Bilibili has no Miyoushe post id.
                key = artwork.get("post_id") or f"{name}_{artwork['published_date']}"
                with Image.open(DATASET_DIR / image["file"]) as picture:
                    # 长宽比写进数据，页面据此先留好位置，图加载完不会跳动
                    ratio = round(picture.width / picture.height, 4)
                    reduced = picture.convert("RGB")
                    reduced.thumbnail((ART_SIZE, ART_SIZE), Image.LANCZOS)
                    backup = f"art/a{key}.webp"
                    art_bytes += save_webp(reduced, BACKUP_DIR / backup, ART_QUALITY)
                url = image["url"]
                hosted = url + OSS_VARIANT if urllib.parse.urlparse(url).hostname == OSS_HOST else url
                record.update(
                    art=f"backup/{backup}",
                    artSrc=hosted,
                    artUrl=url,
                    artRatio=ratio,
                    title=artwork["title"],
                    caption=artwork["caption"],
                    artist=artwork["artist"],
                )
            if mail:
                record["mail"] = {
                    "title": mail["title"],
                    "sender": mail["sender"],
                    "date": mail["date"],
                    "paragraphs": mail["paragraphs"],
                    "rewards": [[r["name"], r.get("count") or ""] for r in mail["rewards"]],
                }
            reading = readings.get((name, entry["year"]))
            if reading:
                linked_readings.add((name, entry["year"]))
                record["cvRead"] = {
                    "url": reading["url"],
                    "title": reading["title"],
                    "uploader": reading["uploader"],
                    "cv": reading["cv"],
                    "duration": reading["duration"],
                }
            years.append(record)
        years.sort(key=lambda y: y["year"])

        sprite = Path(urllib.parse.urlparse(sprites[name]).path).name
        source = download(sprites[name], BWIKI_CACHE / "sprites" / sprite)
        with Image.open(source) as picture:
            icon = picture.convert("RGBA").resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)
        icon_path = f"icon/t{name}.webp"
        icon_bytes += save_webp(icon, BACKUP_DIR / icon_path, ICON_QUALITY)
        characters.append(
            {
                "name": name,
                "birthday": character["birthday"],
                "element": character["element"],
                "rarity": character["rarity"],
                "releaseDate": character["release_date"],
                "spriteUrl": sprites[name],
                "icon": f"backup/{icon_path}",
                "years": years,
            }
        )
    characters.sort(key=lambda c: (c["birthday"], c["name"]))
    # 读信视频只能挂在数据集里有的“角色 + 年份”上。对不上说明两份数据不同步，不能悄悄少挂几条
    unlinked = sorted(set(readings) - linked_readings)
    if unlinked:
        raise ValueError(f"cv_readings.json 里有对不上生日数据集的条目：{unlinked}")
    data = {
        "generatedAt": dt.datetime.now().isoformat(timespec="seconds"),
        "datasetGeneratedAt": dataset["generated_at"],
        "cvReadingsGeneratedAt": readings_generated_at,
        "counts": dataset["counts"],
        "characters": characters,
    }
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    (PUBLIC_DIR / "data.js").write_text(
        "window.BIRTHDAY_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print(
        f"角色 {len(characters)} 位，Q 版头像 {icon_bytes / 1024:.0f} KB；"
        f"详情图 {sum(1 for c in characters for y in c['years'] if y['art'])} 张，{art_bytes / 1048576:.1f} MB；"
        f"CV 读信 {len(linked_readings)} 条；"
        f"data.js {(PUBLIC_DIR / 'data.js').stat().st_size / 1048576:.2f} MB"
    )
    return data


def main() -> None:
    parser = argparse.ArgumentParser(description="生成生日日历页面的数据与本地兜底图")
    parser.parse_args()
    build()


if __name__ == "__main__":
    main()
