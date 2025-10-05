# GitHub Push Guide for Chatter Pro

## Current GitHub Repository Status

Your project is connected to GitHub:
- **Repository**: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn
- **Organization**: blink-new
- **Branch**: main (will be created on first push)
- **Current local branch**: master

## Quick Push Commands

Run these commands in your terminal to push all changes to GitHub:

```bash
# Step 1: Stage all files for commit
git add .

# Step 2: Create your first commit
git commit -m "Initial commit: Chatter Pro with OAuth, PWA, and Android APK support"

# Step 3: Rename branch to match GitHub default (main)
git branch -M main

# Step 4: Push to GitHub
git push -u origin main
```

## What Will Be Pushed

All project files including:
- ✅ Source code (src/, components, pages)
- ✅ Supabase configuration and migrations
- ✅ Android build files and APK configuration
- ✅ OAuth setup documentation
- ✅ Database setup guides
- ✅ GitHub Actions workflows for APK builds
- ✅ PWA configuration (manifest, service worker)
- ✅ Build scripts and configuration

## Important Notes

### Files Excluded (via .gitignore)
- ❌ node_modules/ (dependencies - will be installed via package.json)
- ❌ .env.local (environment variables - keep secret)
- ❌ dist/ (build output - regenerated on build)
- ❌ android/app/build/ (Android build artifacts)

### GitHub Actions Workflows
After pushing, GitHub Actions will be available:
1. **Build Android APK** (.github/workflows/android-apk-build.yml)
2. **Build Signed Android APK** (.github/workflows/android-release-build.yml)

### Setting Up GitHub Secrets (Required for Signed Builds)

To enable signed APK builds via GitHub Actions, add these secrets in your repository:

1. Go to: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn/settings/secrets/actions
2. Click "New repository secret" for each:
   - **KEYSTORE_BASE64**: Base64-encoded keystore file (no line breaks)
   - **KEYSTORE_PASSWORD**: Your keystore password
   - **KEY_ALIAS**: Your key alias
   - **KEY_PASSWORD**: Your key password

### Creating Base64 Keystore

After generating your keystore (see BUILD_APK_INSTRUCTIONS.md), convert it to base64:

```bash
# On Linux/Mac:
base64 -w 0 android/app/your-keystore.jks > keystore-base64.txt

# On Windows (PowerShell):
[Convert]::ToBase64String([IO.File]::ReadAllBytes("android/app/your-keystore.jks")) > keystore-base64.txt
```

Copy the entire content of keystore-base64.txt into the KEYSTORE_BASE64 secret.

## Verifying the Push

After pushing, verify at:
- **Repository**: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn
- **Actions**: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn/actions

## Authentication Setup (REQUIRED)

**⚠️ CRITICAL: GitHub no longer accepts passwords for Git operations (since August 2021).**

You MUST use one of these methods:

### Option 1: Personal Access Token (Recommended)

1. **Create a Personal Access Token:**
   - Go to: https://github.com/settings/tokens
   - Click "Generate new token" → "Generate new token (classic)"
   - Give it a name (e.g., "Chatter Pro Development")
   - Set expiration (recommend 90 days or No expiration for personal projects)
   - Select scopes:
     - ✅ **repo** (Full control of private repositories)
     - ✅ **workflow** (Update GitHub Action workflows)
   - Click "Generate token"
   - **COPY THE TOKEN IMMEDIATELY** (you won't see it again!)

2. **Use the token as your password:**
   ```bash
   # When Git asks for credentials:
   Username: ShadowWalker2014
   Password: ghp_xxxxxxxxxxxxxxxxxxxx  # ← Your PAT, NOT your GitHub password
   ```

3. **Store credentials (optional but recommended):**
   ```bash
   # Store credentials permanently (secure)
   git config --global credential.helper store
   
   # Then push - you'll enter PAT once, and it will be remembered
   git push -u origin main
   ```

### Option 2: SSH Keys (Advanced)

1. **Generate SSH key:**
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   ```

2. **Add SSH key to GitHub:**
   - Copy public key: `cat ~/.ssh/id_ed25519.pub`
   - Go to: https://github.com/settings/keys
   - Click "New SSH key" and paste

3. **Update remote URL to use SSH:**
   ```bash
   git remote set-url origin git@github.com:blink-new/chatter-pro-free-connect-9iztsnxn.git
   git push -u origin main
   ```

## Quick Push Commands (Updated)

```bash
# Step 1: Stage all files
git add .

# Step 2: Create your first commit
git commit -m "Initial commit: Chatter Pro with OAuth, PWA, and Android APK support"

# Step 3: Rename branch to main
git branch -M main

# Step 4: Push to GitHub (you'll be prompted for credentials)
git push -u origin main

# When prompted:
# Username: ShadowWalker2014
# Password: ghp_xxxxxxxxxxxxxxxxxxxx  ← Use your PAT here, NOT "sOsopopo8"
```

## Troubleshooting

### Authentication Issues
**Error: "Support for password authentication was removed"**
- ❌ Don't use your GitHub password (`sOsopopo8` won't work)
- ✅ Create a Personal Access Token (see above)
- ✅ Use the PAT as your password when pushing

**Error: "Authentication failed"**
- Verify your PAT has the correct scopes (repo, workflow)
- Check if your PAT has expired
- Regenerate a new PAT if needed

### Large File Warnings
If Git warns about large files, they may be in android/app/build/. These are already in .gitignore and won't be pushed.

### Merge Conflicts
If the remote has commits you don't have locally:
```bash
git pull origin main --rebase
git push -u origin main
```

## Next Steps After Push

1. ✅ View your code on GitHub
2. ✅ Set up GitHub Secrets for signed APK builds
3. ✅ Run GitHub Actions workflows to build APKs
4. ✅ Enable GitHub Pages (optional) for documentation
5. ✅ Add branch protection rules (optional)
6. ✅ Invite collaborators (optional)

## Need Help?

- GitHub repository: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn
- GitHub Actions: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn/actions
- Issues: https://github.com/blink-new/chatter-pro-free-connect-9iztsnxn/issues
