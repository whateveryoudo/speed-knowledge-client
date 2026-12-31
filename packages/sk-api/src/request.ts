/*
 * @Author: Anxure
 * @Github: https://github.com/Anxure
 * @Desc:
 * @Date: 2022-05-30 15:42:04
 * @LastEditors: Bwrong
 * @LastEditTime: 2024-05-10 14:28:52
 */
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios";

const getCsrfToken = (): string | null => {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// 统一配置请求返回数据类型
export type ResponseType<T = any> = {
  errCode: number;
  errMessage: string;
  success: boolean;
  data: T;
  [key: string]: any;
};

export type PaginationResponse<T = any> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

type ApiOptions = {
  baseURL: string;
  onUnauthorized?: () => void;
  onError?: (msg: string) => void;
};

export const HTTP_CODE = {
  400: "请求参数错误",
  401: "未授权或令牌过期, 请重新登录",
  403: "服务器拒绝本次访问",
  404: "请求地址错误",
  500: "服务器开小差啦，请稍候再试",
  501: "服务器不支持该请求中使用的方法",
  502: "网络错误",
};

let apiOptions: ApiOptions = {
  baseURL: "",
};

export const initSkApiConfig = (options: ApiOptions) => {
  apiOptions = { ...apiOptions, ...options };
};

const request = axios.create({
  timeout: 100000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json;charset=UTF-8",
  },
});

const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"]);

request.interceptors.request.use(
  (config: AxiosRequestConfig<any>) => {
    config.baseURL = apiOptions.baseURL;
    config.withCredentials = true;
    const method = (config.method || "get").toLowerCase();
    if (MUTATING_METHODS.has(method) && config.headers) {
      const csrfToken = getCsrfToken();
      if (csrfToken) {
        config.headers["X-CSRF-TOKEN"] = csrfToken;
      }
    }
    return config;
  },
  (err) => Promise.reject(err)
);

request.interceptors.response.use(
  (response: AxiosResponse<ResponseType>) => {
    const {
      data,
      config: { responseType },
    } = response;
    // 返回全量res
    if (response?.config?.headers?.fullRes) {
      return response;
    }
    if (data.errCode === 0) {
      return data;
    } else {
      if (responseType === "blob") {
        return data;
      }
      apiOptions.onError?.(data.errMessage || "服务器开小差啦，请稍后再试");
      return Promise.reject(data.errMessage);
    }
  },
  (error: AxiosError) => {
    if (error.response?.config?.headers?.silent) return Promise.reject(error);;
    if (error.response) {
      apiOptions.onError?.(
        (error.response.data as any)?.errMessage! ||
        HTTP_CODE[error.response.status as keyof typeof HTTP_CODE] ||
        "服务器开小差啦，请稍后再试"
      );
      if (error.response.status === 401) {
        apiOptions.onUnauthorized?.();
      }
      return Promise.reject(error);
    } else {
      apiOptions.onError?.("请求超时, 请刷新重试");
      return Promise.reject(new Error("请求超时, 请刷新重试"));
    }
  }
);

export default request;
