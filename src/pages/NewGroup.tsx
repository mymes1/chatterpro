import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Search, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

const NewGroup = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");

  useEffect(() => {
    fetchProfiles();
  }, [searchQuery]);

  const fetchProfiles = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let query = supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .neq("id", user.id);

    if (searchQuery) {
      query = query.or(`username.ilike.%${searchQuery}%,display_name.ilike.%${searchQuery}%`);
    }

    const { data, error } = await query.limit(20);

    if (error) {
      console.error("Error fetching profiles:", error);
      return;
    }

    setProfiles(data || []);
  };

  const toggleMember = (userId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    if (selectedMembers.length === 0) {
      toast.error("Please select at least one member");
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in");
        return;
      }

      // Create group
      const { data: group, error: groupError } = await supabase
        .from("groups")
        .insert({
          name: groupName,
          description: groupDescription || null,
          created_by: user.id,
        })
        .select()
        .single();

      if (groupError) {
        console.error("Error creating group:", groupError);
        toast.error("Failed to create group");
        return;
      }

      // Create chat for the group
      const { data: chat, error: chatError } = await supabase
        .from("chats")
        .insert({
          is_group: true,
          group_id: group.id,
        })
        .select()
        .single();

      if (chatError) {
        console.error("Error creating group chat:", chatError);
        toast.error("Failed to create group chat");
        return;
      }

      // Add selected members to the group
      const memberInserts = selectedMembers.map((memberId) => ({
        group_id: group.id,
        user_id: memberId,
        role: "member",
      }));

      const { error: membersError } = await supabase
        .from("group_members")
        .insert(memberInserts);

      if (membersError) {
        console.error("Error adding members:", membersError);
        toast.error("Failed to add some members");
      }

      // Ensure group members are also chat members for the group chat
      const { error: chatMembersError } = await supabase
        .rpc('add_chat_members_to_chat', {
          p_chat_id: chat.id,
          p_user_ids: [user.id, ...selectedMembers]
        });

      if (chatMembersError) {
        console.error('Error adding chat members to chat:', chatMembersError);
        toast.error('Failed to add some members to chat');
      }

      toast.success("Group created successfully");
      navigate(`/chats/${chat.id}`);
    } catch (error) {
      console.error("Error creating group:", error);
      toast.error("Failed to create group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="flex items-center gap-4 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/chats")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">New Group</h1>
            <p className="text-sm text-muted-foreground">
              {selectedMembers.length} member{selectedMembers.length !== 1 ? "s" : ""} selected
            </p>
          </div>
          <Button
            onClick={handleCreateGroup}
            disabled={loading || !groupName.trim() || selectedMembers.length === 0}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create"
            )}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Group Details */}
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Group Name *
            </label>
            <Input
              placeholder="Enter group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={50}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Description (optional)
            </label>
            <Textarea
              placeholder="Enter group description"
              value={groupDescription}
              onChange={(e) => setGroupDescription(e.target.value)}
              maxLength={200}
              rows={3}
            />
          </div>
        </div>

        {/* Member Selection */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="space-y-2">
            {profiles.map((profile) => {
              const isSelected = selectedMembers.includes(profile.id);
              return (
                <div
                  key={profile.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => toggleMember(profile.id)}
                >
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleMember(profile.id)}
                  />
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={profile.avatar_url || undefined} />
                    <AvatarFallback>
                      {(profile.display_name || profile.username || "?")[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {profile.display_name || profile.username}
                    </p>
                    {profile.display_name && profile.username && (
                      <p className="text-sm text-muted-foreground truncate">
                        @{profile.username}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {profiles.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? "No users found" : "Search for users to add"}
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export default NewGroup;
