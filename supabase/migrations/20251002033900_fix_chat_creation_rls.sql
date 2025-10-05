-- Fix chat_members RLS policy to allow chat creation
-- The previous policy created a chicken-and-egg problem where users couldn't add themselves as the first member

-- Drop the old problematic INSERT policy
DROP POLICY IF EXISTS "Users can add members to chats they're in" ON public.chat_members;

-- Create new policy that allows:
-- 1. Users to add themselves to any chat (for initial member)
-- 2. Existing members to add other users (for subsequent members)
CREATE POLICY "Users can add themselves or members can add others" 
ON public.chat_members 
FOR INSERT 
WITH CHECK (
  -- Allow users to add themselves to any chat
  auth.uid() = user_id
  OR
  -- OR allow existing members to add others
  EXISTS (
    SELECT 1 FROM public.chat_members 
    WHERE chat_id = chat_members.chat_id 
    AND user_id = auth.uid()
  )
);
