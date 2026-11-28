import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.YT_API_KEY;
if (!KEY) {
  console.log('YT_API_KEY is not set. Add it in Settings > Secrets and variables > Actions. Skipping.');
  process.exit(0);
}

const file = new URL('../content.json', import.meta.url);
const data = JSON.parse(await readFile(file, 'utf8'));

const channels = Object.entries(data.channels || {}).filter(([, c]) => c && c.channelId);
if (!channels.length) {
  console.log('No channelId values in content.json. Nothing to do.');
  process.exit(0);
}

const ids = channels.map(([, c]) => c.channelId).join(',');
const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(ids)}&key=${encodeURIComponent(KEY)}`;
const res = await fetch(url);

if (!res.ok) {
  const body = await res.text();
  throw new Error(`YouTube API ${res.status}: ${body.slice(0, 400)}`);
}

const json = await res.json();
let changed = false;

for (const item of json.items || []) {
  const found = channels.find(([, c]) => c.channelId === item.id);
  if (!found) continue;
  const channel = found[1];
  const subscribers = Number(item.statistics?.subscriberCount);
  const videos = Number(item.statistics?.videoCount);

  if (Number.isFinite(subscribers) && subscribers > 0 && channel.subscribers !== subscribers) {
    channel.subscribers = subscribers;
    changed = true;
    console.log(`${channel.name}: ${subscribers} subscribers`);
  }
  if (Number.isFinite(videos) && videos > 0 && channel.videos !== videos) {
    channel.videos = videos;
    changed = true;
    console.log(`${channel.name}: ${videos} videos`);
  }
}

if (!changed) {
  console.log('No changes.');
  process.exit(0);
}

data.updated = new Date().toISOString().slice(0, 10);
await writeFile(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log('content.json updated.');
