export enum OrgType {
  SPACE = 'space',
  TEAM = 'team',
}

export enum OrgInvitationUserStatus {
  NOT_JOINED = 'not_joined',
  JOINED = 'joined',
  PENDING = 'pending',
  EXTERNAL = 'external',
}

export interface OrgInvitationUpdateSettings {
  need_approval?: boolean | null
  default_dept_id?: string | null
  default_role?: string | null
}

export interface OrgInvitationResponse {
  id: string
  org_type: OrgType
  org_id: string
  token: string
  need_approval: boolean
  default_dept_id?: string | null
  default_role: string
  status: string
  created_at: string
}

export interface OrgInvitationPublicInfo {
  org_id: string
  org_type: OrgType
  org_icon?: string | null
  org_name?: string | null
  inviter_name?: string | null
  need_approval: boolean
  default_dept_id?: string | null
  default_dept_name?: string | null
  user_status: OrgInvitationUserStatus
  org_slug?: string | null
  is_target_matched?: boolean
}

export interface OrgInvitationAcceptResponse {
  user_status: OrgInvitationUserStatus
  org_id: string
  org_slug?: string | null
}

export interface OrgDirectInviteCreate {
  email: string
  role?: string
  department_id?: string | null
}

export interface OrgDirectInviteResponse {
  id: string
  org_type: string
  org_id: string
  invitee_email: string
  role: string
  department_id?: string | null
  status: string
  token: string
  created_at: string
}

export interface OrgInviteUserBrief {
  id: number
  username: string
  nickname?: string | null
  avatar?: string | null
}

export interface OrgDirectInviteItem {
  id: string
  org_type: string
  org_id: string
  invitee_email: string
  invitee_user?: OrgInviteUserBrief | null
  inviter?: OrgInviteUserBrief | null
  role: string
  department_id?: string | null
  department_name?: string | null
  status: string
  is_expired?: boolean
  expires_at?: string | null
  created_at: string
  updated_at: string
}

export interface OrgDirectInviteListQuery {
  status?: 'pending' | 'accepted' | 'canceled' | 'expired'
  department_ids?: string[]
  keyword?: string
  page?: number
  page_size?: number
}

export interface OrgJoinRequestItem {
  id: string
  org_id: string
  org_type: OrgType | string
  org_name?: string | null
  applicant_user: OrgInviteUserBrief
  role: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  department_id?: string | null
  department_name?: string | null
  apply_message?: string | null
  reviewed_by?: OrgInviteUserBrief | null
  reviewed_at?: string | null
  created_at: string
}

export interface OrgJoinRequestListQuery {
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled'
  department_ids?: string[]
  keyword?: string
  page?: number
  page_size?: number
}

export interface OrgPendingCountsResponse {
  direct_invite_count: number
  join_request_count: number
}

