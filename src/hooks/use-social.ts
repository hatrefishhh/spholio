import { fetchProfile, deletePost, fetchAvatarPaths, fetchLikes, fetchPosts, getAvatarUrl, publishPost, removeOldAvatar, removeUploadedAvatar, signOut, togglePostLike, updateAvatar, uploadAvatar } from '@/services/social';
import type { Note, Tab } from '@/types/social';
import type { Session } from "@supabase/supabase-js";
import * as ImagePicker from "expo-image-picker";
import {
  useCallback,
  useEffect,
  useState
} from "react";
import {
  Alert,
  Keyboard
} from "react-native";
import { supabase } from "../../lib/supabase";
export function useSocial(session: Session) {
  const [tab, setTab]=useState<Tab>("home");
  const [username, setUsername]=useState("");
  const [input, setInput]=useState("");
  const [notes, setNotes]=useState<Note[]>([]);
  const [avatarPaths, setAvatarPaths]=useState<
    Record<string, string|null>
  >({});
  const [uploadingAvatar, setUploadingAvatar]=
    useState(false);
  const [likedNotes, setLikedNotes]=
    useState<Set<string>>(new Set());
  const [sending, setSending]=useState(false);
  const [likingId, setLikingId]=
    useState<string|null>(null);
  const [refreshing, setRefreshing]=
    useState(false);
  const userId=session.user.id;
  const profileAvatarUrl=getAvatarUrl(avatarPaths[userId]);

  // ----------------------------------------
  // LOAD USER PROFILE

  // ----------------------------------------
  useEffect(() => {
    const loadProfile=async () => {
      const { data, error }=await fetchProfile(userId);
      if(error) {
        Alert.alert(
          "Profile unavailable",
          error.message
        );
        return;
      }
      setUsername(data.username);
    };
    void loadProfile();
  }, [userId]);

  // ----------------------------------------
  // LOAD POSTS AND LIKES

  // ----------------------------------------
  // Read everyone's current avatar. This is a top-level hook, not nested inside fetchNotes.
  const fetchAvatars=useCallback(async () => {
    const { data, error }=await fetchAvatarPaths();
    if(error) {
      console.error("Unable to load avatars:", error.message);
      return;
    }
    const paths: Record<string, string|null>={};
    for(const profile of data??[]) {
      paths[profile.id]=profile.avatar_path;
    }
    setAvatarPaths(paths);
  }, []);
  const fetchNotes=useCallback(async () => {
    const [notesResult, likesResult]=
      await Promise.all([
        fetchPosts(),
        fetchLikes(userId),
      ]);
    if(notesResult.error) {
      Alert.alert(
        "Unable to load posts",
        notesResult.error.message
      );
      return;
    }
    if(likesResult.error) {
      Alert.alert(
        "Unable to load likes",
        likesResult.error.message
      );
      return;
    }
    setNotes(notesResult.data??[]);
    setLikedNotes(
      new Set(
        (likesResult.data??[]).map(
          (item) => item.note_id
        )
      )
    );
  }, [userId]);

  // ----------------------------------------
  // PUBLISH POST

  // ----------------------------------------
  const addNote=async () => {
    if(!input.trim()) {
      Alert.alert(
        "Empty post",
        "Write something before publishing."
      );
      return;
    }
    if(!username) {
      Alert.alert(
        "Please wait",
        "Your profile is still loading."
      );
      return;
    }
    if(sending) return;
    setSending(true);
    try {
      const { error }=await publishPost(username, input, userId);
      if(error) {
        Alert.alert(
          "Unable to publish",
          error.message
        );
        return;
      }
      setInput("");
      Keyboard.dismiss();
      await fetchNotes();
    } catch {
      Alert.alert(
        "Connection error",
        "Please check your connection."
      );
    } finally {
      setSending(false);
    }
  };

  // ----------------------------------------
  // DELETE POST

  // ----------------------------------------
  const deleteNote=(id: string) => {
    Alert.alert(
      "Delete post",
      "Are you sure you want to delete this post?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const { error }=await deletePost(id, userId);
            if(error) {
              Alert.alert(
                "Unable to delete",
                error.message
              );
              return;
            }
            await fetchNotes();
          },
        },
      ]
    );
  };

  // ----------------------------------------
  // LIKE / UNLIKE

  // ----------------------------------------
  const toggleLike=async (id: string) => {
    if(likingId!==null) return;
    setLikingId(id);
    try {
      const { error }=await togglePostLike(id);
      if(error) {
        Alert.alert(
          "Unable to update like",
          error.message
        );
        return;
      }
      await fetchNotes();
    } catch {
      Alert.alert(
        "Connection error",
        "Please try again."
      );
    } finally {
      setLikingId(null);
    }
  };

  // ----------------------------------------
  // CHANGE AVATAR

  // ----------------------------------------
  const changeAvatar=async (source: "library"|"camera"="library") => {
    if(uploadingAvatar) return;
    setUploadingAvatar(true);
    try {
      // 1. 取得相簿或相機使用權限
      const useCamera=source==="camera";
      const permission=useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if(!permission.granted) {
        Alert.alert(
          "Permission required",
          useCamera
            ? "Please allow access to your camera."
            : "Please allow access to your photo library."
        );
        return;
      }
      // 2. 開啟相簿或相機
      const options: ImagePicker.ImagePickerOptions={
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      };
      const result=useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      // 使用者取消選擇
      if(result.canceled) return;
      const asset=result.assets[0];
      if(!asset?.base64) {
        throw new Error("Unable to read the selected image.");
      }
      // 3. 限制檔案大小
      const base64=asset.base64;
      const estimatedBytes=(base64.length*3)/4;
      if(estimatedBytes>5*1024*1024) {
        Alert.alert(
          "Image too large",
          "Please choose an image smaller than 5 MB."
        );
        return;
      }
      // 4. 辨識圖片格式
      const isPng=base64.startsWith("iVBOR");
      const isJpeg=base64.startsWith("/9j/");
      if(!isPng&&!isJpeg) {
        throw new Error(
          "Please choose a JPEG or PNG image."
        );
      }
      const extension=isPng? "png":"jpg";
      const contentType=isPng
        ? "image/png"
        :"image/jpeg";
      // 5. 建立獨立檔案名稱，避免快取舊頭像
      const filePath=
        `${userId}/${Date.now()}-`+
        `${Math.random().toString(36).slice(2)}.${extension}`;
      // 6. 上傳至 Supabase Storage
      const { error: uploadError }=await uploadAvatar(filePath, base64, contentType);
      if(uploadError) throw uploadError;
      // 7. 更新 profiles 中的頭像路徑
      const { error: updateError }=await updateAvatar(filePath, userId);
      if(updateError) {
        // 資料庫更新失敗就清掉剛上傳的檔案
        await removeUploadedAvatar(filePath);
        throw updateError;
      }
      // 8. 更新畫面
      const oldPath=avatarPaths[userId];
      setAvatarPaths((previous) => ({
        ...previous,
        [userId]: filePath,
      }));
      // 9. 刪除自己的舊頭像，避免佔用空間
      if(oldPath&&oldPath!==filePath) {
        const { error: deleteError }=
          await removeOldAvatar(oldPath);
        if(deleteError) {
          console.warn(
            "Old avatar cleanup failed:",
            deleteError.message
          );
        }
      }
    } catch(error) {
      Alert.alert(
        "Unable to change photo",
        error instanceof Error
          ? error.message
          :"Please try again."
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ----------------------------------------
  // SIGN OUT

  // ----------------------------------------
  const logout=async () => {
    const { error }=await signOut();
    if(error) {
      Alert.alert(
        "Unable to sign out",
        error.message
      );
    }
  };

  // ----------------------------------------
  // REALTIME

  // ----------------------------------------
  useEffect(() => {
    // Both loaders await database I/O before updating React state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchNotes();
    fetchAvatars();
    const channel=supabase
      .channel(`notes-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notes",
        },
        () => {
          // Both loaders await database I/O before updating React state.
     
    void fetchNotes();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
        },
        () => {
          fetchAvatars();
        }
      )
      .subscribe((status) => {
        if(status==="SUBSCRIBED") {
          // Both loaders await database I/O before updating React state.
     
    void fetchNotes();
          fetchAvatars();
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotes, fetchAvatars, userId]);

  // ----------------------------------------
  // PULL TO REFRESH
  // ----------------------------------------
  const refreshNotes=async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchNotes(), fetchAvatars()]);
    } finally {
      setRefreshing(false);
    }
  };

  // ----------------------------------------
  // FILTER POSTS

  // ----------------------------------------
  const visibleNotes=
    tab==="home"
      ? notes
      :notes.filter(
        (note) => note.user_id===userId
      );
  // ========================================
  // UI
  // ========================================
  return { tab, setTab, username, input, setInput, notes, avatarPaths, uploadingAvatar, likedNotes, sending, likingId, refreshing, userId, profileAvatarUrl, addNote, deleteNote, toggleLike, changeAvatar, logout, refreshNotes, visibleNotes };
}

