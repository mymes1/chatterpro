-- Fix the get_user_chats function to resolve ORDER BY with SELECT DISTINCT issue
-- The problem: ORDER BY expressions must appear in the SELECT DISTINCT list

DROP FUNCTION IF EXISTS public.get_user_chats(UUID);

CREATE OR REPLACE FUNCTION public.get_user_chats(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (
  chat_id UUID,
  chat_name TEXT,
  is_group BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  last_message_content TEXT,
  last_message_created_at TIMESTAMPTZ,
  member_count BIGINT,
  sort_time TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT ON (c.id)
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
    ) as member_count,
    COALESCE(
      (
        SELECT m.created_at
        FROM public.messages m
        WHERE m.chat_id = c.id
        ORDER BY m.created_at DESC
        LIMIT 1
      ),
      c.updated_at
    ) as sort_time
  FROM public.chats c
  WHERE c.id IN (
    SELECT cm.chat_id
    FROM public.chat_members cm
    WHERE cm.user_id = p_user_id
  )
  ORDER BY c.id, sort_time DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_user_chats(UUID) TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.get_user_chats(UUID) IS 
  'Returns all chats for a user with last message info, sorted by most recent activity. Uses DISTINCT ON to avoid ORDER BY issues.';
