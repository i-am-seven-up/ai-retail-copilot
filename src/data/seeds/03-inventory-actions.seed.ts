import type { SeedFragment } from '../types';

export interface ForecastDayPoint {
  dayLabel: string;
  value: number;
  kind: 'observed' | 'forecast';
  low?: number;
  high?: number;
}

export const SER_C30_FORECAST_POINTS: ForecastDayPoint[] = [
  { dayLabel: '24', value: 2, kind: 'observed' },
  { dayLabel: '25', value: 3, kind: 'observed' },
  { dayLabel: '26', value: 3, kind: 'observed' },
  { dayLabel: '27', value: 2, kind: 'observed' },
  { dayLabel: '28', value: 4, kind: 'observed' },
  { dayLabel: '29', value: 3, kind: 'observed' },
  { dayLabel: '30', value: 4, kind: 'observed' },
  { dayLabel: '01', value: 3, kind: 'forecast', low: 2, high: 4 },
  { dayLabel: '02', value: 3, kind: 'forecast', low: 2, high: 4 },
  { dayLabel: '03', value: 4, kind: 'forecast', low: 3, high: 5 },
  { dayLabel: '04', value: 3, kind: 'forecast', low: 2, high: 4 },
  { dayLabel: '05', value: 4, kind: 'forecast', low: 3, high: 5 },
  { dayLabel: '06', value: 3, kind: 'forecast', low: 2, high: 4 },
  { dayLabel: '07', value: 4, kind: 'forecast', low: 3, high: 5 },
];

export interface ReplenishScenarioOption {
  id: 'A' | 'B';
  title: string;
  qty: number;
  unitCostVnd: number;
  totalCostVnd: number;
  endStockBase: number;
  endRangeText: string;
  grossMarginPctText: string;
  coverageDaysText: string;
}

export const SER_C30_SCENARIOS: ReplenishScenarioOption[] = [
  {
    id: 'A',
    title: 'A · Vốn thấp hơn',
    qty: 10,
    unitCostVnd: 148_000,
    totalCostVnd: 1_480_000,
    endStockBase: 6,
    endRangeText: 'Thiếu 1 đến còn 13 hộp',
    grossMarginPctText: '35,4% trước phí khác',
    coverageDaysText: '~1,8 ngày',
  },
  {
    id: 'B',
    title: 'B · Đệm tồn cao hơn',
    qty: 16,
    unitCostVnd: 148_000,
    totalCostVnd: 2_368_000,
    endStockBase: 12,
    endRangeText: 'Còn 5–19 hộp',
    grossMarginPctText: '35,4% trước phí khác',
    coverageDaysText: '~3,5 ngày',
  },
];

export const seed: SeedFragment = {
  evidences: [
    {
      id: 'ev-binhan-bimm',
      workspaceId: 'ws-binh-an',
      kind: 'stock',
      title: 'Bằng chứng tồn kho · Bỉm quần size M',
      subtitle: 'Mẹ & Bé Bình An · KiotViet POS',
      sourceSystem: 'KiotViet POS',
      syncedAt: '10:20',
      branchLabel: 'Bình An – Q.Bình Thạnh',
      rows: [
        { label: 'Mã sản phẩm', value: 'BIM-M', tone: 'neutral' },
        { label: 'Số lượng trên hệ thống', value: '30 bịch', tone: 'brand' },
        { label: 'Tốc độ bán bình quân', value: '2,5 bịch/ngày (~12 ngày)', tone: 'brand' },
        { label: 'Trạng thái đồng bộ', value: 'Đã xác thực · 10:20', tone: 'brand' },
      ],
      skuCode: 'BIM-M',
    },
    {
      id: 'ev-hung-sunspf50',
      workspaceId: 'ws-hung',
      kind: 'stock',
      title: 'Bằng chứng tồn kho · Kem chống nắng SPF50',
      subtitle: 'Hưng Beauty · CN Biên Hòa',
      sourceSystem: 'KiotViet POS',
      syncedAt: '08:15',
      branchLabel: 'CN Biên Hòa',
      rows: [
        { label: 'Mã sản phẩm', value: 'SUN-SPF50', tone: 'neutral' },
        { label: 'Tồn tại CN Biên Hòa', value: '12 hộp (18 ngày)', tone: 'brand' },
        { label: 'Tồn tại CN Quận 1 / Quận 7', value: '24 hộp / 14 hộp', tone: 'neutral' },
        { label: 'Tốc độ bán tại Biên Hòa', value: '1,5 hộp/ngày', tone: 'brand' },
      ],
      totalLabel: 'Vốn đọng tại CN Biên Hòa',
      totalValue: '1.980.000 ₫',
      skuCode: 'SUN-SPF50',
    },
    {
      id: 'ev-tuan-jean32',
      workspaceId: 'ws-tuan',
      kind: 'stock',
      title: 'Bằng chứng tồn kho · Quần jean nam size 32',
      subtitle: 'Tuấn Fashion · Cửa hàng Quận 7',
      sourceSystem: 'KiotViet POS & Shopee Seller',
      syncedAt: '08:15',
      branchLabel: 'Cửa hàng Quận 7',
      rows: [
        { label: 'Mã sản phẩm', value: 'JEAN-32', tone: 'neutral' },
        { label: 'Tồn khả dụng tại cửa hàng', value: '12 cái (9 ngày)', tone: 'brand' },
        { label: 'Tốc độ bán bình quân', value: '1,4 cái/ngày', tone: 'brand' },
        { label: 'Trạng thái đồng bộ', value: 'Đã xác thực · 08:15', tone: 'brand' },
      ],
      totalLabel: 'Vốn tồn hiện tại',
      totalValue: '2.640.000 ₫',
      skuCode: 'JEAN-32',
    },
  ],
};
