import { z } from 'zod';
import type { FormSchema, FormValues } from '@/api/types';

export const DEFAULT_FORM_SCHEMA: FormSchema = {
  id: 'form-default',
  version: 1,
  sections: [
    {
      key: 'basic',
      title: '合同基本信息',
      description: '带 * 的字段为必填项',
      fields: [
        { key: 'contractName', label: '合同名称', type: 'TEXT', required: true, maxLength: 100 },
        { key: 'counterparty', label: '相对方名称', type: 'TEXT', required: true, maxLength: 100 },
        { key: 'amount', label: '合同金额（元）', type: 'MONEY', required: true, help: '含税金额，保留两位小数' },
        { key: 'taxRate', label: '税率', type: 'PERCENT', required: true, help: '例如 13% 填写 0.1300' },
        { key: 'signDate', label: '签订日期', type: 'DATE', required: true },
        { key: 'term', label: '合同期限', type: 'SELECT', required: true, options: [
          { value: 'ONE_YEAR', label: '一年' },
          { value: 'TWO_YEARS', label: '两年' },
          { value: 'THREE_YEARS', label: '三年' },
          { value: 'LONG_TERM', label: '长期' },
        ] },
        { key: 'legalReview', label: '需要法务审查', type: 'SWITCH' },
        { key: 'description', label: '合同说明', type: 'TEXTAREA', maxLength: 500 },
      ],
    },
    {
      key: 'counterparty',
      title: '相对方与联系人',
      fields: [
        { key: 'counterpartyContact', label: '相对方联系人', type: 'TEXT', maxLength: 50 },
        { key: 'counterpartyPhone', label: '联系电话', type: 'TEXT', maxLength: 30 },
        { key: 'paymentTerms', label: '付款方式', type: 'SELECT', options: [
          { value: 'LUMP_SUM', label: '一次性付款' },
          { value: 'INSTALLMENT', label: '分期付款' },
          { value: 'MILESTONE', label: '按里程碑付款' },
        ] },
      ],
    },
  ],
};

export const DEFAULT_FORM_VALUES: FormValues = {
  contractName: '',
  counterparty: '',
  amount: '',
  taxRate: '0.0600',
  signDate: '2026-12-08',
  term: 'ONE_YEAR',
  legalReview: true,
  description: '',
  counterpartyContact: '',
  counterpartyPhone: '',
  paymentTerms: 'INSTALLMENT',
};

export const contractSchema = z.object({
  contractName: z.string().trim().min(2, '请输入合同名称').max(100, '合同名称不能超过 100 个字符'),
  counterparty: z.string().trim().min(2, '请输入相对方名称').max(100, '相对方不能超过 100 个字符'),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, '金额格式不正确，最多两位小数'),
  taxRate: z.string().regex(/^(0|1)(\.\d{1,4})?$/, '税率格式不正确，例如 0.1300'),
  signDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '请选择签订日期'),
  term: z.string().min(1, '请选择合同期限'),
  legalReview: z.boolean(),
  description: z.string().max(500, '合同说明不能超过 500 个字符').optional(),
  counterpartyContact: z.string().max(50, '联系人不能超过 50 个字符').optional(),
  counterpartyPhone: z.string().max(30, '联系电话不能超过 30 个字符').optional(),
  paymentTerms: z.string().optional(),
});

export type ContractFormValues = z.infer<typeof contractSchema>;
