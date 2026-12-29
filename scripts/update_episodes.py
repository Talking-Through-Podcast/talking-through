"""Bring episodes.json up to date with the channel's full-length videos.

Uses YouTube's public feed (latest 15 full videos, no Shorts). If the
YT_API_KEY secret is set, uses the official YouTube Data API instead.
"""
import json, os, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

# The channel ID with "UC" swapped for "UULF" is YouTube's list of its full-length videos.
PLAYLIST = "UULFJExRlogg9gTyHHZQK2cjSA"
SKIP = {"ABTv3IkEGcE"}  # 50-second trailer, not an episode
FILE = Path(__file__).resolve().parent.parent / "episodes.json"


def get(url):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except OSError as e:
            # Only the error type: the API address contains the key.
            error = f"{type(e).__name__} {getattr(e, 'code', '')}".strip()
            if attempt < 3:
                time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"YouTube did not answer ({error})")


def parse_feed(xml):
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    return [{"id": e.findtext("yt:videoId", namespaces=ns), "title": e.findtext("a:title", namespaces=ns)}
            for e in ET.fromstring(xml).findall("a:entry", ns)]


def parse_api(raw):
    return [{"id": i["snippet"]["resourceId"]["videoId"], "title": i["snippet"]["title"]}
            for i in json.loads(raw)["items"]]


def latest():
    key = os.environ.get("YT_API_KEY")
    if key:
        q = urllib.parse.urlencode({"part": "snippet", "maxResults": 50, "playlistId": PLAYLIST, "key": key})
        return parse_api(get("https://www.googleapis.com/youtube/v3/playlistItems?" + q))
    return parse_feed(get("https://www.youtube.com/feeds/videos.xml?playlist_id=" + PLAYLIST))


def clean(title):
    # Tidy invisible spaces and special hyphens so titles wrap and search cleanly.
    return " ".join(title.replace("\u200b", "").replace("\u2011", "-").split())


def merge(new, old):
    """Newest first. Picks up new and renamed videos, and drops recent ones that were taken down."""
    new = [{"id": e["id"], "title": clean(e["title"])} for e in new if e["id"] not in SKIP]
    if not new:
        return old
    ids = {e["id"] for e in new}
    known = [i for i, e in enumerate(old) if e["id"] in ids]
    older = old[known[-1] + 1:] if known else old
    return new + [e for e in older if e["id"] not in ids]


def main():
    old = json.loads(FILE.read_text("utf-8"))
    try:
        result = merge(latest(), old)
    except Exception as e:
        # Keep the current list, so the app never breaks because YouTube is unreachable.
        print(f"::warning::Episode list not updated: {e}")
        return
    if result != old:
        FILE.write_text("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in result) + "\n]\n", "utf-8")
    print(f"{len(result)} episodes, {len({e['id'] for e in result} - {e['id'] for e in old})} new")


if __name__ == "__main__":
    main()
