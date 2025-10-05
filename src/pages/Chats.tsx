import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, Plus, MessageCircle, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';

interface Chat {
  id: string;
  name: string | null;
  is_group: boolean;
  group_id?: string;
  updated_at: string;
  member_count?: number;
  last_message?: {
    content: string;
    created_at: string;
  };
  other_user?: {
    display_name: string;
    avatar_url: string | null;
  };
}

const Chats = () => {
  const navigate = useNavigate();
  const [chats, setChats] = useState<Chat[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    const loadChats = async () => {
      if (mounted) {
        await fetchChats();
      }
    };
    
    loadChats();

    // Set up realtime subscription for chat updates
    const channel = supabase
      .channel('chats_updates')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          if (mounted) {
            fetchChats();
          }
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'chats' },
        () => {
          if (mounted) {
            fetchChats();
          }
        }
      )
      .subscribe();
    
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchChats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // Use the new RPC function to get user's chats with all enriched data
      const { data: chatsData, error: chatsError } = await supabase
        .rpc('get_user_chats', { p_user_id: user.id });

      if (chatsError) {
        console.error('Error fetching chats:', chatsError);
        setLoading(false);
        return;
      }

      // Transform the data to match our Chat interface
      const enrichedChats: Chat[] = (chatsData || []).map((chat: any) => ({
        id: chat.chat_id,
        name: chat.chat_name,
        is_group: chat.is_group,
        updated_at: chat.sort_time || chat.updated_at, // Use sort_time for proper display
        member_count: chat.is_group ? Number(chat.member_count) : undefined,
        last_message: chat.last_message_content ? {
          content: chat.last_message_content,
          created_at: chat.last_message_created_at
        } : undefined
      }));

      // For 1-on-1 chats without names, fetch the other user's info using RPC
      const chatsNeedingUserInfo = enrichedChats.filter(chat => !chat.is_group && !chat.name);
      
      if (chatsNeedingUserInfo.length > 0) {
        // Use the RPC function to get all chat members for the user's chats
        const { data: allMembers } = await supabase.rpc('get_user_chat_members', { p_user_id: user.id });
        
        for (const chat of chatsNeedingUserInfo) {
          // Find the other user(s) in this chat
          const otherMember = (allMembers || []).find(
            (m: any) => m.chat_id === chat.id && m.user_id !== user.id
          );
          
          if (otherMember) {
            chat.name = otherMember.display_name || otherMember.username;
            chat.other_user = {
              display_name: otherMember.display_name || otherMember.username,
              avatar_url: otherMember.avatar_url
            };
          }
        }
      }

      setChats(enrichedChats);
      setLoading(false);
    } catch (error) {
      console.error('Error in fetchChats:', error);
      setLoading(false);
    }
  };

  const filteredChats = chats.filter(chat =>
    chat.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border bg-background sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Chats</h1>
          <div className="flex gap-2">
            <Button size="icon" variant="outline" onClick={() => navigate('/groups/new')}>
              <Users className="w-5 h-5" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => navigate('/chats/new')}>
              <Plus className="w-5 h-5" />
            </Button>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-muted-foreground">Loading chats...</p>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center px-4">
            <MessageCircle className="w-12 h-12 text-muted-foreground mb-2" />
            <p className="text-muted-foreground">No chats yet</p>
            <p className="text-sm text-muted-foreground">Start a conversation!</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredChats.map((chat) => (
              <button
                key={chat.id}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/chats/${chat.id}`);
                }}
                className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
              >
                <Avatar className="w-12 h-12">
                  <AvatarImage src={chat.other_user?.avatar_url || ''} />
                  <AvatarFallback>
                    {chat.is_group ? <Users className="w-6 h-6" /> : (chat.name?.[0]?.toUpperCase() || 'C')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{chat.name || 'Chat'}</h3>
                      {chat.is_group && chat.member_count && (
                        <span className="text-xs text-muted-foreground">({chat.member_count} members)</span>
                      )}
                    </div>
                    {chat.updated_at && (
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(chat.updated_at), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                  {chat.last_message && (
                    <p className="text-sm text-muted-foreground truncate">
                      {chat.last_message.content}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Chats;