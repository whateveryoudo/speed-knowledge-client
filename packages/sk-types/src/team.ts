export enum TeamVisibility {
  PUBLIC = 'public',
  SPACE_MEMBER = 'space_member',
  PRIVATE = 'private',
}

export enum TeamMemberRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
  READONLY = 'readonly',
}

export interface TeamItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  visibility: TeamVisibility | string;
  owner_id: number;
  space_id: string;
  is_default?: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamListItem extends TeamItem {
  member_count: number;
  knowledge_count: number;
  my_role?: TeamMemberRole | null;
  is_joined?: boolean;
  is_pinned?: boolean;
}

export interface TeamCommonPinItem {
  id: string;
  team_id: string;
  user_id: number;
  order_index: number;
  created_at: string;
  updated_at: string;
  team: TeamListItem;
}

export interface TeamDetail extends TeamItem {
  member_count: number;
  knowledge_count: number;
  my_role?: TeamMemberRole | null;
}

export interface TeamCreate {
  space_id: string;
  name: string;
  description?: string;
  icon?: string | null;
  visibility: TeamVisibility | string;
  members?: number[];
}

export interface TeamUpdate {
  id: string;
  name?: string;
  description?: string;
  icon?: string | null;
  visibility?: TeamVisibility | string;
}

export interface TeamMemberQuery {
  keyword?: string;
  roles?: TeamMemberRole[];
  page?: number;
  page_size?: number;
}

export interface TeamMemberUserBrief {
  id: number;
  username: string;
  nickname?: string | null;
  avatar?: string | null;
}

export interface TeamMemberItem {
  id: string;
  user: TeamMemberUserBrief;
  role: TeamMemberRole;
  created_at: string;
  department_names: string[];
}

export interface TeamMemberListResult {
  items: TeamMemberItem[];
  total: number;
  has_more: boolean;
  page: number;
  page_size: number;
}

export interface TeamMemberBatchAdd {
  user_ids?: number[];
  department_ids?: string[];
  role: TeamMemberRole;
}