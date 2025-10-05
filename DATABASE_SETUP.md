# Chatter Pro Database Setup Guide

## Overview
This document explains the database structure, authentication flow, and setup instructions for Chatter Pro.

## Database Schema

### Core Tables

1. **profiles** - User profiles
   - `id` (UUID, primary key) - References auth.users
   - `username` (TEXT, unique) - User's unique username
   - `display_name` (TEXT) - User's display name
   - `bio` (TEXT) - User biography
   - `avatar_url` (TEXT) - Profile picture URL
   - `created_at`, `updated_at` (TIMESTAMP)

2. **posts** - User posts/feed items
   - `id` (UUID, primary key)
   - `user_id` (UUID) - References profiles
   - `content` (TEXT)
   - `media_url` (TEXT)
   - `media_type` (TEXT)
   - `created_at` (TIMESTAMP)

3. **videos** - Video uploads (YouTube-style)
   - `id` (UUID, primary key)
   - `user_id` (UUID) - References profiles
   - `title` (TEXT)
   - `description` (TEXT)
   - `video_url` (TEXT)
   - `thumbnail_url` (TEXT)
   - `duration` (INTEGER)
   - `views` (INTEGER)
   - `created_at` (TIMESTAMP)

4. **chats** - Chat conversations
   - `id` (UUID, primary key)
   - `name` (TEXT) - Group chat name (optional)
   - `is_group` (BOOLEAN)
   - `created_at`, `updated_at` (TIMESTAMP)

5. **chat_members** - Chat participants
   - `id` (UUID, primary key)
   - `chat_id` (UUID) - References chats
   - `user_id` (UUID) - References profiles
   - `joined_at` (TIMESTAMP)

6. **messages** - Chat messages
   - `id` (UUID, primary key)
   - `chat_id` (UUID) - References chats
   - `user_id` (UUID) - References profiles
   - `content` (TEXT)
   - `media_url` (TEXT)
   - `media_type` (TEXT)
   - `created_at` (TIMESTAMP)

7. **followers** - Follow relationships
   - `id` (UUID, primary key)
   - `follower_id` (UUID) - User who follows
   - `following_id` (UUID) - User being followed
   - `created_at` (TIMESTAMP)

8. **likes** - Likes on posts/videos
   - `id` (UUID, primary key)
   - `user_id` (UUID) - References profiles
   - `post_id` (UUID) - References posts (optional)
   - `video_id` (UUID) - References videos (optional)
   - `created_at` (TIMESTAMP)

9. **comments** - Comments on posts/videos
   - `id` (UUID, primary key)
   - `user_id` (UUID) - References profiles
   - `post_id` (UUID) - References posts (optional)
   - `video_id` (UUID) - References videos (optional)
   - `content` (TEXT)
   - `created_at` (TIMESTAMP)

10. **notifications** - User notifications
    - `id` (UUID, primary key)
    - `user_id` (UUID) - References profiles
    - `type` (TEXT)
    - `content` (TEXT)
    - `reference_id` (UUID)
    - `is_read` (BOOLEAN)
    - `created_at` (TIMESTAMP)

11. **statuses** - Temporary stories (24h)
    - `id` (UUID, primary key)
    - `user_id` (UUID) - References profiles
    - `media_url` (TEXT)
    - `media_type` (TEXT)
    - `created_at` (TIMESTAMP)

### Storage Buckets

1. **avatars** - Profile pictures
2. **videos** - Video uploads (500MB limit)
3. **thumbnails** - Video thumbnails (5MB limit)

## Authentication Flow

### Sign Up Process
1. User fills out sign-up form with:
   - Username (unique, lowercase)
   - Display Name
   - Email
   - Password (min 6 characters)

2. Client-side validation:
   - Username availability check
   - Required field validation
   - Password length validation

3. Server-side actions:
   - Create auth.users record
   - Trigger automatically creates profile via `handle_new_user()` function
   - Profile created with metadata from sign-up

4. User is notified of success and can sign in

