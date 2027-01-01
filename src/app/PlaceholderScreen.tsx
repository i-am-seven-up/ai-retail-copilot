import { useNavigate } from 'react-router';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import type { RouteMeta } from './routeManifest';

export function PlaceholderScreen({ meta }: { meta: RouteMeta }) {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`MÀN HÌNH ${meta.screenId}`}
        title={meta.title}
        subtitle="Khung điều hướng và dữ liệu nền đã sẵn sàng"
      />
      <EmptyState
        kind="no-sample"
        eyebrow={meta.screenId}
        title="Chưa có trong bản demo"
        description={`Màn hình "${meta.title}" đang chờ nội dung chi tiết từ nhóm tính năng.`}
        primaryAction={{
          label: 'Về Hôm nay',
          onClick: () => navigate('/home'),
        }}
      />
    </div>
  );
}
