import type { InfoModalPreset, QaFaultId, RoleId } from './types';

export const DEMO_NOW = '03/12/2026 · 08:15';
export const DEMO_DATE_LABEL = 'Thứ Năm, 03/12/2026 · 08:15';
export const DEMO_SHORT_TIME = '08:15';

export type NavIconKey =
  | 'home'
  | 'copilot'
  | 'analytics'
  | 'inventory'
  | 'actions'
  | 'reports'
  | 'shifts'
  | 'tasks'
  | 'data'
  | 'settings';

export interface RoleNavItem {
  id: string;
  label: string;
  icon: NavIconKey;
  to?: string;
  matchPrefixes?: string[];
  modalPreset?: InfoModalPreset;
}

export const ROLE_NAV: Record<RoleId, RoleNavItem[]> = {
  tuan: [
    { id: 'home', label: 'Hôm nay', icon: 'home', to: '/home', matchPrefixes: ['/home', '/briefing'] },
    { id: 'copilot', label: 'AI Copilot', icon: 'copilot', to: '/copilot', matchPrefixes: ['/copilot'] },
    {
      id: 'analytics',
      label: 'Phân tích kinh doanh',
      icon: 'analytics',
      to: '/analytics/sales',
      matchPrefixes: ['/analytics', '/chain'],
    },
    { id: 'inventory', label: 'Quản lý tồn kho', icon: 'inventory', to: '/inventory', matchPrefixes: ['/inventory'] },
    { id: 'actions', label: 'Việc đã giao', icon: 'actions', to: '/actions', matchPrefixes: ['/actions', '/tasks'] },
    { id: 'reports', label: 'Báo cáo và Ca làm', icon: 'reports', modalPreset: 'no-sample-tuan' },
  ],
  lan: [
    { id: 'home', label: 'Hôm nay', icon: 'home', to: '/home', matchPrefixes: ['/home'] },
    { id: 'copilot', label: 'AI Copilot', icon: 'copilot', to: '/copilot', matchPrefixes: ['/copilot'] },
    {
      id: 'analytics',
      label: 'Phân tích kinh doanh',
      icon: 'analytics',
      to: '/analytics/sales',
      matchPrefixes: ['/analytics'],
    },
    { id: 'inventory', label: 'Quản lý tồn kho', icon: 'inventory', to: '/inventory', matchPrefixes: ['/inventory'] },
    { id: 'actions', label: 'Việc đã giao', icon: 'actions', to: '/actions', matchPrefixes: ['/actions', '/tasks'] },
    { id: 'reports', label: 'Báo cáo và Ca làm', icon: 'reports', modalPreset: 'no-sample-generic' },
    {
      id: 'settings',
      label: 'Quản trị cửa hàng',
      icon: 'settings',
      to: '/settings/members',
      matchPrefixes: ['/settings'],
    },
  ],
  mai: [
    { id: 'home', label: 'Hôm nay', icon: 'home', to: '/home', matchPrefixes: ['/home'] },
    { id: 'shifts', label: 'Ca làm việc', icon: 'shifts', to: '/shifts/current', matchPrefixes: ['/shifts'] },
    { id: 'inventory', label: 'Quản lý tồn kho', icon: 'inventory', to: '/inventory', matchPrefixes: ['/inventory'] },
    { id: 'tasks', label: 'Việc của tôi', icon: 'tasks', to: '/tasks', matchPrefixes: ['/tasks', '/actions'] },
  ],
  hung: [
    { id: 'home', label: 'Hôm nay', icon: 'home', to: '/home', matchPrefixes: ['/home'] },
    {
      id: 'analytics',
      label: 'Phân tích kinh doanh',
      icon: 'analytics',
      to: '/analytics/sales',
      matchPrefixes: ['/analytics', '/chain'],
    },
    { id: 'actions', label: 'Việc đã giao', icon: 'actions', to: '/actions', matchPrefixes: ['/actions', '/tasks'] },
    { id: 'inventory', label: 'Quản lý tồn kho', icon: 'inventory', to: '/inventory', matchPrefixes: ['/inventory'] },
    { id: 'reports', label: 'Báo cáo và Ca làm', icon: 'reports', to: '/reports', matchPrefixes: ['/reports'] },
  ],
  khanh: [
    { id: 'home', label: 'Hôm nay', icon: 'home', to: '/home', matchPrefixes: ['/home'] },
    {
      id: 'data',
      label: 'Quản lý dữ liệu',
      icon: 'data',
      to: '/data/sources',
      matchPrefixes: ['/data', '/sync', '/settings/health', '/activity'],
    },
    { id: 'inventory', label: 'Quản lý tồn kho', icon: 'inventory', to: '/inventory', matchPrefixes: ['/inventory'] },
    { id: 'actions', label: 'Việc đã giao', icon: 'actions', to: '/actions', matchPrefixes: ['/actions', '/tasks'] },
    {
      id: 'analytics',
      label: 'Phân tích kinh doanh',
      icon: 'analytics',
      to: '/analytics/sales',
      matchPrefixes: ['/analytics'],
    },
  ],
};

export const QA_FAULTS: { id: QaFaultId; label: string; description: string }[] = [
  {
    id: 'shopee_disconnected',
    label: 'Mất kết nối Shopee',
    description: 'Giả lập Shopee Seller ngừng đồng bộ từ 23:40',
  },
  {
    id: 'missing_cogs',
    label: 'Thiếu giá vốn SKU',
    description: 'Ẩn giá vốn SKU chính để kiểm tra cảnh báo thiếu giá vốn',
  },
  {
    id: 'session_expired',
    label: 'Phiên hết hạn',
    description: 'Hiển thị biểu ngữ hết hạn phiên để thử luồng đăng nhập lại',
  },
  {
    id: 'revoked_permission',
    label: 'Thu hồi quyền xem mục',
    description: 'Khóa quyền xem các mục hạn chế ở thông báo và báo cáo',
  },
  {
    id: 'settings_conflict_v5',
    label: 'Xung đột chính sách v5',
    description: 'Giả lập phiên khác đã lưu v5 khi đang sửa ngưỡng tồn kho',
  },
];

export const ROLE_ORDER: RoleId[] = ['tuan', 'mai', 'hung', 'khanh', 'lan'];
