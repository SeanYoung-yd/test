import type { PerformancePlanDraft } from '@/api/types';
import { formatMoney } from './money';

const TERM_LABEL: Record<string, string> = {
  ONE_YEAR: '一年',
  TWO_YEARS: '两年',
  THREE_YEARS: '三年',
  LONG_TERM: '长期',
};

const PAYMENT_LABEL: Record<string, string> = {
  LUMP_SUM: '一次性付款',
  INSTALLMENT: '分期付款',
  MILESTONE: '按里程碑付款',
};

export interface ContractBodyInput {
  formData: Record<string, unknown>;
  typeName?: string;
  orgName?: string;
  templateName?: string;
  templateBody?: string;
  mainFileName?: string;
  plans?: Array<Pick<PerformancePlanDraft, 'name' | 'amount' | 'dueDate'>>;
}

/**
 * 生成演示用合同正文纯文本。仅使用表单字段与库内模板摘要，不解析 Word/PDF。
 * 正文可被用户编辑；此函数只提供初始内容与“重新生成”能力。
 */
export function composeContractBody(input: ContractBodyInput): string {
  const data = input.formData;
  const text = (key: string, fallback = '—'): string => {
    const value = data[key];
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
  };
  const name = text('contractName', '未命名合同');
  const counterparty = text('counterparty');
  const amount = text('amount', '0.00');
  const term = TERM_LABEL[text('term', '')] ?? text('term');
  const payment = PAYMENT_LABEL[text('paymentTerms', '')] ?? text('paymentTerms');
  const signDate = text('signDate');
  const description = text('description', '');
  const templateBlock = input.templateBody?.trim()
    ? `模板摘要：${input.templateBody.trim()}`
    : input.templateName
      ? `模板来源：${input.templateName}`
      : input.mainFileName
        ? `主合同文件：${input.mainFileName}（演示环境仅登记文件元数据，不解析文件内容）`
        : '模板摘要：尚未选择模板或上传主合同。';
  const planLines = (input.plans ?? []).length > 0
    ? (input.plans ?? []).map((plan, index) => `${index + 1}. ${plan.name || '未命名计划'}：¥${formatMoney(plan.amount || '0')}，到期日 ${plan.dueDate || '—'}`).join('\n')
    : '暂无履约计划。';

  return [
    `合同名称：${name}`,
    `合同类型：${input.typeName ?? '—'}`,
    `签约组织：${input.orgName ?? '—'}`,
    `相对方：${counterparty}`,
    `合同金额（含税）：¥${formatMoney(amount)}`,
    `签订日期：${signDate}`,
    `合同期限：${term}`,
    `付款方式：${payment}`,
    '',
    '第一条 合同标的',
    `甲乙双方就「${name}」达成合作，具体范围以本合同及附件约定为准。${description ? `说明：${description}` : ''}`,
    '',
    '第二条 价款与支付',
    `本合同含税金额为人民币 ¥${formatMoney(amount)}，付款方式为${payment}。双方应按约定节点完成验收与结算。`,
    '',
    '第三条 权利与义务',
    '甲方应按约定提供协作条件并按期付款；乙方应按约定质量标准、进度与保密要求履行义务。',
    '',
    '第四条 履约计划',
    planLines,
    '',
    '第五条 其他',
    templateBlock,
    '本正文为前端演示文本，不构成法律意见，也不代表对真实 Word/PDF 主合同内容的解析结果。',
  ].join('\n');
}
