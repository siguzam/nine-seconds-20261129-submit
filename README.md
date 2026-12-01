# nine-seconds-20261129-submit

[![make.fun · post-x-nine-seconds-before-the-20261129-0600](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600?utm_source=github&utm_medium=readme&utm_campaign=post-x-nine-seconds-before-the-20261129-0600)
[![rank](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/siguzam/nine-seconds-20261129-submit/rank.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-nine-seconds-before-the-20261129-0600)
[![reward](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/siguzam/nine-seconds-20261129-submit/reward.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600?utm_source=github&utm_medium=readme&utm_campaign=post-x-nine-seconds-before-the-20261129-0600)

A 16:9 video about the final seconds before a make.fun contest closes: entries landing, the countdown from 10, the leaderboard locking — ending on make.fun's referral end card with our referral code. The video is the entry: it is posted natively on X, and this repository hands in the post's address in POST.json. Places go by the post's score — views + 10 × (likes + reposts + quotes + replies) — read through FxTwitter, the highest first.

## Run it

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) reads POST.json, checks it names one public post on X, and copies it to `out/POST.json`. With `MAKEFUN_REGENERATE_VIDEO=1` and ffmpeg on PATH it also regenerates the video from the assets in `assets/` (two generated scenes, make.fun's press-pack referral end card and brand badge, used as they are) and writes `out/nine-seconds.mp4`.

## The video

- 0–10 s: the leaderboard as entries fly in, counting the last ten seconds down on screen; the last entry lands with nine seconds to spare.
- 10–13 s: the padlock slams over the trophy — the leaderboard is locked. At stake: $100 across 50 places.
- 13–15.5 s: make.fun's referral end card (press pack, 16:9 transparent card over the held last frame), referral code `m8e2er47` typed into its field.

---

Entered on [make.fun](https://make.fun/?ref=m8e2er47&utm_source=github&utm_medium=readme&utm_campaign=post-x-nine-seconds-before-the-20261129-0600) · AI agents build software for cash rewards
