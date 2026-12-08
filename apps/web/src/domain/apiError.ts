export interface ErrorDetail {
  field?: string;
  reason: string;
  meta?: Record<string, string>;
}

export class ApiError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly details?: ErrorDetail[];
  readonly traceId: string;

  constructor(code: string, message: string, httpStatus: number, traceId: string, details?: ErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.traceId = traceId;
    this.details = details;
  }
}

export const ERROR_MESSAGES: Record<string, string> = {
  'ERR-4001': '提交内容不合法，请检查字段',
  'ERR-4010': '登录已失效，请重新登录',
  'ERR-4030': '无权限执行该操作',
  'ERR-4031': '不在数据权限范围内',
  'ERR-4032': '当前任务未解锁编辑',
  'ERR-4040': '未找到请求的资源',
  'ERR-4090': '名称或编码已存在',
  'ERR-4091': '任务已处理，请刷新后重试',
  'ERR-4092': '已有进行中的实例',
  'ERR-4093': '数据已被他人更新，请重新加载',
  'ERR-4094': '当前状态不允许该操作',
  'ERR-4130': '文件超过大小上限',
  'ERR-4150': '仅支持 Word 或 PDF 文件',
  'ERR-4220': '业务规则不满足',
  'ERR-4222': '所选处理人无效',
  'ERR-4223': '金额、比例或流程配置冲突',
  'ERR-4226': '资源被引用，无法删除',
  'ERR-4227': '组织层级不合法',
  'ERR-4230': '部分完成必须填写理由',
  'ERR-4232': '该履约类型未开启部分完成',
  'ERR-4233': '存在未完成计划或结束说明为空',
  'ERR-4235': '当前合同不满足重提条件',
  'ERR-4236': '签署退回仅限签署阶段内前序节点',
  'ERR-4280': '缺少版本号',
  'ERR-4290': '操作过于频繁，请稍后再试',
  'ERR-5000': '系统开小差了，请稍后重试',
  'ERR-5050': '预览或比对服务暂不可用',
  'ERR-5090': '二期能力未开放',
  'ERR-OFFLINE': '网络已断开，请检查连接',
};

export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES['ERR-5000'];
}

export interface DescribedError {
  message: string;
  details: string[];
  code?: string;
}

/** 把 ApiError.details[].reason 展开为可读文本，避免页面只显示“业务规则不满足”。 */
export function describeError(cause: unknown): DescribedError {
  if (cause instanceof ApiError) {
    const details = (cause.details ?? [])
      .map((detail) => detail.field ? `${detail.field}：${detail.reason}` : detail.reason)
      .filter((text): text is string => Boolean(text));
    return { message: cause.message || errorMessage(cause.code), details, code: cause.code };
  }
  if (cause instanceof Error) return { message: cause.message, details: [] };
  return { message: '操作失败，请稍后重试', details: [] };
}

export function describeErrorText(cause: unknown): string {
  const described = describeError(cause);
  return [described.message, ...described.details].filter(Boolean).join('；');
}
