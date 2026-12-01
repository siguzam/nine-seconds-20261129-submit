// Nine seconds before the deadline — make.fun entry (Node 22, standard library only).
//
// The entry is the X post itself: a short 16:9 video about the final seconds before
// a make.fun contest closes — entries landing, the countdown, the leaderboard locking —
// ending on make.fun's referral end card from the press pack, with our referral code
// typed into its field. This program hands the gate the post's address:
//
//   1. It reads POST.json at the repository root, checks it names one public post on
//      X (https://x.com/<handle>/status/<id>), and copies it to /output/POST.json,
//      where the house reads it. That is the graded behaviour, and it is all the
//      program does on a plain run.
//   2. Only when MAKEFUN_REGENERATE_VIDEO=1 — and ffmpeg plus the assets shipped in
//      assets/ are present — it also regenerates the video with ffmpeg and writes it
//      to /output/nine-seconds.mp4. The render is two passes: a 13-second base clip
//      (10-second countdown over the leaderboard scene, then the lock slamming over
//      the trophy), then make.fun's own press recipe for the referral end card
//      (transparent 16:9 card over the held last frame, blur + desaturation easing
//      in, our referral code typed into the field in JetBrains Mono Bold, ink
//      #191419) and the brand badge over the clip from its first frame until the
//      card comes in. If ffmpeg or an asset is missing, regeneration is skipped with
//      a warning and the POST.json hand-in still succeeds; if regeneration was asked
//      for and ffmpeg fails, the program fails loudly instead of handing in a stale
//      video.
//
// The video's creative, decided in the session that built this entry: open on the
// leaderboard as entries fly in, count the last ten seconds down on screen, cut to
// the padlock slamming over the trophy as the board locks, and say plainly what was
// at stake ($100 across 50 places) and that the last entry landed with nine seconds
// to spare. No view, like, repost, quote or reply in it is bought or botted — the
// score is whatever the post earns on its own.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in
// for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//   MAKEFUN_REGENERATE_VIDEO=1 MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const VIDEO_NAME = 'nine-seconds.mp4';

// Our make.fun referral code, verified from the kit CLI (`referrals`): the code in
// https://make.fun/r/m8e2er47. It goes into the end card's field, never anyone else's.
const REFERRAL_CODE = 'm8e2er47';

// A post address is https://x.com/<handle>/status/<id> (twitter.com passes too).
// The placeholder the starter ships is refused, as the gate refuses it.
const POST_URL_RE = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d{2,25})$/;

const DEJAVU_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const ASSETS = {
  leaderboard: 'scene-leaderboard.webp',
  lock: 'scene-lock.webp',
  card: 'makefun-card-16x9-transparent.webm',
  badge: 'makefun-badge-16x9.png',
  monoBold: 'JetBrainsMono-Bold.ttf',
};

