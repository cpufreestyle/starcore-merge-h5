#!/usr/bin/env node
/* 把根目录的 web 源同步进 Android 壳的内嵌资源目录。
 *
 * 背景（2026-12-08 事故记录）：android/app/src/main/assets/web/ 是一份**手工拷贝**，
 * 曾经长期落后于根目录源码——根目录已移除支付能力后，这份副本仍带着
 * COIN_PACKS（¥6/¥25/¥50/¥128）与 simulatePayment() 假支付弹窗，
 * 而且它在公开仓库里被 git 跟踪。也就是说"清理支付"这件事只做了表面的一半。
 *
 * 所以：改完 js/ 或 index.html 之后，构建 APK 前必须跑一次本脚本。
 *   node scripts/sync-android-assets.mjs        # 同步
 *   node scripts/sync-android-assets.mjs --check # 只检查差异，有差异则退出码 1
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dst = join(root, 'android/app/src/main/assets/web');

const FILES = [
  'index.html',
  'css/style.css',
  'js/shop.js',
  'js/game.js',
  'js/ads.js',
  'js/audio.js',
];

const checkOnly = process.argv.includes('--check');
const drift = [];

for (const f of FILES) {
  const src = join(root, f);
  const out = join(dst, f);
  if (!existsSync(src)) { console.warn(`跳过（源不存在）: ${f}`); continue; }
  const a = readFileSync(src);
  const b = existsSync(out) ? readFileSync(out) : null;
  if (a.equals(b)) continue;
  drift.push(f);
  if (checkOnly) continue;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, a);
  console.log(`已同步: ${f}  (${a.length} bytes)`);
}

if (checkOnly) {
  if (drift.length) {
    console.error(`\n✗ 内嵌副本与源码不一致（${drift.length} 个文件）：\n  ${drift.join('\n  ')}`);
    console.error('\n构建 APK 前请执行: node scripts/sync-android-assets.mjs');
    process.exit(1);
  }
  console.log('✓ 内嵌副本与源码一致');
} else {
  console.log(drift.length ? `\n完成，共同步 ${drift.length} 个文件。` : '无需同步，副本已是最新。');
}
