export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      lyrics_cache: {
        Row: {
          artist_name: string | null
          checked_at: string
          created_at: string
          lrclib_duration: number | null
          lrclib_id: number | null
          plain_lyrics: string | null
          status: string
          synced_lyrics: string | null
          track_name: string | null
          video_id: string
        }
        Insert: {
          artist_name?: string | null
          checked_at?: string
          created_at?: string
          lrclib_duration?: number | null
          lrclib_id?: number | null
          plain_lyrics?: string | null
          status?: string
          synced_lyrics?: string | null
          track_name?: string | null
          video_id: string
        }
        Update: Partial<Database["public"]["Tables"]["lyrics_cache"]["Insert"]>
        Relationships: []
      }
      members: {
        Row: {
          avatar: string | null
          can_listen: boolean
          display_name: string
          doubles: number
          id: string
          is_host: boolean
          joined_at: string
          neins_cast: number
          points: number
          points_spent: number
          room_id: string
          songs_added: number
          songs_kept: number
          songs_skipped: number
          user_id: string
        }
        Insert: {
          avatar?: string | null
          can_listen?: boolean
          display_name: string
          doubles?: number
          id?: string
          is_host?: boolean
          joined_at?: string
          neins_cast?: number
          points?: number
          points_spent?: number
          room_id: string
          songs_added?: number
          songs_kept?: number
          songs_skipped?: number
          user_id: string
        }
        Update: Partial<Database["public"]["Tables"]["members"]["Insert"]>
        Relationships: []
      }
      queue_items: {
        Row: {
          added_by: string | null
          artist: string
          audio_started_at: string | null
          boost: number
          created_at: string
          paused_at: string | null
          paused_ms: number
          duration_s: number
          id: string
          locked: boolean
          position: number
          room_id: string
          status: string
          thumb_url: string | null
          title: string
          video_id: string
        }
        Insert: {
          added_by?: string | null
          artist: string
          audio_started_at?: string | null
          boost?: number
          created_at?: string
          paused_at?: string | null
          paused_ms?: number
          duration_s: number
          id?: string
          locked?: boolean
          position: number
          room_id: string
          status?: string
          thumb_url?: string | null
          title: string
          video_id: string
        }
        Update: Partial<Database["public"]["Tables"]["queue_items"]["Insert"]>
        Relationships: []
      }
      rooms: {
        Row: {
          ahoy_lock: boolean
          code: string
          created_at: string
          host_id: string
          id: string
          last_powerup: string | null
          last_powerup_at: string | null
          last_verdict: string | null
          last_verdict_at: string | null
          name: string
          now_playing_id: string | null
          skip_rule: string
          started_at: string | null
          last_active_at: string
          retired_at: string | null
          handoff_token: string | null
          handoff_created_at: string | null
          auto_fill: boolean
        }
        Insert: {
          ahoy_lock?: boolean
          code: string
          created_at?: string
          host_id: string
          id?: string
          last_powerup?: string | null
          last_powerup_at?: string | null
          last_verdict?: string | null
          last_verdict_at?: string | null
          name: string
          now_playing_id?: string | null
          skip_rule?: string
          started_at?: string | null
          last_active_at?: string
          retired_at?: string | null
          handoff_token?: string | null
          handoff_created_at?: string | null
          auto_fill?: boolean
        }
        Update: Partial<Database["public"]["Tables"]["rooms"]["Insert"]>
        Relationships: []
      }
      search_cache: {
        Row: {
          created_at: string
          query: string
          results: Json
        }
        Insert: {
          created_at?: string
          query: string
          results: Json
        }
        Update: Partial<Database["public"]["Tables"]["search_cache"]["Insert"]>
        Relationships: []
      }
      loves: {
        Row: {
          created_at: string
          id: string
          member_id: string
          queue_item_id: string
          room_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          queue_item_id: string
          room_id: string
        }
        Update: Partial<Database["public"]["Tables"]["loves"]["Insert"]>
        Relationships: []
      }
      shields: {
        Row: {
          consumed_at: string | null
          consumed_from: string | null
          created_at: string
          id: string
          member_id: string
          room_id: string
          target_member_id: string | null
        }
        Insert: {
          consumed_at?: string | null
          consumed_from?: string | null
          created_at?: string
          id?: string
          member_id: string
          room_id: string
          target_member_id?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["shields"]["Insert"]>
        Relationships: []
      }
      votes: {
        Row: {
          blocked: boolean
          created_at: string
          member_id: string
          queue_item_id: string
          updated_at: string
          value: string
          weight: number
        }
        Insert: {
          blocked?: boolean
          created_at?: string
          member_id: string
          queue_item_id: string
          updated_at?: string
          value: string
          weight?: number
        }
        Update: Partial<Database["public"]["Tables"]["votes"]["Insert"]>
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_to_queue: {
        Args: {
          p_artist: string
          p_duration_s: number
          p_room_id: string
          p_thumb_url: string | null
          p_title: string
          p_video_id: string
        }
        Returns: Database["public"]["Tables"]["queue_items"]["Row"]
      }
      create_host_handoff: { Args: { p_room_id: string }; Returns: string }
      cancel_host_handoff: { Args: { p_room_id: string }; Returns: undefined }
      claim_host: {
        Args: { p_token: string }
        Returns: Database["public"]["Tables"]["rooms"]["Row"]
      }
      buy_double: { Args: { p_room_id: string }; Returns: undefined }
      buy_bump: {
        Args: { p_queue_item_id: string; p_room_id: string; p_to_top: boolean }
        Returns: undefined
      }
      buy_shield: {
        Args: { p_room_id: string; p_target_member_id: string | null }
        Returns: undefined
      }
      set_can_listen: {
        Args: { p_member_id: string; p_on: boolean; p_room_id: string }
        Returns: undefined
      }
      toggle_love: {
        Args: { p_queue_item_id: string; p_room_id: string }
        Returns: boolean
      }
      cast_vote: {
        Args: { p_queue_item_id: string; p_room_id: string; p_value: string }
        Returns: undefined
      }
      clear_verdict: { Args: { p_room_id: string }; Returns: undefined }
      create_room: {
        Args: { p_name: string; p_skip_rule?: string; p_auto_fill?: boolean }
        Returns: Database["public"]["Tables"]["rooms"]["Row"]
      }
      host_skip: { Args: { p_room_id: string; p_queue_item_id?: string }; Returns: undefined }
      leave_room: { Args: { p_room_id: string }; Returns: undefined }
      join_room: {
        Args: {
          p_code: string
          p_display_name: string
          p_avatar?: string | null
          p_elsewhere?: boolean
        }
        Returns: Database["public"]["Tables"]["rooms"]["Row"]
      }
      room_card_name: { Args: { p_code: string }; Returns: string | null }
      set_my_avatar: {
        Args: { p_room_id: string; p_avatar: string | null }
        Returns: undefined
      }
      mark_now_playing_finished: {
        Args: { p_room_id: string; p_queue_item_id?: string }
        Returns: undefined
      }
      mark_playback_started: {
        Args: { p_room_id: string }
        Returns: undefined
      }
      pause_playback: {
        Args: { p_room_id: string; p_queue_item_id: string }
        Returns: undefined
      }
      resume_playback: {
        Args: { p_room_id: string; p_queue_item_id: string }
        Returns: undefined
      }
      reorder_my_queue: {
        Args: { p_item_ids: string[]; p_room_id: string }
        Returns: undefined
      }
      remove_from_queue: {
        Args: { p_queue_item_id: string; p_room_id: string }
        Returns: undefined
      }
      remove_member: {
        Args: { p_member_id: string; p_room_id: string }
        Returns: undefined
      }
      song_history: {
        Args: { p_limit?: number }
        Returns: {
          video_id: string
          title: string
          artist: string
          duration_s: number
          thumb_url: string | null
          ahoys: number
          neins: number
          score: number
          times_kept: number
          times_skipped: number
          last_played: string
        }[]
      }
      update_room_settings: {
        Args: {
          p_ahoy_lock: boolean
          p_room_id: string
          p_skip_rule: string
          p_auto_fill?: boolean
          p_name?: string
        }
        Returns: Database["public"]["Tables"]["rooms"]["Row"]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
