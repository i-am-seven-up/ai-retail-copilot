import React from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../components/Dialog';
import { Button } from '../components/Button';
import { useDemo } from '../store/useDemo';
import type { InfoModalPreset, OverlayState } from '../data/types';

type FeatureOverlayComponent = React.ComponentType;
type OverlayRegistry = Partial<Record<OverlayState['type'], FeatureOverlayComponent>>;

const overlayModules = import.meta.glob<{ overlays?: OverlayRegistry }>(
  '../features/*/overlays.tsx',
  { eager: true }
);

const registeredOverlays: OverlayRegistry = {};
for (const mod of Object.values(overlayModules)) {
  if (mod.overlays) {
    Object.assign(registeredOverlays, mod.overlays);
  }
}

interface ModalCopy {
  eyebrow: string;
  title: string;
  description: string;
}

const INFO_MODAL_COPY: Record<InfoModalPreset, ModalCopy> = {
  'no-sample-generic': {
    eyebrow: 'BẢN MẪU',
    title: 'Phần này chưa có dữ liệu mẫu',
    description:
      'Bản mẫu chưa có dữ liệu riêng cho mục hoặc cửa hàng này. Không hiển thị dữ liệu của cửa hàng khác.',
  },
  'no-sample-tuan': {
    eyebrow: 'TUẤN FASHION · BẢN MẪU',
    title: 'Phần này chưa có dữ liệu mẫu',
    description:
      'Cửa hàng khác, thông báo và thư viện báo cáo của Tuấn Fashion chưa có dữ liệu mẫu. Không hiển thị dữ liệu của chuỗi khác.',
  },
  'defer-task': {
    eyebrow: 'MÔ PHỎNG · ĐỂ SAU',
    title: 'Đã để việc này lại sau',
    description:
      'Việc vẫn nằm ở trang Hôm nay và chưa bị xóa. Bạn có thể mở lại bất cứ lúc nào.',
  },
  'request-invite-annhien': {
    eyebrow: 'LỜI MỜI HẾT HẠN',
    title: 'Yêu cầu lời mời mới',
    description:
      'Yêu cầu được mô phỏng. Chưa gửi tin nhắn cho quản trị viên Chuỗi Mỹ phẩm An Nhiên và chưa có quyền truy cập.',
  },
  'duplicate-workspace': {
    eyebrow: 'TẠO KHÔNG GIAN · MÔ PHỎNG',
    title: 'Tên này đã được dùng',
    description:
      'Chưa tạo không gian mới. Hãy sửa tên “Tuấn Fashion” hoặc mở không gian hiện có.',
  },
  'export-v2-done': {
    eyebrow: 'MÔ PHỎNG · XUẤT PDF · V2',
    title: 'Đã mô phỏng tạo lại bản xuất v2',
    description:
      'Dùng ảnh chụp 01/12/2026 09:10; số liệu v2 giữ nguyên. Đây là phản hồi mô phỏng: không có tệp nào được tạo hoặc tải xuống.',
  },
  'archived-v2-preview': {
    eyebrow: 'ẢNH CHỤP LƯU TRỮ · TẠO LÚC 01/12/2026 · 09:10',
    title: 'Lãi lỗ chuỗi T11/2026 · v2',
    description:
      'Người tạo: Hưng (dữ liệu mẫu) · Kỳ: 01–30/11/2026 · Phạm vi: Toàn chuỗi (15 chi nhánh). Doanh thu 5,82 tỷ ₫ · Lãi ròng 412,8 tr ₫ · 6 trang. Đây là số trong ảnh chụp, không phải chỉ số cập nhật trực tiếp.',
  },
};

export function OverlayHost() {
  const navigate = useNavigate();
  const activeOverlay = useDemo((s) => s.activeOverlay);
  const closeOverlay = useDemo((s) => s.closeOverlay);
  const switchRole = useDemo((s) => s.switchRole);
  const pushToast = useDemo((s) => s.pushToast);

  if (!activeOverlay) return null;

  if (activeOverlay.type === 'info-modal') {
    const preset = activeOverlay.preset;
    const copy = INFO_MODAL_COPY[preset];

    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        footer={
          preset === 'duplicate-workspace' ? (
            <>
              <Button
                variant="primary"
                onClick={() => {
                  switchRole('tuan');
                  closeOverlay();
                  navigate('/home');
                }}
              >
                Mở không gian hiện có
              </Button>
              <Button variant="secondary" onClick={closeOverlay}>
                Sửa tên
              </Button>
            </>
          ) : preset === 'export-v2-done' ? (
            <Button
              variant="secondary"
              onClick={() => {
                closeOverlay();
                navigate('/reports');
              }}
            >
              Về thư viện báo cáo
            </Button>
          ) : preset === 'archived-v2-preview' ? (
            <>
              <Button variant="secondary" onClick={closeOverlay}>
                Về thư viện báo cáo
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  closeOverlay();
                  pushToast('Liên kết tải PDF này không còn hiệu lực.', 'warning');
                }}
              >
                Kiểm tra liên kết PDF
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={closeOverlay}>
              Đóng
            </Button>
          )
        }
      />
    );
  }

  if (activeOverlay.type === 'handover-readonly') {
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        eyebrow="HƯNG BEAUTY · CN QUẬN 7 · CA 2 · 02/12 · CHỈ XEM"
        title="CN Quận 7 bàn giao 2 việc chưa kiểm"
        description="Người lập: trưởng ca 2 · gửi 22:04. Chưa kiểm: kệ tẩy trang Micellar 400ml; 3 chai sữa rửa mặt cận date (HSD 15/12). Khánh chỉ xem; quản lý ca tại cửa hàng mới có thể nhận bàn giao."
        footer={
          <Button variant="primary" onClick={closeOverlay}>
            Về thông báo
          </Button>
        }
      />
    );
  }

  const Registered = registeredOverlays[activeOverlay.type];
  if (Registered) {
    return <Registered />;
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) closeOverlay();
      }}
      eyebrow="BẢN DEMO"
      title="Lớp phủ chưa được nạp"
      description="Tính năng lớp phủ này đang chờ mô-đun giao diện tương ứng."
      footer={
        <Button variant="secondary" onClick={closeOverlay}>
          Đóng
        </Button>
      }
    />
  );
}
