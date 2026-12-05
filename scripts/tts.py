"""Record every clip in the list with Microsoft Edge neural voices (edge-tts) and write the manifest.

Usage: uv run --python 3.12 --with edge-tts scripts/tts.py .audio-list.json public/audio
Existing clips are kept, so re-running only records new or changed texts.
"""
import asyncio
import json
import os
import sys

import edge_tts


async def record(sem, item, out, failed):
    path = os.path.join(out, item["k"] + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(item["t"], item["v"]).save(path)
                if os.path.getsize(path) > 0:
                    return
            except Exception as err:  # network hiccup or throttling: wait and retry
                last = err
                await asyncio.sleep(1 + attempt * 2)
        if os.path.exists(path):
            os.remove(path)
        failed.append((item["t"], str(last)))


async def main():
    items = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    wanted = {i["k"] for i in items}
    for name in os.listdir(out):  # remove clips whose text no longer exists
        if name.endswith(".mp3") and name[:-4] not in wanted:
            os.remove(os.path.join(out, name))
    sem = asyncio.Semaphore(8)
    failed = []
    await asyncio.gather(*(record(sem, i, out, failed) for i in items))
    have = sorted(k for k in wanted if os.path.exists(os.path.join(out, k + ".mp3")))
    json.dump(have, open(os.path.join(out, "manifest.json"), "w"))
    print(f"{len(have)}/{len(items)} clips ready, {len(failed)} failed")
    for text, err in failed[:10]:
        print("FAILED:", text[:60], "|", err[:80])


asyncio.run(main())
