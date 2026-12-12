export type ClubStatus = "active" | "revealed";

export interface Club {
  id: string;
  title: string;
  host_id: string;
  album_id: string;
  deadline: string;
  created_at: string;
  status: ClubStatus;
}

export interface CreateClubInput {
  title: string;
  album_id: string;
  deadline: string;
}
