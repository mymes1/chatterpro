-- Secure RPC to send a message with membership validation
CREATE OR REPLACE FUNCTION public.send_message(
  p_chat_id UUID,
  p_content TEXT,
  p_media_url TEXT DEFAULT NULL,
  p_media_type TEXT DEFAULT NULL,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS TABLE (
  id UUID,
  chat_id UUID,
  user_id UUID,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_chat_id UUID;
  v_user_id UUID;
  v_content TEXT;
  v_media_url TEXT;
  v_media_type TEXT;
  v_created_at TIMESTAMPTZ;
BEGIN
  -- Ensure caller is a member of the chat
  IF NOT EXISTS (
    SELECT 1 FROM public.chat_members
    WHERE chat_id = p_chat_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Not a member of this chat';
  END IF;

  -- Insert the message
  INSERT INTO public.messages (chat_id, user_id, content, media_url, media_type)
  VALUES (p_chat_id, p_user_id, NULLIF(p_content, ''), p_media_url, p_media_type)
  RETURNING id, chat_id, user_id, content, media_url, media_type, created_at
  INTO v_id, v_chat_id, v_user_id, v_content, v_media_url, v_media_type, v_created_at;

  -- Return the inserted row
  RETURN QUERY SELECT v_id, v_chat_id, v_user_id, v_content, v_media_url, v_media_type, v_created_at;
END;
$$;

GRANT EXECUTE ON FUNCTION public.send_message(UUID, TEXT, TEXT, TEXT, UUID) TO authenticated;
COMMENT ON FUNCTION public.send_message IS 'Insert a message into a chat after validating membership (SECURITY DEFINER).';
