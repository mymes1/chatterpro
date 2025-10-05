# GitHub Actions CI/CD Setup

Complete guide for automated builds and deployments for Chatter Pro.

## Quick Links
- [Netlify Deployment Guide](./NETLIFY_SETUP.md) - Detailed Netlify setup
- [Android AAB Setup](#android-app-bundle-aab-setup) - Play Store releases

## Workflows Overview

### 1. CI (`ci.yml`)
Continuous integration for code quality.

**Triggers:** Push, PR to main
**Actions:** Lint, typecheck, build validation

### 2. Web Build (`web-build.yml`)
Builds web application with artifacts.

**Triggers:** Push to main, PR, manual
**Actions:** Build, upload artifacts, optional GitHub Pages deploy

### 3. Android Build (`android-build.yml`)
Builds Android APK or AAB for release.

**Triggers:** Push to main, tags (v*), PR, manual
**Actions:**
- Builds signed AAB (if keystore + tag)
- Builds signed APK (if keystore, no tag)
- Builds unsigned APK (no keystore)
- Creates GitHub release

### 4. Netlify Deploy (`netlify-deploy.yml`)
Deploys to Netlify with preview URLs.

**Triggers:** Push to main, PR, manual
**Actions:** Build, deploy production/preview, PR comments

## Required Secrets

Configure in **Repository Settings → Secrets → Actions**:

### Essential (Already Configured)
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anon key

### For Netlify
- `NETLIFY_AUTH_TOKEN` - Personal access token
- `NETLIFY_SITE_ID` - Site ID from dashboard
- See [NETLIFY_SETUP.md](./NETLIFY_SETUP.md)

### For Android AAB (Play Store)
- `ANDROID_KEYSTORE_BASE64` - Base64 keystore
- `KEYSTORE_PASSWORD` - Keystore password
- `KEY_PASSWORD` - Key password
- `KEY_ALIAS` - Key alias
- See [AAB Setup](#android-app-bundle-aab-setup)

## Android App Bundle (AAB) Setup

### Why AAB?

Google Play Store **requires** AAB for all new apps since August 2021.

**AAB Benefits:**
- 15-35% smaller downloads
- Optimized per device
- Required for Play Store

**When to use:**
- AAB (.aab) → Play Store submissions ✅
- APK (.apk) → Direct device install, testing

### Step 1: Generate Keystore

**Option A: Use script (recommended)**

```bash
chmod +x scripts/generate-keystore.sh
./scripts/generate-keystore.sh
```

**Option B: Manual**

```bash
keytool -genkey -v -keystore android/app/chatter-pro-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias chatter-pro-key
```

**⚠️ Critical:**
- Store keystore securely (need for ALL updates)
- Remember passwords (cannot be recovered)
- Never commit to git (in .gitignore)
- Backup in 3+ locations

### Step 2: Encode to Base64

```bash
# macOS/Linux
base64 -i android/app/chatter-pro-release.jks -o keystore.base64.txt

# Windows PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("android/app/chatter-pro-release.jks")) > keystore.base64.txt
```

### Step 3: Add GitHub Secrets

**Repository Settings → Secrets → Actions → New secret:**

| Secret Name | Value |
|------------|-------|
| `ANDROID_KEYSTORE_BASE64` | Contents of keystore.base64.txt |
| `KEYSTORE_PASSWORD` | Your keystore password |
| `KEY_PASSWORD` | Your key password |
| `KEY_ALIAS` | Key alias (e.g., chatter-pro-key) |

### Step 4: Build & Release

```bash
# Create version tag
git tag v1.0.0
git push origin v1.0.0
```

**This automatically:**
- Builds signed AAB
- Uploads to GitHub Releases
- Ready for Play Store!

### Step 5: Upload to Play Store

1. Go to [Google Play Console](https://play.google.com/console)
2. Select your app → Release → Production
3. Create new release
4. Upload `.aab` file from GitHub Releases
5. Fill release notes
6. Review and roll out

**First upload checklist:**
- ✅ App signing by Google Play enabled
- ✅ Content rating completed
- ✅ Privacy policy URL added
- ✅ Target audience set
- ✅ Store listing complete
- ✅ Pricing set

## Deployment Workflows

### Deploy to Netlify

**Automatic:**
- Push to main → Production
- Create PR → Preview URL
- Commit to PR → Update preview

**Manual:**
1. Actions tab → "Deploy to Netlify"
2. Run workflow → Select branch
3. Check deployment status

See [NETLIFY_SETUP.md](./NETLIFY_SETUP.md) for setup details.

### Android Releases

**Tagged release (AAB for Play Store):**
```bash
git tag v1.0.0
git push origin v1.0.0
```

**Regular push (signed APK):**
```bash
git push origin main
```

## Build Artifacts

### Web Builds
- **Production**: https://chatter-pro-free-connect-9iztsnxn.sites.blink.new
- **Netlify**: Your dashboard URL
- **Artifacts**: Actions → Workflow → Artifacts

### Android Builds
- **Releases**: Repository → Releases tab
- **Artifacts**: Actions → Android Build → Artifacts
- **AAB**: Tagged releases only (with keystore)
- **APK**: All builds

### Download Locations

1. **GitHub Releases** (tags only)
   - `https://github.com/your-username/your-repo/releases`
   
2. **Actions Artifacts**
   - Actions → Workflow run → Artifacts

3. **Netlify**
   - Dashboard → Your site → Deploys

## Troubleshooting

### Android Build Fails

**Common issues:**

| Error | Solution |
|-------|----------|
| "keystore password incorrect" | Check `KEYSTORE_PASSWORD` secret |
| "Keystore tampered" | Re-encode keystore, verify no corruption |
| "Cannot find alias" | Verify `KEY_ALIAS` matches keystore |
| "key password incorrect" | Check `KEY_PASSWORD` secret |
| Only APK created | Add keystore secrets for AAB |

**Debug locally:**
```bash
# Verify keystore
keytool -list -v -keystore android/app/chatter-pro-release.jks

# Test build
cd android
./gradlew bundleRelease  # AAB
./gradlew assembleRelease  # APK
```

### Netlify Fails

- Invalid auth token → Regenerate in Netlify
- Wrong site ID → Check site settings
- Build fails → Test `npm run build` locally
- Missing env vars → Verify secrets

See [NETLIFY_SETUP.md](./NETLIFY_SETUP.md) for detailed troubleshooting.

## Security Best Practices

### Secret Management
- Never commit secrets to repository
- Rotate every 90 days
- Use repository secrets (not environment)
- Limit workflow access
- Review secret usage in logs

### Keystore Security
**Backup keystore to:**
- Encrypted cloud storage
- Password manager
- Secure offline backup (encrypted USB)

**Never:**
- Commit keystore to git
- Share via email/Slack
- Store unencrypted
- Use across multiple apps

**If lost:**
- Cannot update app on Play Store
- Must publish as new app
- Users must reinstall
- Lose all data/reviews

### Additional Security
- Enable branch protection on main
- Require PR reviews
- Use signed commits (GPG)
- Enable 2FA on accounts

## Next Steps

1. **Test workflows:**
   ```bash
   git push origin main
   git tag v0.1.0-test
   git push origin v0.1.0-test
   ```

2. **Configure Play Store:**
   - Create app listing
   - Set up app signing
   - Configure release tracks
   - Add screenshots

3. **Set up monitoring:**
   - GitHub Actions notifications
   - Netlify deploy webhooks
   - Slack/Discord integration

4. **Optimize:**
   - Configure caching
   - Set up staging environments
   - Add automated testing

## Resources

### Documentation
- [GitHub Actions](https://docs.github.com/en/actions)
- [Netlify Docs](https://docs.netlify.com)
- [Android App Bundles](https://developer.android.com/guide/app-bundle)
- [Play Console Help](https://support.google.com/googleplay/android-developer)

### Local Guides
- [NETLIFY_SETUP.md](./NETLIFY_SETUP.md)
- [BUILD_APK_INSTRUCTIONS.md](./BUILD_APK_INSTRUCTIONS.md)
- [DATABASE_SETUP.md](./DATABASE_SETUP.md)

### External
- [Android App Signing](https://developer.android.com/studio/publish/app-signing)
- [Supabase CI/CD](https://supabase.com/docs/guides/cli/managing-environments)

## Support

**Issues:**
1. Check Troubleshooting above
2. Review workflow logs
3. Search GitHub Issues
4. Create issue with:
   - Workflow name and run ID
   - Error messages
   - Steps to reproduce

**Community:**
- GitHub Discussions
- Stack Overflow (tag: github-actions)
- Netlify Community