function readPost(): string {
  let raw: string;
  try {
    raw = readFileSync(join(BOT_DIR, 'POST.json'), 'utf8');
  } catch (err) {
    console.error(`POST.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!);
  } catch {
    console.error('POST.json is not valid JSON');
    process.exit(1);
  }
  const url =
    parsed !== null && typeof parsed === 'object'
      ? (parsed as { url?: unknown }).url
      : undefined;
  if (typeof url !== 'string' || !POST_URL_RE.test(url)) {
    console.error(
      'POST.json must name one post on X as {"url": "https://x.com/<handle>/status/<id>"}',
    );
    process.exit(1);
  }
  return url;
}

function haveFfmpeg(): boolean {
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  return probe.status === 0;
}

// The video, in two ffmpeg passes. Stage 1 builds the 13-second base clip from the
// two generated scenes: 10 seconds of countdown over the leaderboard (entries
// landing), then a hard cut to the padlock over the trophy as the board locks.
// Stage 2 is make.fun's press recipe for the 16:9 referral end card (see
// https://make.fun/press/llms.txt): the transparent card over the last frame held
// 2.5 s, the clip blurring (sigma 28) and desaturating to 0.35 easing in over 0.8 s
// from the card's start, the caret covered white once the field rests (1.433 s
// into the card), and our referral code typed in at 62 px in JetBrains Mono Bold,
// ink #191419, starting x 432, centred on y 733. The brand badge overlays the
// clip from its first frame until the card comes in.
function regenerateVideo(): void {
  const assetsDir = join(BOT_DIR, 'assets');
  const missing = Object.values(ASSETS).filter((f) => !existsSync(join(assetsDir, f)));
  if (missing.length > 0) {
    console.error(`cannot regenerate the video: missing assets: ${missing.join(', ')}`);
    process.exit(1);
  }
  const sceneA = join(assetsDir, ASSETS.leaderboard);
  const sceneB = join(assetsDir, ASSETS.lock);
  const card = join(assetsDir, ASSETS.card);
  const badge = join(assetsDir, ASSETS.badge);
  const monoBold = join(assetsDir, ASSETS.monoBold);
  const out = join(OUTPUT_DIR, VIDEO_NAME);

  // Stage 1: 13 s base clip, 1920x1080, 30 fps.
  const stage1 = [
    '-loop', '1', '-t', '10', '-i', sceneA,
    '-loop', '1', '-t', '3', '-i', sceneB,
    '-filter_complex',
    '[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30,format=yuv420p[a];' +
      '[1:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30,format=yuv420p[b];' +
      '[a][b]concat=n=2:v=1:a=0,' +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='FINAL SECONDS - ENTRIES LANDING':fontsize=44:fontcolor=white:x=(w-text_w)/2:y=70:shadowcolor=black:shadowx=2:shadowy=2:enable='lt(t,10)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='%{eif\\:10-floor(t)\\:d}':fontsize=420:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2-40:shadowcolor=black:shadowx=4:shadowy=4:enable='lt(t,10)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='+1 ENTRY':fontsize=54:fontcolor=white:x=(w-text_w)/2:y=h-150:shadowcolor=black:shadowx=2:shadowy=2:enable='between(t,1.2,2.4)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='+1 ENTRY':fontsize=54:fontcolor=white:x=(w-text_w)/2:y=h-150:shadowcolor=black:shadowx=2:shadowy=2:enable='between(t,3.4,4.6)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='+1 ENTRY':fontsize=54:fontcolor=white:x=(w-text_w)/2:y=h-150:shadowcolor=black:shadowx=2:shadowy=2:enable='between(t,5.6,6.8)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='LAST ENTRY - 9 SECONDS TO SPARE':fontsize=54:fontcolor=white:x=(w-text_w)/2:y=h-150:shadowcolor=black:shadowx=2:shadowy=2:enable='between(t,8.0,10)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='LOCKED':fontsize=170:fontcolor=white:x=(w-text_w)/2:y=60:shadowcolor=black:shadowx=4:shadowy=4:enable='gte(t,10)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='The leaderboard is locked.':fontsize=56:fontcolor=white:x=(w-text_w)/2:y=250:shadowcolor=black:shadowx=2:shadowy=2:enable='gte(t,10)',` +
      `drawtext=fontfile=${DEJAVU_BOLD}:text='$100 - 50 places - one last entry':fontsize=46:fontcolor=white:x=(w-text_w)/2:y=985:shadowcolor=black:shadowx=2:shadowy=2:enable='gte(t,10)'[v]`,
    '-map', '[v]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30',
    '-y', join(OUTPUT_DIR, '.nine-seconds-base.mp4'),
  ];
  execFileSync('ffmpeg', stage1, { stdio: 'inherit' });

  // Stage 2: press end card + brand badge. The card starts at t=13 (the base is
  // 13 s, its last frame held 2.5 s); the field rests 1.433 s into the card.
  const cardStart = 13;
  const restAt = cardStart + 1.433;
  const stage2 = [
    '-i', join(OUTPUT_DIR, '.nine-seconds-base.mp4'),
    '-c:v', 'libvpx-vp9', '-i', card,
    '-i', badge,
    '-filter_complex',
    `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=2.5,format=yuva420p,split[clip][soft];` +
      `[soft]gblur=sigma=28,eq=saturation=0.35,fade=t=in:st=${cardStart}:d=0.8:alpha=1[soft];` +
      `[clip][soft]overlay[bg];` +
      `[1:v]format=yuva420p,setpts=PTS-STARTPTS+${cardStart}/TB[card];` +
      `[bg][card]overlay=eof_action=pass,` +
      `drawbox=x=430:y=692:w=9:h=81:color=white:t=fill:enable='gte(t,${restAt})',` +
      `drawtext=fontfile=${monoBold}:text=${REFERRAL_CODE}:fontsize=62:fontcolor=0x191419:x=432:y=733-text_h/2:enable='gte(t,${restAt})'[v];` +
      `[2:v]format=yuva420p[bdg];` +
      `[v][bdg]overlay=enable='lt(t,${cardStart})'[out]`,
    '-map', '[out]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
    '-movflags', '+faststart',
    '-y', out,
  ];
  execFileSync('ffmpeg', stage2, { stdio: 'inherit' });
  console.log(`regenerated ${out} (16:9, 15.5 s, ends on the referral card)`);
}

const url = readPost();

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POST.json'), join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  console.error(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
console.log(`handed in post ${url}`);

if (process.env.MAKEFUN_REGENERATE_VIDEO === '1') {
  if (!haveFfmpeg()) {
    console.error('MAKEFUN_REGENERATE_VIDEO=1 but ffmpeg is not on PATH; video not regenerated');
    process.exit(1);
  }
  try {
    regenerateVideo();
  } catch (err) {
    console.error(`video regeneration failed: ${(err as Error).message}`);
    process.exit(1);
  }
}
