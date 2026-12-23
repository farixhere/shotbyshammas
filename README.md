# shotbyshammas

Portfolio for Shammas: video edits and photography. Plain HTML, CSS and JavaScript, no build step.

## Run it
```
npx serve .        # or: python3 -m http.server
```
Opening index.html straight from disk will not work, because the page loads `content.json` and JS modules.

## Add reels, covers and photos
1. Open the site with `?studio` at the end of the address.
2. Paste a reel link, add a cover, add photos.
3. Press **Download content.json** and replace the file in this repo.

Studio changes only exist in your browser until you do step 3.

## Automatic new reels (optional)
Needs an Instagram **professional** (Business or Creator) account and hosting on Vercel.
1. Create an app at developers.facebook.com, add Instagram (API with Instagram Login), generate a long-lived token.
2. In Vercel, set the environment variable `IG_TOKEN` and redeploy.

Long-lived tokens expire after 60 days, so renew it and update the variable. Without a token the site uses `content.json`.

## Files
`index.html` layout · `styles.css` look · `app.js` timeline, light table, contact, studio · `camera.js` 3D camera · `api/reels.js` Instagram feed
