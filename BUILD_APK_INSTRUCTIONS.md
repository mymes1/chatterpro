# Building Android APK for Chatter Pro

This document explains how to build an Android APK for your Chatter Pro application.

## Prerequisites

- **Java Development Kit (JDK) 17** or higher
- **Android SDK** (via Android Studio or command-line tools)
- **Node.js** and **npm** installed
- **Git** (for CI/CD workflow)

---

## Method 1: GitHub Actions (Recommended for CI/CD)

We provide two automated workflows:

### Debug APK (For Testing)

1. **Push your code to GitHub**
2. Go to **Actions** → **"Build Android APK"**
3. Click **"Run workflow"**
4. Download the `chatter-pro-debug` artifact

### Signed Release APK (For Production/Play Store)

**First-time setup:**

1. **Generate keystore locally** (see [Keystore Generation](#keystore-generation))
2. **Add GitHub Secrets** (see [GitHub Secrets Setup](#github-secrets-setup))

**Build releases:**

1. Go to **Actions** → **"Build Signed Android APK"**
2. Click **"Run workflow"**
3. Enter version name (e.g., `1.0.0`) and version code (e.g., `1`)
4. Click **"Run workflow"**
5. Download from:
   - **Artifacts** section (immediate), or
   - **Releases** page (automatic GitHub Release created)

---

## Method 2: Local Build

### Prerequisites Setup:

1. **Install Java 17**:
   ```bash
   # macOS (using Homebrew)
   brew install openjdk@17
   
   # Ubuntu/Debian
   sudo apt-get install openjdk-17-jdk
   
   # Windows: Download from https://adoptium.net/
   ```

2. **Set JAVA_HOME**:
   ```bash
   # macOS/Linux (add to ~/.bashrc or ~/.zshrc)
   export JAVA_HOME=$(/usr/libexec/java_home -v 17)  # macOS
   export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64  # Linux
   
   # Windows (System Environment Variables)
   JAVA_HOME=C:\Program Files\Java\jdk-17
   ```

3. **Install Android SDK**:
   - Download Android Studio from https://developer.android.com/studio
   - Install Android SDK through Android Studio
   - Set `ANDROID_HOME` environment variable:
     ```bash
     # macOS/Linux
     export ANDROID_HOME=$HOME/Library/Android/sdk  # macOS
     export ANDROID_HOME=$HOME/Android/Sdk  # Linux
     
     # Windows
     ANDROID_HOME=C:\Users\YourUsername\AppData\Local\Android\Sdk
     ```

### Debug Build (Local):

1. **Build web assets**:
   ```bash
   npm install
   npm run build
   ```

2. **Sync Capacitor**:
   ```bash
   npx cap sync android
   ```

3. **Build the APK**:
   ```bash
   cd android
   ./gradlew assembleDebug
   # On Windows: gradlew.bat assembleDebug
   ```

4. **Find your APK**:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

### Release Build (Local):

See [Building Release APK Locally](#building-release-apk-locally) section below.

---

## Keystore Generation

A keystore is required to sign release APKs for Google Play Store.

### Using the Helper Script (Recommended):

```bash
chmod +x scripts/generate-keystore.sh
./scripts/generate-keystore.sh
```

The script will:
- Guide you through keystore creation
- Generate `chatter-pro.keystore` (or your custom name)
- Show you the details to save securely
- Provide commands for CI/CD setup

### Manual Generation:

```bash
keytool -genkeypair -v \
  -keystore chatter-pro.keystore \
  -alias chatter-pro-key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

You'll be prompted for:
- **Keystore password** (minimum 6 characters)
- **Key password** (can be same as keystore password)
- **Your name**
- **Organization** (optional)
- **City, State, Country**

### ⚠️ CRITICAL: Keystore Security

**DO NOT LOSE YOUR KEYSTORE!**
- If you lose your keystore or passwords, you **cannot update** your app on Google Play Store
- You'll need to publish as a completely new app with a new package name
- All existing users will need to uninstall and reinstall

**Secure Storage:**
- ✅ Password manager (1Password, LastPass, Bitwarden)
- ✅ Encrypted cloud storage (Google Drive with encryption, Dropbox with encryption)
- ✅ Physical secure location (safe, safety deposit box)
- ❌ Never commit to Git
- ❌ Never share publicly

---

## GitHub Secrets Setup

For automated signed builds via GitHub Actions:

1. **Go to your GitHub repository**
2. **Navigate to Settings → Secrets and variables → Actions**
3. **Click "New repository secret"**
4. **Add these secrets:**

   | Secret Name | Value | How to Get |
   |------------|-------|------------|
   | `KEYSTORE_BASE64` | Base64-encoded keystore file | `base64 -i chatter-pro.keystore \| tr -d '\n'` |
   | `KEYSTORE_PASSWORD` | Your keystore password | From keystore generation |
   | `KEY_ALIAS` | Key alias (e.g., `chatter-pro-key`) | From keystore generation |
   | `KEY_PASSWORD` | Your key password | From keystore generation |

**Converting keystore to Base64:**

```bash
# macOS/Linux
base64 -i chatter-pro.keystore | tr -d '\n'

# Windows (PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("chatter-pro.keystore"))
```

Copy the output and paste as `KEYSTORE_BASE64` secret value.

---

## Building Release APK Locally

### 1. Move Keystore to Project

```bash
mv chatter-pro.keystore android/app/
```

### 2. Set Environment Variables

```bash
# macOS/Linux (add to ~/.bashrc or ~/.zshrc for persistence)
export KEYSTORE_PASSWORD=your_keystore_password
export KEY_ALIAS=chatter-pro-key
export KEY_PASSWORD=your_key_password

# Windows (Command Prompt)
set KEYSTORE_PASSWORD=your_keystore_password
set KEY_ALIAS=chatter-pro-key
set KEY_PASSWORD=your_key_password

# Windows (PowerShell)
$env:KEYSTORE_PASSWORD="your_keystore_password"
$env:KEY_ALIAS="chatter-pro-key"
$env:KEY_PASSWORD="your_key_password"
```

**Alternative: gradle.properties (Local only)**

Create `android/gradle.properties` (copy from `gradle.properties.example`):
```properties
KEYSTORE_PASSWORD=your_keystore_password
KEY_ALIAS=chatter-pro-key
KEY_PASSWORD=your_key_password
```

⚠️ **Never commit this file to Git!** Add to `.gitignore`.

### 3. Update Gradle Configuration

Edit `android/app/build.gradle` and uncomment the release signing config:

```gradle
signingConfigs {
    release {
        storeFile file('chatter-pro.keystore')
        storePassword System.getenv("KEYSTORE_PASSWORD") ?: project.findProperty("KEYSTORE_PASSWORD")
        keyAlias System.getenv("KEY_ALIAS") ?: project.findProperty("KEY_ALIAS")
        keyPassword System.getenv("KEY_PASSWORD") ?: project.findProperty("KEY_PASSWORD")
    }
}
```

### 4. Build Release APK

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleRelease
```

### 5. Find Signed APK

```
android/app/build/outputs/apk/release/app-release.apk
```

### 6. Verify Signing

```bash
# Check signature
jarsigner -verify -verbose -certs android/app/build/outputs/apk/release/app-release.apk

# View certificate details
keytool -printcert -jarfile android/app/build/outputs/apk/release/app-release.apk
```

---

## Version Management

### Update Version Number

Edit `android/app/build.gradle`:

```gradle
defaultConfig {
    ...
    versionCode 2          // Increment for each release (integer)
    versionName "1.0.1"    // User-visible version (string)
}
```

**Version Code Rules:**
- Must be an integer
- Must increase with each release
- Google Play uses this to determine which version is newer
- Start at 1, increment: 1, 2, 3, 4, ...

**Version Name Guidelines:**
- Semantic versioning: `MAJOR.MINOR.PATCH` (e.g., `1.0.0`, `1.1.0`, `2.0.0`)
- User-visible in Play Store

---

## Troubleshooting

### Java Not Found
```
ERROR: JAVA_HOME is not set
```
**Solution:** Install Java 17 and set `JAVA_HOME` environment variable.

### Android SDK Not Found
```
ERROR: ANDROID_HOME is not set
```
**Solution:** Install Android Studio and set `ANDROID_HOME`.

### Gradle Build Fails
```
Could not determine java version from '11.0.x'
```
**Solution:** Ensure Java 17:
```bash
java -version  # Should show 17.x.x
```

### Keystore Not Found
```
Keystore file '/path/to/keystore' not found
```
**Solution:** 
- Verify keystore path in `build.gradle`
- Ensure keystore is in `android/app/` directory
- Check filename matches exactly

### Invalid Keystore Credentials
```
Failed to read key from keystore
```
**Solution:**
- Verify `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` are correct
- Passwords are case-sensitive

### GitHub Actions: Keystore Decode Failed
```
base64: invalid input
```
**Solution:**
- Regenerate base64: `base64 -i keystore.jks | tr -d '\n'`
- Ensure no line breaks in secret value
- Copy entire base64 string

---

## Next Steps After Building

### Install on Device

```bash
# USB debugging enabled on device
adb install android/app/build/outputs/apk/release/app-release.apk
```

### Test Release Build

1. Install on physical device
2. Test all features thoroughly
3. Check app signing: Settings → Apps → Chatter Pro → Advanced
4. Verify no debug features are present

### Upload to Google Play Store

1. **Create Play Console account**: https://play.google.com/console
2. **Create new app**
3. **Upload APK** (or AAB - see [App Bundle](#building-app-bundle) below)
4. **Complete store listing**:
   - App name, description, screenshots
   - Content rating questionnaire
   - Privacy policy URL
5. **Set pricing** (Free)
6. **Submit for review**

---

## Building App Bundle (AAB) for Play Store

Google Play prefers Android App Bundles (AAB) over APK for better optimization.

### Build AAB:

```bash
cd android
./gradlew bundleRelease
```

### Find AAB:

```
android/app/build/outputs/bundle/release/app-release.aab
```

### Upload to Play Store:

AAB files can **only** be installed via Google Play Store, not directly on devices.

---

## Additional Resources

- [Capacitor Android Documentation](https://capacitorjs.com/docs/android)
- [Android App Signing](https://developer.android.com/studio/publish/app-signing)
- [Google Play Console Guide](https://support.google.com/googleplay/android-developer)
- [Android App Bundle](https://developer.android.com/guide/app-bundle)

---

## Support

If you encounter issues:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review Gradle logs: `android/app/build/outputs/logs/`
3. Verify all prerequisites are installed
4. Check environment variables are set correctly
5. Ensure keystore credentials are correct
