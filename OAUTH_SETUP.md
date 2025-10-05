# OAuth Provider Setup Guide

This guide will help you configure Google, Microsoft (Azure), and GitHub OAuth providers for Chatter Pro.

## Prerequisites

Your Supabase project is already configured to enable these providers. You now need to obtain the OAuth credentials from each provider and update your Supabase authentication settings.

## Redirect URLs

All providers need to know where to redirect users after authentication. Use this URL:

```
https://nwjytyuappvkyjlisjls.supabase.co/auth/v1/callback
```

## 1. Google OAuth Setup

### Step 1: Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google+ API

### Step 2: Configure OAuth Consent Screen
1. Navigate to **APIs & Services** → **OAuth consent screen**
2. Choose **External** user type
3. Fill in:
   - App name: **Chatter Pro**
   - User support email: Your email
   - Developer contact: Your email
4. Add scopes: `email`, `profile`, `openid`
5. Save and continue

### Step 3: Create OAuth Credentials
1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **Web application**
4. Name: **Chatter Pro Web**
5. Add Authorized redirect URI:
   ```
   https://nwjytyuappvkyjlisjls.supabase.co/auth/v1/callback
   ```
6. Click **Create**
7. Copy the **Client ID** and **Client Secret**

### Step 4: Update Supabase
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/nwjytyuappvkyjlisjls/auth/providers)
2. Find **Google** provider
3. Enable it and paste:
   - Client ID (from Google)
   - Client Secret (from Google)
4. Save

---

## 2. GitHub OAuth Setup

### Step 1: Create GitHub OAuth App
1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill in:
   - Application name: **Chatter Pro**
   - Homepage URL: `https://chatter-pro-free-connect-9iztsnxn.sites.blink.new`
   - Authorization callback URL:
     ```
     https://nwjytyuappvkyjlisjls.supabase.co/auth/v1/callback
     ```
4. Click **Register application**

### Step 2: Generate Client Secret
1. On the app page, click **Generate a new client secret**
2. Copy the **Client ID** and **Client Secret** immediately (secret won't be shown again)

### Step 3: Update Supabase
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/nwjytyuappvkyjlisjls/auth/providers)
2. Find **GitHub** provider
3. Enable it and paste:
   - Client ID (from GitHub)
   - Client Secret (from GitHub)
4. Save

---

## 3. Microsoft (Azure AD) OAuth Setup

### Step 1: Register Azure AD App
1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to **Azure Active Directory** → **App registrations**
3. Click **New registration**
4. Fill in:
   - Name: **Chatter Pro**
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**
   - Redirect URI: **Web**
     ```
     https://nwjytyuappvkyjlisjls.supabase.co/auth/v1/callback
     ```
5. Click **Register**

### Step 2: Create Client Secret
1. In your app, go to **Certificates & secrets**
2. Click **New client secret**
3. Description: **Chatter Pro Secret**
4. Expiry: Choose duration (recommended: 24 months)
5. Click **Add**
6. **Copy the secret value immediately** (won't be shown again)

### Step 3: Get Application ID
1. Go to **Overview** tab
2. Copy the **Application (client) ID**

### Step 4: Configure API Permissions
1. Go to **API permissions**
2. Click **Add a permission** → **Microsoft Graph** → **Delegated permissions**
3. Add:
   - `User.Read`
   - `email`
   - `openid`
   - `profile`
4. Click **Add permissions**

### Step 5: Update Supabase
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/nwjytyuappvkyjlisjls/auth/providers)
2. Find **Azure (Microsoft)** provider
3. Enable it and paste:
   - Application (client) ID → **Azure Client ID**
   - Client Secret (from step 2)
   - Azure AD URL: `https://login.microsoftonline.com/common`
4. Save

---

## Testing OAuth Providers

After configuring all providers:

1. Go to your app: https://chatter-pro-free-connect-9iztsnxn.sites.blink.new/auth
2. You'll see three OAuth buttons (Google, GitHub, Microsoft) on both Sign In and Sign Up tabs
3. Click any button to test authentication
4. After successful auth, you'll be redirected back to the app

## Profile Creation for OAuth Users

When users sign in with OAuth for the first time:
- A profile is automatically created
- Username is generated from their OAuth email or ID
- Display name is taken from their OAuth profile
- Avatar URL is imported from their OAuth provider (if available)

## Troubleshooting

### "Invalid redirect URI" error
- Double-check that you used the exact callback URL: `https://nwjytyuappvkyjlisjls.supabase.co/auth/v1/callback`
- Ensure no trailing slashes or extra characters

### "Unauthorized client" error
- Verify Client ID and Client Secret are correctly entered in Supabase
- Check that the OAuth app is not restricted to certain domains

### Profile not created
- Check Supabase logs in Dashboard → Logs
- Ensure the database trigger `handle_new_user()` is active
- Manually check the `auth.users` and `public.profiles` tables

## Security Notes

1. **Never commit OAuth secrets** to version control
2. **Rotate secrets regularly** (every 6-12 months)
3. **Monitor OAuth usage** in provider dashboards
4. **Restrict OAuth scopes** to minimum required (email, profile)
5. **Use environment-specific credentials** for dev/staging/production

## Need Help?

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [GitHub OAuth Documentation](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [Microsoft Identity Platform Documentation](https://docs.microsoft.com/en-us/azure/active-directory/develop/)
