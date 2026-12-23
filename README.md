# shotbyshammas

Portfolio for Shammas: video edits and photography. Plain HTML, CSS and JavaScript, no build step.

## Run it
```
npx serve .        # or: python3 -m http.server
```
Opening index.html straight from disk will not work, because the page loads `content.json` and JS modules.

## Automatic new reels (optional)
Needs an Instagram **professional** (Business or Creator) account and hosting on Vercel.
1. Create an app at developers.facebook.com, add Instagram (API with Instagram Login), generate a long-lived token.
2. In Vercel, set the environment variable `IG_TOKEN` and redeploy.

Long-lived tokens expire after 60 days, so renew it and update the variable. Without a token the site uses `content.json`.

## Files
`index.html` the site · `admin.html` + `admin.js` editor · `content.json` reels, photos, Instagram handle · `api/reels.js` Instagram feed

## Admin
Open `/admin.html`, sign in with a fine-grained GitHub token (this repository only, Contents: Read and write), edit, then Publish. Images are saved in `media/`.