### Sign In Process
1. User provides email and password
2. Authentication verified via Supabase
3. Check if profile exists (create if missing)
4. Redirect to feed upon success

### Profile Creation
Profiles are automatically created via database trigger when a new user signs up. The `handle_new_user()` function:
- Extracts username and display_name from user metadata
- Creates profile with lowercase username
- Handles errors gracefully without failing auth

## Row Level Security (RLS)

All tables have RLS enabled with the following policies:

### Public Access
- **profiles**: Everyone can view
- **posts**: Everyone can view
- **videos**: Everyone can view
- **followers**: Everyone can view
- **likes**: Everyone can view
- **comments**: Everyone can view

### Authenticated Access
- Users can create/update/delete their own content
- Users can only view chats they're members of
- Users can only view their own notifications
- Users can only view their own blocks

### Protected Operations
- Profile creation: Only for own user ID
- Message sending: Only in chats where user is a member
- Follow/unfollow: Only as the follower
- Content deletion: Only own content

## Database Functions

### `handle_new_user()`
Automatically creates a profile when a new user signs up via auth.users trigger.

### `is_username_available(check_username TEXT)`
Returns boolean indicating if a username is available for registration.

### `update_updated_at_column()`
Automatically updates the `updated_at` timestamp on profile and chat updates.

## Setup Instructions

### Initial Setup
1. All migrations are in `supabase/migrations/`
2. Migrations are automatically applied when Supabase is connected
3. Run `supabase db push` to apply any pending migrations

### Verify Setup
```sql
-- Check if all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Verify trigger exists
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_schema = 'public';
```

## Authentication Configuration

Current Supabase Auth settings:
- Email authentication: **Enabled**
- Auto-confirm emails: **Enabled** (for easier development)
- Signup: **Enabled**
- Password minimum length: **6 characters**
- Site URL: `https://chatter-pro-free-connect-9iztsnxn.sites.blink.new`

## Realtime Features

Realtime subscriptions are enabled for:
- **messages** - Live chat updates
- **notifications** - Real-time notification delivery
- **statuses** - Live story updates

## Troubleshooting

### Profile not created after signup
- Check if trigger `on_auth_user_created` exists
- Verify trigger function `handle_new_user()` is present
- Check auth.users metadata for username and display_name

### Username conflicts
- All usernames are stored in lowercase
- Use `is_username_available()` function before signup
- Unique constraint on profiles.username prevents duplicates

### RLS policy errors
- Verify user is authenticated with valid JWT
- Check policy conditions match user's auth.uid()
- Ensure all referenced tables have proper foreign keys

### Missing profile for existing user
Run this to create profiles for users without them:
```sql
DO $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN 
    SELECT id, raw_user_meta_data 
    FROM auth.users 
    WHERE id NOT IN (SELECT id FROM public.profiles)
  LOOP
    INSERT INTO public.profiles (id, username, display_name)
    VALUES (
      user_record.id,
      lower(COALESCE(
        user_record.raw_user_meta_data->>'username',
        'user_' || substr(user_record.id::text, 1, 8)
      )),
      COALESCE(user_record.raw_user_meta_data->>'display_name', 'User')
    );
  END LOOP;
END $$;
```

## Security Best Practices

1. **Never expose service_role key** in client code
2. **Always use RLS policies** for data access control
3. **Validate user input** on both client and server
4. **Use prepared statements** to prevent SQL injection
5. **Regular backups** via Supabase dashboard
6. **Monitor auth logs** for suspicious activity

## Performance Optimization

Indexes are created on:
- `profiles.username` - Fast username lookups
- `posts.user_id` - Fast user post queries
- `videos.user_id` - Fast user video queries
- `messages.chat_id` - Fast message retrieval
- `chat_members.user_id` - Fast user chat lookup
- `followers.follower_id` and `followers.following_id` - Fast follow queries
- `notifications.user_id` - Fast notification queries

## Support

For issues with database setup:
1. Check Supabase logs in dashboard
2. Verify all migrations ran successfully
3. Review RLS policies for access issues
4. Check auth configuration settings
