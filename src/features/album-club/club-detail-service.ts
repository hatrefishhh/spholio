import { supabase } from "../../../lib/supabase";
import type { Club } from "./types";

export interface ClubParticipant {
  user_id: string;
  username: string;
  joined_at: string;
}

export interface ClubReview {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface ClubDetailData {
  club: Club;
  participants: ClubParticipant[];
  reviews: ClubReview[];
  currentUserId: string;
  isParticipant: boolean;
}

export async function getClubDetail(
  clubId: string
): Promise<ClubDetailData> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) {
    throw new Error("Please sign in to view this club.");
  }

  const currentUserId = authData.user.id;

  const { data: clubData, error: clubError } = await supabase
    .from("album_clubs")
    .select("id, title, host_id, album_id, deadline, created_at, status")
    .eq("id", clubId)
    .maybeSingle();

  if (clubError) throw clubError;
  if (!clubData) {
    throw new Error("Couldn't find this Album Club.");
  }

  const { data: participantRows, error: participantError } =
    await supabase
      .from("album_club_participants")
      .select("user_id, joined_at")
      .eq("club_id", clubId);

  if (participantError) throw participantError;

  const userIds = (participantRows ?? []).map((item) => item.user_id);

  let profileRows: { id: string; username: string | null }[] = [];

  if (userIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username")
      .in("id", userIds);

    if (error) throw error;
    profileRows = (data ?? []) as typeof profileRows;
  }

  const participants: ClubParticipant[] = (participantRows ?? []).map(
    (item) => ({
      user_id: item.user_id,
      joined_at: item.joined_at,
      username:
        profileRows.find((profile) => profile.id === item.user_id)
          ?.username ?? "User",
    })
  );

  // RLS 會決定目前使用者實際能讀取哪些心得。
  const { data: reviewRows, error: reviewError } = await supabase
    .from("album_club_reviews")
    .select("id, user_id, content, created_at, updated_at")
    .eq("club_id", clubId)
    .order("created_at", { ascending: true });

  if (reviewError) throw reviewError;

  const reviews = (reviewRows ?? []) as ClubReview[];

  return {
    club: clubData as Club,
    participants,
    reviews,
    currentUserId,
    isParticipant: userIds.includes(currentUserId),
  };
}

export async function joinClub(clubId: string): Promise<void> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) {
    throw new Error("Please sign in to join this club.");
  }

  const { error } = await supabase
    .from("album_club_participants")
    .insert({
      club_id: clubId,
      user_id: authData.user.id,
    });

  if (error) throw error;
}

export async function saveClubReview(
  clubId: string,
  content: string
): Promise<void> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;
  if (!authData.user) {
    throw new Error("Please sign in to post a review.");
  }

  const userId = authData.user.id;
  const trimmedContent = content.trim();

  if (!trimmedContent) {
    throw new Error("Your review can't be empty.");
  }

  const { data: existingReview, error: findError } = await supabase
    .from("album_club_reviews")
    .select("id")
    .eq("club_id", clubId)
    .eq("user_id", userId)
    .maybeSingle();

  if (findError) throw findError;

  if (existingReview) {
    const { error } = await supabase
      .from("album_club_reviews")
      .update({
        content: trimmedContent,
      })
      .eq("id", existingReview.id);

    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("album_club_reviews")
      .insert({
        club_id: clubId,
        user_id: userId,
        content: trimmedContent,
      });

    if (error) throw error;
  }
}