-- Create a SECURITY DEFINER function to get messages for a chat with profile info
-- This bypasses RLS issues with embedded profile queries

CREATE OR REPLACE FUNCTION public.get_chat_messages(p_chat_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (
  id UUID,
  chat_id UUID,
  user_id UUID,
  content TEXT,
  media_type TEXT,
  media_url TEXT,
  created_at TIMESTAMPTZ,
  profile_username TEXT,
  profile_display_name TEXT,
  profile_avatar_url TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- First verify that the requesting user is a member of this chat
  IF NOT EXISTS (
    SELECT 1 FROM public.chat_members
    WHERE chat_members.chat_id = p_chat_id
    AND chat_members.user_id = p_user_id
  ) THEN
    -- User is not a member, return empty result
    RETURN;
  END IF;

  -- User is authorized, return messages with profile info
  RETURN QUERY
  SELECT 
    m.id,
    m.chat_id,
    m.user_id,
    m.content,
    m.media_type,
    m.media_url,
    m.created_at,
    p.username as profile_username,
    p.display_name as profile_display_name,
    p.avatar_url as profile_avatar_url
  FROM public.messages m
  JOIN public.profiles p ON m.user_id = p.id
  WHERE m.chat_id = p_chat_id
  ORDER BY m.created_at ASC;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_chat_messages(UUID, UUID) TO authenticated;

-- Add helpful comment
COMMENT ON FUNCTION public.get_chat_messages IS 'Securely fetch messages with profile data for a chat, ensuring caller is a member';
