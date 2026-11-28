# Admin guide

The site has a private editor at:

**https://reethan-art.github.io/ammamediachannel-/admin.html**

It is not linked in the site menu and is marked `noindex`. It can only save with a GitHub token, so visitors cannot change anything.

## What you can edit

- **Subscriber and video counts** for Amma Media Channel and S K RAM. One edit updates the hero stats, the two channel cards, and the Follow section.
- **Latest videos**: paste a YouTube link, fetch the title automatically, add duration / views / date, then reorder or delete.
- **Announcement bar**: optional text under the header. Leave it empty to hide it.
- **Publish**: commits `content.json` to GitHub. GitHub Pages rebuilds in about a minute.

## One-time setup

### 1. GitHub token for the admin page

1. Open <https://github.com/settings/personal-access-tokens/new>.
2. Token name: `Amma site admin`. Expiration: 90 days.
3. Repository access: **Only select repositories** → `ammamediachannel-`.
4. Permissions:
   - **Contents: Read and write** (required to publish)
   - **Actions: Read and write** (optional, enables **Sync now**)
   - **Metadata: Read** (always included)
5. Generate the token, open the admin page, paste it, and click **Connect**.

The token is kept in the browser tab only (`sessionStorage`). It is never written to the site or the repository. If it leaks, revoke it on GitHub.

### 2. YouTube API key for automatic subscriber counts

1. Open <https://console.cloud.google.com/apis/library/youtube.googleapis.com> and enable **YouTube Data API v3**.
2. Go to **APIs & Services → Credentials → Create credentials → API key**.
3. Restrict the key to **YouTube Data API v3**.
4. Open <https://github.com/Reethan-art/ammamediachannel-/settings/secrets/actions>.
5. Add a repository secret named `YT_API_KEY` with the API key as its value.
6. Open the **Actions** tab → **Update YouTube stats** → **Run workflow** once.

The workflow runs every 6 hours, reads the live subscriber and video counts, updates `content.json`, and commits the change. The API key stays in repository secrets and is never sent to the browser.

Without the secret, the workflow skips quietly. You can still edit the numbers by hand in the admin page.

GitHub pauses scheduled workflows after 60 days without repository activity. Publishing from the admin page counts as activity; if the schedule ever stops, open the Actions tab and enable it again.

## Daily use

1. Open the admin page.
2. Change numbers or add videos.
3. Click **Publish to GitHub**.
4. Wait about a minute, then hard-refresh the live site (`Ctrl + F5`).

## Files

- `content.json` — the data the site reads.
- `admin.html` — the editor (token required).
- `scripts/update-stats.mjs` — reads counts from the YouTube Data API.
- `.github/workflows/update-stats.yml` — runs the script every 6 hours.

## Troubleshooting

- **"Publish failed: 409"** — `content.json` changed on GitHub since the page loaded. Click **Reload from GitHub**, then re-apply the edit.
- **"Publish failed: 403"** — the token is read-only or cannot write to this repository. Edit the token: **Repository access → Only select repositories → `ammamediachannel-`**, then **Permissions → Contents: Read and write**. A token limited to "Public repositories (read-only)" can open the admin page but cannot publish. Reconnect after saving the token.
- **"Publish failed: 401"** — the token expired or was revoked. Create a new token and reconnect.
- **"Publish failed: 404"** — the token cannot see the repository. Check that it has access to `ammamediachannel-` and try again.
- **"Sync now" says the token needs Actions permission** — add **Actions: Read and write** to the token, or run the workflow from the Actions tab.
- **Counts did not change after a sync** — open the Actions tab and check the latest **Update YouTube stats** run. The usual cause is a missing or restricted `YT_API_KEY`.
- **The site still shows old data** — wait for the Pages build to finish, then hard-refresh (`Ctrl + F5`). GitHub Pages can cache for a few minutes.
