# Coin Manager

A static coin and coin-set tracker built with React, TypeScript, and Vite. It is designed for GitHub Pages: the catalog is a JSON file in the repository, and found counts are saved in the current browser.

## Run locally

```sh
npm install
npm run dev
```

Run `npm run lint` and `npm run build` to check the project and create the production site in `dist/`.

Prettier is configured as the workspace formatter and runs on save when the recommended VS Code extension is installed. Run `npm run format` to format supported files or `npm run format:check` to check formatting without changing files.

## Edit the catalog

Edit `public/coin-catalog.json`. Each collection has an `id`, `title`, optional `description`, and `items` array. Every item needs a unique, stable `id`, `date`, `style`, `mintMark` (`P`, `D`, `S`, or `N/A`), `needed` count, and starting `found` count. Set `style` to an empty string when there is no style to display.

```json
{
  "sets": [
    {
      "id": "wheat-pennies",
      "title": "Wheat Pennies",
      "items": [
        { "id": "wheat-1909-p", "date": "1909", "style": "", "mintMark": "P", "needed": 1, "found": 0 }
      ]
    }
  ]
}
```

Keep item IDs unchanged when editing dates or counts so saved browser progress remains associated with the same coins. The sample catalog is a starting point, not a complete checklist.

## Progress and privacy

The site saves found counts in local storage in the current browser. They do not sync to another browser or device. The catalog's `found` values are initial values; interactive updates are stored separately and take precedence in that browser.

Use **Download catalog** to download `coin-catalog.json` with found counts subtracted from needed counts. Completed entries are omitted, and the remaining entries have their `found` counts reset to zero. This uses all entries regardless of the selected filter and does not change the current catalog or saved progress. Replace `public/coin-catalog.json` with the downloaded file to publish it.

Before using the replacement catalog, record any additional progress you want to keep and clear this site's saved browser data in each browser that has tracked progress. Otherwise, saved found counts still take precedence and will be counted again against the reduced needed counts. Clearing site data removes all locally saved progress, including changes made since the catalog was downloaded.

GitHub Pages is static hosting and cannot write changes back to the repository. The catalog and built site are public, so do not put private collection information in this repository. A private, shared, or cross-device collection would need a backend or a private app rather than GitHub Pages alone.

## Publish with GitHub Pages

1. In the repository, open **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**. This one-time setup is required because the deployment workflow cannot enable Pages through its Actions token.
3. Push a commit to `main` to deploy automatically, or run **Deploy to GitHub Pages** from the **Actions** tab using **Run workflow**.
4. After the deployment succeeds, open `https://bsteinbock.github.io/CoinMgr/`.

The workflow in `.github/workflows/deploy.yml` builds and publishes the site. The Vite configuration reads the repository name from GitHub Actions so project-site assets work under the repository path. Change the workflow branch if your default branch is not `main`.

## Icons

The browser favicon is `public/favicon.ico`, replacing the previous `public/favicon.svg`. The iPhone Home Screen icon uses `public/apple-touch-icon.png`. Additional PNG icon assets are `public/icon-192.png`, `public/icon-512.png`, and the 1024-pixel source image `public/coinmgr-icon-master-1024.png`.

## Add to your iPhone Home Screen

After the site has been published:

1. On your iPhone, open **Safari** and go to `https://bsteinbock.github.io/CoinMgr/`.
2. Tap the **Share** button (the square with an upward arrow).
3. Scroll the share sheet and tap **Add to Home Screen**. If you do not see it, scroll to the bottom and check **Edit Actions**.
4. Keep or edit the name, such as **Coin Mgr**, then tap **Add**.
5. Tap the new icon on your Home Screen to open the site. The icon comes from `public/apple-touch-icon.png`.

Depending on your iOS version, the Add to Home Screen screen may offer an **Open as Web App** option. Enable it if you want the site to open in its own app-style window. This creates a Home Screen shortcut to the website, not an App Store or native iPhone app. The site needs an internet connection, and collection progress is stored locally rather than synced across devices.
