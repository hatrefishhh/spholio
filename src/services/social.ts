import { decode } from 'base64-arraybuffer';
import { supabase } from '../../lib/supabase';
export const getAvatarUrl=(path?: string|null) => {
  if(!path) return null;
  const { data }=supabase.storage
    .from("avatars")
    .getPublicUrl(path);
  return data.publicUrl;
};

export const signUp=(cleanEmail: string, password: string, cleanUsername: string) => supabase.auth.signUp({
  email: cleanEmail,
  password,
  options: {
    data: {
      username: cleanUsername,
    },
  },
});

export const signIn=(cleanEmail: string, password: string) => supabase.auth.signInWithPassword({
  email: cleanEmail,
  password,
});

export const fetchProfile=(userId: string) => supabase
  .from("profiles")
  .select("username")
  .eq("id", userId)
  .single();

export const fetchAvatarPaths=() => supabase
  .from("profiles")
  .select("id, avatar_path");

export const fetchPosts=() => supabase
  .from("notes")
  .select(
    "id, name, text, created_at, likes, user_id"
  )
  .order("created_at", {
    ascending: false,
  });

export const fetchLikes=(userId: string) => supabase
  .from("note_likes")
  .select("note_id")
  .eq("user_id", userId);

export const publishPost=(username: string, input: string, userId: string) => supabase
  .from("notes")
  .insert({
    name: username,
    text: input.trim(),
    user_id: userId,
  });

export const deletePost=(id: string, userId: string) => supabase
  .from("notes")
  .delete()
  .eq("id", id)
  .eq("user_id", userId);

export const togglePostLike=(id: string) => supabase.rpc(
  "toggle_like",
  {
    p_note_id: id,
  }
);

export const uploadAvatar=(filePath: string, base64: string, contentType: string) => supabase.storage
  .from("avatars")
  .upload(filePath, decode(base64), {
    contentType,
    upsert: false,
    cacheControl: "3600",
  });

export const updateAvatar=(filePath: string, userId: string) => supabase
  .from("profiles")
  .update({ avatar_path: filePath })
  .eq("id", userId);

export const removeUploadedAvatar=(filePath: string) => supabase.storage
  .from("avatars")
  .remove([filePath]);

export const removeOldAvatar=(oldPath: string) => supabase.storage
  .from("avatars")
  .remove([oldPath]);

export const signOut=() => supabase.auth.signOut();

