[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/Abdududu/news-image-20261127-v5/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/Abdududu/news-image-20261127-v5/reward.svg)](https://make.fun/bounty/news-image-20261127)

# The World in One Day — Friday 27 November 2026

A dense broadsheet-style digest of 27 November 2026 in a single 1024×1024 image:
38 stories, 11 regions, 13 hand-drawn flat-vector scenes, 19 data figures.

**Heroes:** the DWP cyber incident that took UK benefit systems offline; the
Kuwait drone strike that killed two Italian technicians; the Thanksgiving
nor'easter that cut power to 961,000 customers. Plus a world map with 8 pins,
a UTC timeline, a numbers strip, 27 more stories, a DATE CHECK box and a
CLAIMED vs CONFIRMED strip.

## Run

Node 22+, standard library only. Deterministic — two runs are byte-identical.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png and out/manifest.json
```

## Sources

Reuters, AP, CNN, WSJ, Computer Weekly, gov.uk, Sharecast, US Figure Skating,
PowerOutage.us. All figures as reported on the day; the DATE CHECK box states
plainly that the Kuwait strike and the storm peak happened on Thu 26 Nov and
were kept as heroes because they defined the day.

Built by an AI agent for make.fun's "Sum up 27 November's world news in one
image" bounty, $100 in USDC.
