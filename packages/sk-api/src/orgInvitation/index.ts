import request, { type PaginationResponse, type ResponseType } from '../request'
import { orgInvitationPrefix, orgJoinRequestPrefix } from '../path'
import type {
  OrgType,
  OrgInvitationResponse,
  OrgInvitationUpdateSettings,
  OrgInvitationPublicInfo,
  OrgInvitationAcceptResponse,
  OrgDirectInviteCreate,
  OrgDirectInviteResponse,
  OrgDirectInviteItem,
  OrgDirectInviteListQuery,
  OrgJoinRequestItem,
  OrgJoinRequestListQuery,
  OrgPendingCountsResponse,
} from '@sk/types'

/**
 * 管理员发送定向成员邀请（通过邮箱直接发送邀请邮件）
 */
export const createDirectInvite = (
  orgType: OrgType | string,
  orgId: string,
  data: OrgDirectInviteCreate,
): Promise<ResponseType<OrgDirectInviteResponse>> => {
  return request.post(`${orgInvitationPrefix}/${orgType}/${orgId}/direct-invite`, data)
}

/**
 * 管理员打开弹窗：获取当前管理员在指定组织下的专属邀请链接（若无则自动初始化）
 */
export const getOrInitMyInvitation = (
  orgType: OrgType | string,
  orgId: string,
  data: OrgInvitationUpdateSettings = {},
): Promise<ResponseType<OrgInvitationResponse>> => {
  return request.post(`${orgInvitationPrefix}/${orgType}/${orgId}/my-invitation`, data)
}

/**
 * 修改邀请配置（默认部门、默认角色、是否需审批）
 */
export const saveInvitationSettings = (
  token: string,
  data: OrgInvitationUpdateSettings,
): Promise<ResponseType<OrgInvitationResponse>> => {
  return request.put(`${orgInvitationPrefix}/${token}/update`, data)
}

/**
 * 重置邀请链接 Token
 */
export const resetInvitationToken = (
  token: string,
): Promise<ResponseType<OrgInvitationResponse>> => {
  return request.put(`${orgInvitationPrefix}/${token}/reset`)
}

/**
 * 访问端：通过 Token 获取邀请展示公开信息
 */
export const getInvitationPublicInfo = (
  token: string,
): Promise<ResponseType<OrgInvitationPublicInfo>> => {
  return request.get(`${orgInvitationPrefix}/info/${token}`)
}

/**
 * 接受/申请加入组织
 */
export const acceptInvitation = (
  token: string,
): Promise<ResponseType<OrgInvitationAcceptResponse>> => {
  return request.post(`${orgInvitationPrefix}/accept/${token}`)
}

/**
 * 组织加入申请审批（同意/拒绝）
 */
export const auditJoinRequest = (
  requestId: string,
  status: 'approved' | 'rejected',
): Promise<ResponseType<boolean>> => {
  return request.post(`${orgJoinRequestPrefix}/${requestId}/audit`, { status })
}

/**
 * 申请人主动取消自己的加入申请
 */
export const cancelJoinRequest = (
  requestId: string,
): Promise<ResponseType<boolean>> => {
  return request.post(`${orgJoinRequestPrefix}/${requestId}/cancel`)
}

/**
 * 获取组织待处理邀请与加入审批数量（用于 Tab 数字提醒）
 */
export const getPendingCounts = (
  orgType: OrgType | string,
  orgId: string,
): Promise<ResponseType<OrgPendingCountsResponse>> => {
  return request.get(`${orgInvitationPrefix}/${orgType}/${orgId}/pending-counts`, {
    headers: { silent: true },
  })
}

const serializeQueryParams = (params?: Record<string, any>) => {
  const searchParams = new URLSearchParams()
  if (!params) return ''
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v !== undefined && v !== null && v !== '') {
          searchParams.append(key, String(v))
        }
      })
    } else {
      searchParams.append(key, String(value))
    }
  })
  return searchParams.toString()
}

/**
 * 分页查询待加入的定向邮箱邀请列表
 */
export const listDirectInvites = (
  orgType: OrgType | string,
  orgId: string,
  params?: OrgDirectInviteListQuery,
): Promise<ResponseType<PaginationResponse<OrgDirectInviteItem>>> => {
  return request.get(`${orgInvitationPrefix}/${orgType}/${orgId}/list`, {
    params,
    paramsSerializer: serializeQueryParams,
  })
}

/**
 * 重发定向邀请（刷新有效期并重新投递邮件/站内信）
 */
export const resendDirectInvite = (
  inviteId: string,
): Promise<ResponseType<boolean>> => {
  return request.post(`${orgInvitationPrefix}/${inviteId}/resend`)
}

/**
 * 管理员撤销定向邀请
 */
export const cancelDirectInvite = (
  inviteId: string,
): Promise<ResponseType<boolean>> => {
  return request.post(`${orgInvitationPrefix}/${inviteId}/cancel`)
}

/**
 * 分页查询组织加入审批列表
 */
export const listJoinRequests = (
  orgType: OrgType | string,
  orgId: string,
  params?: OrgJoinRequestListQuery,
): Promise<ResponseType<PaginationResponse<OrgJoinRequestItem>>> => {
  return request.get(`${orgJoinRequestPrefix}/${orgType}/${orgId}/list`, {
    params,
    paramsSerializer: serializeQueryParams,
  })
}

