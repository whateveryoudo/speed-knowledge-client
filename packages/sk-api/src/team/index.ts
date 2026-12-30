import request, { type ResponseType } from "../request";
import { teamPrefix } from "../path";
import type {
  TeamItem,
  TeamListItem,
  TeamDetail,
  TeamCreate,
  TeamUpdate,
  KnowledgeGroupItem,
  TeamMemberQuery,
  TeamMemberListResult,
  TeamMemberBatchAdd,
  TeamMemberRole,
  TeamCommonPinItem,
} from "@sk/types";

/** 获取当前用户在当前空间下的团队列表 */
export const getMyTeamList = (): Promise<ResponseType<TeamListItem[]>> => {
  return request.get(`${teamPrefix}/list`);
};

/** 获取空间下的团队列表（旧版兼容） */
export const getTeamList = (
  spaceId?: string
): Promise<ResponseType<TeamListItem[]>> => {
  return request.get(`${teamPrefix}/list`, {
    params: spaceId ? { space_id: spaceId } : undefined,
  });
};

/** 获取团队详情 */
export const getTeamDetail = (
  identifier: string
): Promise<ResponseType<TeamDetail>> => {
  return request.get(`${teamPrefix}/${identifier}`);
};

/** 新建团队 */
export const createTeam = (
  data: TeamCreate
): Promise<ResponseType<TeamItem>> => {
  return request.post(`${teamPrefix}/`, data);
};

/** 更新团队 */
export const updateTeam = (
  teamId: string,
  data: TeamUpdate
): Promise<ResponseType<TeamItem>> => {
  return request.put(`${teamPrefix}/${teamId}`, data);
};

/** 获取团队下的知识库分组列表（含 Top3 文档） */
export const getTeamKnowledgeGroups = (
  identifier: string,
  keyword?: string
): Promise<ResponseType<KnowledgeGroupItem[]>> => {
  return request.get(`${teamPrefix}/${identifier}/groups`, {
    params: keyword ? { keyword } : undefined,
  });
};

/** 获取团队轻量分组列表 */
export const getTeamKnowledgeGroupsSimple = (
  identifier: string
): Promise<ResponseType<KnowledgeGroupItem[]>> => {
  return request.get(`${teamPrefix}/${identifier}/groups/simple`);
};

/** 团队下创建分组 */
export const createTeamKnowledgeGroup = (
  identifier: string
): Promise<ResponseType<KnowledgeGroupItem>> => {
  return request.post(`${teamPrefix}/${identifier}/groups/create`);
};

const serializeQueryParams = (params?: Record<string, unknown>) => {
  const searchParams = new URLSearchParams();
  if (!params) return "";
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(key, String(v));
        }
      });
    } else {
      searchParams.append(key, String(value));
    }
  });
  return searchParams.toString();
};

/** 分页获取团队成员列表 */
export const listTeamMembers = (
  identifier: string,
  params?: TeamMemberQuery
): Promise<ResponseType<TeamMemberListResult>> => {
  return request.get(`${teamPrefix}/${identifier}/members`, {
    params,
    paramsSerializer: serializeQueryParams,
  });
};

/** 从空间通讯录批量添加团队成员 */
export const batchAddTeamMembers = (
  identifier: string,
  data: TeamMemberBatchAdd
): Promise<ResponseType<boolean>> => {
  return request.post(`${teamPrefix}/${identifier}/members/batch`, data);
};

/** 修改团队成员角色 */
export const updateTeamMemberRole = (
  identifier: string,
  memberId: string,
  role: TeamMemberRole
): Promise<ResponseType<unknown>> => {
  return request.put(`${teamPrefix}/${identifier}/members/${memberId}/role`, {
    role,
  });
};

/** 移出团队成员或本人退出团队 */
export const removeTeamMember = (
  identifier: string,
  memberId: string
): Promise<ResponseType<boolean>> => {
  return request.delete(`${teamPrefix}/${identifier}/members/${memberId}`);
};

/** 获取当前空间下常用团队列表 */
export const getTeamCommonPinList = (): Promise<
  ResponseType<TeamCommonPinItem[]>
> => {
  return request.get(`${teamPrefix}/common-pin/list`);
};

/** 设为常用团队 */
export const createTeamCommonPin = (
  team_id: string
): Promise<ResponseType<TeamCommonPinItem>> => {
  return request.post(`${teamPrefix}/common-pin/create`, { team_id });
};

/** 取消常用团队 */
export const deleteTeamCommonPin = (
  team_id: string
): Promise<ResponseType<boolean>> => {
  return request.delete(`${teamPrefix}/common-pin/${team_id}`);
};

