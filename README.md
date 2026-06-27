# Zenith Desktop & Mobile Packaging, Release, and Update Blueprint (Tauri v2)

Welcome to the comprehensive deployment, compilation, and auto-updater integration blueprint for **Zenith**. This document details the exact process for compiling production-ready installers and implementing a robust automatic update mechanism across **Windows, macOS, Linux, and Android** using Tauri v2.

---

## 🛠️ Environment Setup & Platform Prerequisites

Each target platform has a unique set of toolchain requirements. Follow the setup below to prepare your environment.

| Target Platform | Required Toolchain & Compilers | Installation Command / Action |
| :--- | :--- | :--- |
| **Windows** | Visual Studio Build Tools (MSVC), Windows SDK, Rust | Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (select C++ build tools and Windows 10/11 SDK). |
| **macOS** | Xcode Command Line Tools, Xcode (for iOS/macOS App Store), Rust | `xcode-select --install` |
| **Linux** | `webkit2gtk`, `libsoup`, `build-essential`, Rust | **Debian/Ubuntu:** `sudo apt install libsoup-3.0-dev webkit2gtk-4.1-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev` |
| **Android** | JDK 17+, Android Studio, Android SDK & NDK, Rust Android Targets | Install [Android Studio](https://developer.android.com/studio). Through SDK Manager, install the NDK (Side-by-side) and Android SDK Command-line Tools. |

### 🚀 Rust Android Target Toolchain Registration
To compile Rust libraries for mobile architectures, you must register the specific target triples:
```bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

Set the environment variables in your terminal config (`.bashrc`, `.zshrc`, or Windows Environment Variables):
```bash
# Unix-based systems
export ANDROID_HOME=$HOME/Library/Android/sdk
export NDK_HOME=$ANDROID_HOME/ndk/$(ls -1 $ANDROID_HOME/ndk | sort -V | tail -1)
```

---

## 📦 Version Management & Release Bumping

Tauri v2 reads app versioning from two specific locations. Before making a new release, bump the version dynamically:

1. **Frontend & NPM Versioning (`package.json`):**
   ```json
   {
     "version": "0.2.0"
   }
   ```
2. **Native Tauri Manifest (`src-tauri/tauri.conf.json`):**
   ```json
   {
     "version": "0.2.0"
   }
   ```

---

## 🏗️ Compilation & Production Packaging

Zenith utilizes Vite for the frontend and Rust for the native wrapper. To build for production, run the respective commands.

### 🪟 Windows (`.msi` and `.exe`)
```bash
# Generates MSI and NSIS installers in src-tauri/target/release/bundle/
npm run tauri build
```

### 🍏 macOS (`.dmg` and `.app`)
```bash
# Generates DMG and APP bundles in src-tauri/target/release/bundle/
npm run tauri build
```
> [!NOTE]
> To distribute outside the Mac App Store, you must sign and notarize your macOS build. Set your Apple developer environment variables:
> `export APPLE_SIGNING_IDENTITY="Developer ID Application: Your Name (Team ID)"`
> `export APPLE_API_KEY_PATH="/path/to/AuthKey.p8"`
> `export APPLE_API_KEY_ISSUER="Your-Issuer-UUID"`

### 🐧 Linux (`.deb` and `.AppImage`)
```bash
# Generates Debian package and standalone AppImage in src-tauri/target/release/bundle/
npm run tauri build
```

### 🤖 Android (`.apk` and `.aab`)
First, initialize the Android wrapper if you are doing it for the first time:
```bash
npx tauri android init
```
This generates the native Android code inside `src-tauri/gen/android`.

To build the release APK or AAB:
```bash
# Builds a production APK and an Android App Bundle (.aab) for the Google Play Store
npx tauri android build
```
> [!IMPORTANT]
> For release, you must configure a Keystore to sign the APK.
> Set up `/src-tauri/gen/android/local.properties` or set environment variables:
> `export TAURI_ANDROID_KEYSTORE_PATH="/path/to/my-release-key.keystore"`
> `export TAURI_ANDROID_KEYSTORE_PASSWORD="keystore-password"`
> `export TAURI_ANDROID_KEY_ALIAS="key-alias"`
> `export TAURI_ANDROID_KEY_PASSWORD="key-password"`

---

## 🔄 Automatic Updater Integration (Tauri v2)

Tauri v2 includes a built-in cryptographic auto-updater that checks a remote manifest file and pulls signed packages seamlessly.

### 1. Install Dependencies

Add the updater plugin to `src-tauri/Cargo.toml`:
```toml
[dependencies]
tauri-plugin-updater = "2"
```

Install the guest bindings in the frontend project:
```bash
npm install @tauri-apps/plugin-updater
```

### 2. Register the Rust Plugin
Register the plugin in `src-tauri/src/lib.rs` (or `main.rs` if your template uses it):

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build()) // Register the updater
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### 3. Generate the Signing Keys
Tauri uses public-key cryptography to sign the updates. Generate your private/public keypair:
```bash
npx tauri signer generate
```
Save the output securely!
- **Private Key:** Keep this as a secure secret/environment variable (e.g., `TAURI_SIGNING_PRIVATE_KEY` on your CI). Do not commit this.
- **Public Key:** Add this directly to your `tauri.conf.json` config.

### 4. Configure `tauri.conf.json`
Configure the updater endpoint, public key, and enable updater packaging:

```json
{
  "bundle": {
    "active": true,
    "targets": "all",
    "createUpdaterArtifacts": true
  },
  "plugins": {
    "updater": {
      "endpoints": [
        "https://raw.githubusercontent.com/your-username/zenith-releases/main/updater.json"
      ],
      "pubkey": "dW51c2VkX3B1YmxpY19rZXlfZ2VuZXJhdGVkX2J5X3RhdXJpX3NpZ25lcg=="
    }
  }
}
```

### 5. Add Frontend Capability Permissions
Open or create your capability file (e.g., `src-tauri/capabilities/default.json`) and include the `updater:default` permission:

```json
{
  "identifier": "default",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "updater:default"
  ]
}
```

### 6. Implement the Update Check in JS
Add a non-blocking check in your application's bootstrap logic (`src/store.js` or `src/index.js`):

```javascript
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

