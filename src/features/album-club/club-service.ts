import { supabase } from "../../../lib/supabase";
import type { Club, CreateClubInput } from "./types";

export async function getAllClubs(): Promise<Club[]> {
  const { data, error } = await supabase
    .from("album_clubs")
    .select("id, title, host_id, album_id, deadline, created_at, status")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as Club[];
}

export async function getCurrentUserName(): Promise<string> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!authData.user) {
    return "Guest";
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.username ?? "User";
}

export async function addClub(input: CreateClubInput): Promise<string> {
  const { data, error } = await supabase.rpc("create_album_club", {
    p_title: input.title.trim(),
    p_album_id: input.album_id,
    p_deadline: input.deadline,
  });

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("The club was created without returning an ID.");
  }

  return data as string;
}

