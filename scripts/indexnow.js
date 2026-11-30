#!/usr/bin/env node

// Tells IndexNow search engines (Bing, Yandex and others) which pages changed. Free.
//   node scripts/indexnow.js            submit pages changed in the last commit
//   node scripts/indexnow.js --all      submit every URL in sitemap.xml
//   node scripts/indexnow.js --dry-run  print the payload, no network requests
// Every failure only warns and exits 0, so this can never fail a deploy.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HOST = 'jonathangrishamauthor.com';
// Public by design: ownership is proven by serving /<key>.txt. Not a secret.
const KEY = '6bba89dd29d3bbe378d6426cfe977f04';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const TIMEOUT_MS = 15000;

const ALL = process.argv.includes('--all');
const DRY_RUN = process.argv.includes('--dry-run');

function sitemapUrls() {
  const xml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1].replace(/&amp;/g, '&'));
  return [...new Set(urls)].filter((url) => new URL(url).host === HOST);
}

function changedUrls() {
  const output = execFileSync('git', ['diff', '--name-only', '--no-renames', 'HEAD~1', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Only page files count. Shared files such as style.css do not.
  return new Set(output.split(/\r?\n/)
    .filter((file) => /^(books\/)?[^/]+\.html$/.test(file))
    .map((file) => (file === 'index.html' ? '/' : `/${file.slice(0, -'.html'.length)}`))
    .map((pathname) => `https://${HOST}${pathname}`));
}

async function keyIsReady() {
  const response = await fetch(KEY_LOCATION, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status === 403) {
    console.warn('IndexNow warning: key check got HTTP 403 (Cloudflare may block runners). Submitting anyway.');
    return true;
  }
  if (response.status === 200 && (await response.text()).trim() === KEY) return true;
  console.warn(`IndexNow warning: ${KEY_LOCATION} did not return the key (HTTP ${response.status}). Skipping.`);
  return false;
}

async function main() {
  let urlList = sitemapUrls();
  if (!ALL) {
    let changed;
    try {
      changed = changedUrls();
    } catch (error) {
      console.warn(`IndexNow warning: could not determine changed pages (${error.message.split('\n')[0]}). Nothing submitted.`);
      return;
    }
    urlList = urlList.filter((url) => changed.has(url));
  }
  if (!urlList.length) {
    console.log('IndexNow: no changed pages to submit.');
    return;
  }

  const payload = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
  if (DRY_RUN) {
    console.log(`IndexNow dry run: would POST ${urlList.length} URL(s) to ${ENDPOINT}`);
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  if (!(await keyIsReady())) return;
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // 200 = accepted, 202 = accepted with key validation pending.
  const log = response.ok ? console.log : console.warn;
  log(`IndexNow${response.ok ? '' : ' warning'}: HTTP ${response.status} for ${urlList.length} URL(s).`);
}

main().catch((error) => {
  console.warn(`IndexNow warning: ${error.message}`);
});
