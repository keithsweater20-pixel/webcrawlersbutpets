# SpideyPet v3

A Windows desktop spider companion with a browser extension that lets the spiders crawl across a web page and highlight selected text.

## Download and run (Windows)

1. Download `SpideyPet-v3-release.zip` from the project's GitHub **Releases** page.
2. Extract the whole ZIP into one folder. Keep `SpideyPet.exe`, `Preferences.exe`, and the `extension` folder together.
3. Run `SpideyPet.exe`. To change names, colors, size, or speed, run `Preferences.exe` and save your settings.
4. To use browser crawling, load the `extension` folder as an unpacked extension (steps below).

Quit any older SpideyPet instance before starting another. Settings are saved in `spidey-settings.json` beside the app.

## Mouse controls

- Double-click a spider to pet it.
- Hold and drag to move it.
- Right-click for options, including Quit.

## Install the browser extension

For Chrome, Edge, or Brave:

1. Start SpideyPet.
2. Open the browser's extensions page (`chrome://extensions` or `edge://extensions`). Brave users can open `brave://extensions`.
3. Turn on **Developer mode**, choose **Load unpacked**, and select the `extension` folder from the extracted download.
4. Open a web page and click the extension button, or use **Alt+Shift+S** to start or stop crawling. The browser context menu also has a read option.

The extension needs SpideyPet running to show its spiders on the page. Use **Stop reading** or press Escape to stop. Some browser settings pages and protected pages cannot be read. The reader follows a site's `robots.txt` rules. Its summary is formed from sentences on the page; it is not AI-generated.

## What's in this repository

- `extension/` — browser extension source files.
- `SpideyPet-v3-release.zip` — distribute this ZIP as a GitHub Release asset, not as a repository file. It contains the Windows executables and the complete runnable package.

The desktop executables are distributed as a release download; their source code is not included in this repository.

## Publishing on GitHub

1. Create a new repository named `SpideyPet` (or another name you like).
2. Choose **Public** only if you want anyone to see and download the project. GitHub repositories are public unless you choose **Private**. A private repository is limited to people you invite.
3. Upload the files and folders in this repository folder, then commit them.
4. Open **Releases** → **Draft a new release**, choose a tag such as `v3`, and attach `SpideyPet-v3-release.zip` from the separate outputs folder. Add a short note that it is the Windows download, then publish the release.

Before publishing, review the files and release ZIP one last time to ensure they contain no private information. Do not add passwords, API keys, personal documents, or your local settings file.

