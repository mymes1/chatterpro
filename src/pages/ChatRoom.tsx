import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Send, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const ChatRoom = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string>();
  const [chatName, setChatName] = useState('Chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getCurrentUser();
    fetchMessages();
    fetchChatInfo();

    const channel = supabase
      .channel(`messages_${chatId}`)
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
        (payload) => {
          console.log('New message received via realtime:', payload);
          fetchMessages();
        }
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
        (payload) => {
          console.log('Message updated via realtime:', payload);
          fetchMessages();
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id);
  };

  const fetchChatInfo = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Use RPCs to avoid direct table SELECT on chats which can fail due to RLS or view issues
    const { data: chatList } = await supabase.rpc('get_user_chats', { p_user_id: user.id });
    const chatMeta = (chatList || []).find((c: any) => c.chat_id === chatId);

    if (!chatMeta) {
      setChatName('Chat');
      return;
    }

    if (chatMeta.is_group) {
      setChatName(chatMeta.chat_name || 'Group');
      return;
    }

    // For 1:1 chats, fetch the other member using SECURITY DEFINER RPC
    const { data: members } = await supabase.rpc('get_user_chat_members', { p_user_id: user.id });
    const others = (members || []).filter((m: any) => m.chat_id === chatId && m.user_id !== user.id);
    if (others.length > 0) {
      const other = others[0];
      setChatName(other.display_name || other.username || 'Chat');
    } else {
      setChatName('Chat');
    }
  };

  const fetchMessages = async () => {
    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;
    if (!user || !chatId) return;

    const { data, error } = await supabase.rpc('get_chat_messages', {
      p_chat_id: chatId,
      p_user_id: user.id,
    });

    if (error) {
      console.error('Failed to load messages:', error);
      return;
    }

    // Map RPC rows to the shape expected by UI (nest profile fields under profiles)
    const mapped = (data || []).map((row: any) => ({
      ...row,
      profiles: {
        display_name: row.profile_display_name,
        avatar_url: row.profile_avatar_url,
        username: row.profile_username,
      },
    }));

    setMessages(mapped);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault(); // Prevent form submission if triggered from form
    
    if (!newMessage.trim()) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !chatId) return;

    const messageToSend = newMessage;
    setNewMessage(''); // Clear input immediately for better UX

    const { data: sent, error } = await supabase.rpc('send_message', {
      p_chat_id: chatId,
      p_content: messageToSend,
    });

    if (error) {
      console.error('Failed to send message:', error);
      setNewMessage(messageToSend); // Restore message on error
      return;
    }

    // Refresh messages to reflect the newly sent message immediately
    await fetchMessages();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border bg-background flex items-center gap-3 sticky top-0 z-10">
        <Button variant="ghost" size="icon" onClick={() => navigate('/chats')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-bold">{chatName}</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No messages yet</p>
              <p className="text-sm text-muted-foreground">Send a message to start the conversation!</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => {
              const isOwn = message.user_id === currentUserId;
              return (
                <div
                  key={message.id}
                  className={`flex gap-3 ${isOwn ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={message.profiles?.avatar_url || ''} />
                    <AvatarFallback>
                      {message.profiles?.display_name?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`flex flex-col ${isOwn ? 'items-end' : ''}`}>
                    <div
                      className={`rounded-lg p-3 max-w-xs ${
                        isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                    </div>
                    <span className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="p-4 border-t border-border bg-background">
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            autoComplete="off"
          />
          <Button type="submit" disabled={!newMessage.trim()}>
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatRoom;
