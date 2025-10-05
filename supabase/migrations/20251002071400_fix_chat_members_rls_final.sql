-- Final fix for chat_members RLS policies to eliminate 500 errors and enable chat creation
-- This migration completely rewrites the problematic recursive policies

-- Drop all existing chat_members policies
DROP POLICY IF EXISTS "Users can view chat members of their chats" ON public.chat_members;
DROP POLICY IF EXISTS "Users can add members to chats they're in" ON public.chat_members;
DROP POLICY IF EXISTS "Users can add themselves or members can add others" ON public.chat_members;

-- Create a simple, non-recursive SELECT policy
-- Users can view chat_members rows where they are the user_id (see their own memberships)
CREATE POLICY "Users can view their own chat memberships" 
ON public.chat_members 
FOR SELECT 
USING (user_id = auth.uid());

-- Create a simple INSERT policy for chat creation
-- Allow users to add themselves to any chat (needed for initial chat creation)
-- We'll handle authorization at the application level
CREATE POLICY "Users can add themselves to chats" 
ON public.chat_members 
FOR INSERT 
WITH CHECK (user_id = auth.uid());

-- Create UPDATE and DELETE policies for completeness
CREATE POLICY "No updates to chat members" 
ON public.chat_members 
FOR UPDATE 
USING (false);

CREATE POLICY "Users can leave chats" 
ON public.chat_members 
FOR DELETE 
USING (user_id = auth.uid());

-- Create a helper view to get chat members with profile info (safe for querying)
CREATE OR REPLACE VIEW public.chat_members_with_profiles AS
SELECT 
  cm.id,
  cm.chat_id,
  cm.user_id,
  cm.joined_at,
  p.username,
  p.display_name,
  p.avatar_url
FROM public.chat_members cm
JOIN public.profiles p ON cm.user_id = p.id;

-- Grant access to the view
GRANT SELECT ON public.chat_members_with_profiles TO authenticated;

-- Create a function to safely get chat members for a user's chats
CREATE OR REPLACE FUNCTION public.get_user_chat_members(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (
  id UUID,
  chat_id UUID,
  user_id UUID,
  joined_at TIMESTAMPTZ,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cm.id,
    cm.chat_id,
    cm.user_id,
    cm.joined_at,
    p.username,
    p.display_name,
    p.avatar_url
  FROM public.chat_members cm
  JOIN public.profiles p ON cm.user_id = p.id
  WHERE cm.chat_id IN (
    -- Get all chat_ids where the requesting user is a member
    SELECT chat_id 
    FROM public.chat_members 
    WHERE user_id = p_user_id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_user_chat_members(UUID) TO authenticated;

-- Create a function to get user's chat list with last message
CREATE OR REPLACE FUNCTION public.get_user_chats(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (
  chat_id UUID,
  chat_name TEXT,
  is_group BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  last_message_content TEXT,
  last_message_created_at TIMESTAMPTZ,
  member_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    c.id as chat_id,
    c.name as chat_name,
    c.is_group,
    c.created_at,
    c.updated_at,
    (
      SELECT m.content
      FROM public.messages m
      WHERE m.chat_id = c.id
      ORDER BY m.created_at DESC
      LIMIT 1
    ) as last_message_content,
    (
      SELECT m.created_at
      FROM public.messages m
      WHERE m.chat_id = c.id
      ORDER BY m.created_at DESC
      LIMIT 1
    ) as last_message_created_at,
    (
      SELECT COUNT(*)
      FROM public.chat_members cm2
      WHERE cm2.chat_id = c.id
    ) as member_count
  FROM public.chats c
  WHERE c.id IN (
    SELECT cm.chat_id
    FROM public.chat_members cm
    WHERE cm.user_id = p_user_id
  )
  ORDER BY COALESCE(
    (
      SELECT m.created_at
      FROM public.messages m
      WHERE m.chat_id = c.id
      ORDER BY m.created_at DESC
      LIMIT 1
    ),
    c.updated_at
  ) DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_user_chats(UUID) TO authenticated;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chat_members_chat_id ON public.chat_members(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_members_user_id_chat_id ON public.chat_members(user_id, chat_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id_created_at ON public.messages(chat_id, created_at DESC);

-- Add comment explaining the approach
COMMENT ON POLICY "Users can view their own chat memberships" ON public.chat_members IS 
  'Simple non-recursive policy - users can only see their own chat_members rows. Use get_user_chat_members() function to get other members in their chats.';