async function checkForUpdates() {
  try {
    const update = await check();
    if (update) {
      console.log(`New version found: ${update.version}`);
      
      // Notify user, then download and install the update
      await update.downloadAndInstall();
      
      // Restart application to apply the update
      await relaunch();
    } else {
      console.log('App is up to date.');
    }
  } catch (error) {
    console.error('Failed to check for updates:', error);
  }
}

// Invoke on application initialization
checkForUpdates();
```

### 7. Formulate the `updater.json` Manifest
The remote endpoint must serve a `latest.json` or `updater.json` file. Create it with this exact format:

```json
{
  "version": "0.2.0",
  "notes": "Feature release including a new Eisenhower matrix visualization and updated productivity dashboards.",
  "pub_date": "2026-05-21T12:00:00Z",
  "platforms": {
    "windows-x86_64": {
      "signature": "dW51c2VkX3NpZ25hdHVyZV9nZW5lcmF0ZWRfYnlfdGF1cmlfc2lnbmVyX2hlcmU=",
      "url": "https://github.com/your-username/zenith-releases/releases/download/v0.2.0/Zenith_0.2.0_x64-setup.nsis.zip"
    },
    "darwin-x86_64": {
      "signature": "dW51c2VkX3NpZ25hdHVyZV9nZW5lcmF0ZWRfYnlfdGF1cmlfc2lnbmVyX2hlcmU=",
      "url": "https://github.com/your-username/zenith-releases/releases/download/v0.2.0/Zenith.app.tar.gz"
    },
    "darwin-aarch64": {
      "signature": "dW51c2VkX3NpZ25hdHVyZV9nZW5lcmF0ZWRfYnlfdGF1cmlfc2lnbmVyX2hlcmU=",
      "url": "https://github.com/your-username/zenith-releases/releases/download/v0.2.0/Zenith_aarch64.app.tar.gz"
    },
    "linux-x86_64": {
      "signature": "dW51c2VkX3NpZ25hdHVyZV9nZW5lcmF0ZWRfYnlfdGF1cmlfc2lnbmVyX2hlcmU=",
      "url": "https://github.com/your-username/zenith-releases/releases/download/v0.2.0/zenith_0.2.0_amd64.AppImage.tar.gz"
    }
  }
}
```

---

## 🤖 Android OTA Updates (Google Play Console)

Android does not use the Tauri Auto-Updater plugin. Android handles updates natively via the **Google Play Store**:

1. **Internal Testing / Production Release:** Upload the generated `.aab` file from `src-tauri/gen/android/app/build/outputs/bundle/release/` to the Google Play Console.
2. **Version Codes:** Bump the `versionCode` in your Gradle config for every build, so the OS recognizes it as an update.
3. **Over-The-Air (OTA) Updates:** Google Play automatically handles checks, downloads, delta-patching, and installation for the user based on background services.

---

## ⛓️ CI/CD Automation Workflow (GitHub Actions)

Automate the multi-platform compilation, code signing, and release uploading using GitHub Actions. Create `.github/workflows/release.yml` with the following configuration:

```yaml
name: "Publish Zenith Cross-Platform Release"

on:
  push:
    tags:
      - 'v*'

jobs:
  publish-tauri:
    permissions:
      contents: write
    strategy:
      fail-fast: false
      matrix:
        include:
          - platform: "macos-latest"
            args: "--target universal-apple-darwin"
          - platform: "ubuntu-latest"
            args: ""
          - platform: "windows-latest"
            args: ""

    runs-on: ${{ matrix.platform }}
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Install Rust
        uses: dtolnay/rust-toolchain@stable
        with:
          targets: ${{ matrix.platform == 'macos-latest' && 'aarch64-apple-darwin,x86_64-apple-darwin' || '' }}

      - name: Install Linux System Dependencies
        if: matrix.platform == 'ubuntu-latest'
        run: |
          sudo apt-get update
          sudo apt-get install -y libsoup-3.0-dev webkit2gtk-4.1-dev build-essential curl wget libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev

      - name: Install Frontend Dependencies
        run: npm ci

      - name: Build Zenith App Bundle
        uses: tauri-apps/tauri-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}
        with:
          tagName: v__VERSION__
          releaseName: "Zenith v__VERSION__"
          releaseBody: "Automated release of Zenith v__VERSION__."
          releaseDraft: true
          prerelease: false
          args: ${{ matrix.args }}
```

---

## 📝 Troubleshooting & FAQs

### Q: Why is my Linux AppImage failing to compile?
**A:** Ensure all package dependencies are met, specifically `libsoup-3.0-dev` and `webkit2gtk-4.1-dev`. Tauri v2 requires the modern GTK4/WebKit 4.1 packages.

### Q: Does Android support direct APK updates?
**A:** Yes. If not distributing via Google Play, you can compile the `.apk` using `npx tauri android build`, upload it to a server, and have your app fetch and prompt the user to sideload/install it. However, Play Store distribution is highly recommended for security and ease-of-use.

### Q: What happens if an update is unsigned?
**A:** Tauri's native desktop updater **will reject** any update that does not possess a valid Ed25519 signature verified by the public key embedded in your app's `tauri.conf.json`. This protects users from man-in-the-middle exploits and corrupted binaries.
