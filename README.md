# Talking Through app

An installable web app that lists every full episode. Tapping one opens it on YouTube.
It checks the channel for new episodes every 6 hours.

## Put it online (about 10 minutes, free)

1. Create a free account at github.com, then create a new **public** repository named `talking-through`.
2. On the new repository's page, choose **uploading an existing file**. Drag in everything from inside this folder, including the `.github` folder, and press **Commit changes**.
3. Go to **Settings > Pages** and set **Source** to **GitHub Actions**.
4. Go to **Actions > Update and publish app > Run workflow**. (The first automatic run may show as failed because step 3 wasn't done yet. That's fine.)
5. After a minute or two the app is live at `https://YOUR-USERNAME.github.io/talking-through/`.

If Actions shows no workflow, the `.github` folder was not uploaded. Upload it again.

## Install it on a phone

- **Android (Chrome):** open the link and tap **Install app**.
- **iPhone (Safari):** open the link, tap **Share**, then **Add to Home Screen**.

## If new episodes stop appearing

Open **Actions** and look at the latest run. If it warns "Episode list not updated" every time, YouTube is refusing
the free feed. Create a free YouTube Data API key in Google Cloud Console and save it under
**Settings > Secrets and variables > Actions** as `YT_API_KEY`. The updater then uses the official API.
