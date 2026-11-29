import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.YT_API_KEY;
if (!KEY) {
  console.log('YT_API_KEY is not set. Add it in Settings > Secrets and variables > Actions. Skipping.');
  process.exit(0);
}

const file = new URL('../content.json', import.meta.url);
const data = JSON.parse(await readFile(file, 'utf8'));
const videos = Array.isArray(data.videos) ? data.videos : [];
const channels = Object.entries(data.channels || {}).filter(([, c]) => c && c.channelId);
const videoIds = [...new Set(
  videos
    .filter((v) => v && (v.platform || 'youtube') === 'youtube' && v.id)
    .map((v) => String(v.id)),
)];

if (!channels.length && !videoIds.length) {
  console.log('No YouTube channel or video IDs in content.json. Nothing to do.');
  process.exit(0);
}

let changed = false;

async function getJson(url, label) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${label} ${res.status}: ${body.slice(0, 400)}`);
  }
  return res.json();
}

if (channels.length) {
  const ids = channels.map(([, c]) => c.channelId).join(',');
  const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(ids)}&key=${encodeURIComponent(KEY)}`;
  const json = await getJson(url, 'YouTube channels API');

  for (const item of json.items || []) {
    const found = channels.find(([, c]) => c.channelId === item.id);
    if (!found) continue;
    const channel = found[1];
    const subscribers = Number(item.statistics?.subscriberCount);
    const videoCount = Number(item.statistics?.videoCount);

    if (Number.isFinite(subscribers) && subscribers > 0 && channel.subscribers !== subscribers) {
      channel.subscribers = subscribers;
      changed = true;
      console.log(`${channel.name}: ${subscribers} subscribers`);
    }
    if (Number.isFinite(videoCount) && videoCount > 0 && channel.videos !== videoCount) {
      channel.videos = videoCount;
      changed = true;
      console.log(`${channel.name}: ${videoCount} videos`);
    }
  }
}

if (videoIds.length) {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(videoIds.join(','))}&key=${encodeURIComponent(KEY)}`;
  const json = await getJson(url, 'YouTube videos API');
  const byId = new Map((json.items || []).map((item) => [item.id, item]));

  for (const video of videos) {
    if (!video || (video.platform || 'youtube') !== 'youtube' || !video.id) continue;
    const item = byId.get(String(video.id));
    if (!item) continue;
    const views = Number(item.statistics?.viewCount);
    if (Number.isFinite(views) && views >= 0 && video.views !== views) {
      video.views = views;
      changed = true;
      console.log(`${video.title || video.id}: ${views} views`);
    }
  }
}

if (!changed) {
  console.log('No changes.');
  process.exit(0);
}

data.updated = new Date().toISOString().slice(0, 10);
await writeFile(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log('content.json updated.');
