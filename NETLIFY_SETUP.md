# Netlify Deployment Setup

This guide explains how to set up automated Netlify deployments for your Chatter Pro app.

## Prerequisites

1. A Netlify account (sign up at https://netlify.com)
2. GitHub repository with your Chatter Pro code
3. GitHub Actions enabled for your repository

## Setup Steps

### 1. Create a Netlify Site

1. Go to https://app.netlify.com
2. Click "Add new site" → "Import an existing project"
3. Connect to GitHub and select your repository
4. **Important**: Skip the build settings for now (we'll deploy via GitHub Actions)
5. Click "Deploy site"
6. Note your **Site ID** from the site settings (URL: `Site settings > General > Site details > Site ID`)

### 2. Get Your Netlify Auth Token

1. Go to https://app.netlify.com/user/applications
2. Click "New access token"
3. Name it "GitHub Actions" and create it
4. **Copy the token immediately** (you won't see it again)

### 3. Add GitHub Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions → New repository secret

Add these secrets:

| Secret Name | Description | Where to Find |
|------------|-------------|---------------|
| `NETLIFY_AUTH_TOKEN` | Your Netlify personal access token | From step 2 above |
| `NETLIFY_SITE_ID` | Your Netlify site ID | From step 1 above (Site settings) |
| `VITE_SUPABASE_URL` | Your Supabase project URL | Supabase Dashboard → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon key | Supabase Dashboard → Project Settings → API |

### 4. Trigger a Deployment

Once secrets are configured, deployments will happen automatically:

- **On push to main**: Deploys to production
- **On pull request**: Creates a preview deployment with a unique URL
- **Manual**: Go to Actions tab → "Deploy to Netlify" → Run workflow

## Features

### Automatic Deployments
- Every push to `main` branch deploys to production
- Pull requests get unique preview URLs for testing
- Manual deployments via GitHub Actions UI

### Preview Deployments
Pull requests automatically get:
- Unique preview URLs
- Comments on PR with deployment links
- Preview updates on every new commit

### Build Configuration
The workflow automatically:
- Installs dependencies
- Builds with proper environment variables
- Deploys to Netlify
- Reports deployment status

## Custom Domain (Optional)

To use a custom domain:

1. Go to Netlify → Site settings → Domain management
2. Click "Add custom domain"
3. Follow Netlify's DNS configuration instructions
4. Update your domain's DNS records as instructed

## Monitoring Deployments

### View Deployment Status
1. Go to GitHub Actions tab in your repository
2. Click on any "Deploy to Netlify" workflow run
3. See build logs and deployment status

### View on Netlify
1. Go to https://app.netlify.com
2. Select your site
3. View all deployments, logs, and analytics

## Troubleshooting

### Build Fails
- Check GitHub Actions logs for errors
- Verify all secrets are correctly set
- Ensure `npm run build` works locally

### Deployment Fails
- Verify `NETLIFY_AUTH_TOKEN` is valid
- Check `NETLIFY_SITE_ID` matches your site
- Ensure Netlify account has sufficient permissions

### Environment Variables Not Working
- Confirm secrets are named exactly as shown above
- Remember: `VITE_` prefix is required for frontend env vars
- Redeploy after adding/updating secrets

## Advanced Configuration

### Change Build Settings
Edit `.github/workflows/netlify-deploy.yml`:

```yaml
- name: Build
  run: npm run build
  env:
    VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
    VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
    # Add more env vars here
```

### Deploy Branch Configuration
To deploy branches other than `main`, edit the workflow:

```yaml
on:
  push:
    branches:
      - main
      - develop  # Add additional branches
```

### Custom Build Command
Change the build command in the workflow:

```yaml
- name: Build
  run: npm run build:production  # Custom build script
```

## Cost Considerations

### Free Tier Includes
- 300 build minutes/month
- 100 GB bandwidth/month
- Unlimited sites and team members

### Paid Plans
If you exceed free tier limits, consider:
- **Pro**: $19/month (more build minutes and bandwidth)
- **Business**: $99/month (advanced features)

## Security Best Practices

1. **Never commit secrets** to your repository
2. **Rotate tokens** regularly (every 90 days recommended)
3. **Use separate tokens** for different purposes
4. **Review deploy logs** for sensitive information
5. **Enable branch protections** on main branch

## Support

- **Netlify Docs**: https://docs.netlify.com
- **GitHub Actions Docs**: https://docs.github.com/actions
- **Netlify Support**: https://answers.netlify.com

## Next Steps

After successful setup:
1. Push code to main branch and watch it deploy
2. Create a pull request to test preview deployments
3. Configure custom domain (optional)
4. Set up Netlify Analytics (optional)
5. Configure build notifications (optional)
