import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  UserPlus,
  X,
} from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { Dialog } from '../../components/Dialog';
import { Drawer } from '../../components/Drawer';
import { EmptyState } from '../../components/EmptyState';
import { FormField } from '../../components/FormField';
import { PageHeader } from '../../components/PageHeader';
import { Tabs } from '../../components/Tabs';
import {
  selectActiveUser,
  selectActiveWorkspace,
  selectScopedBranches,
  selectScopedMembers,
} from '../../data/selectors';
import type { WorkspaceMember } from '../../data/types';
import { useDemo } from '../../store/useDemo';

export function S36MembersPage() {
  const navigate = useNavigate();
  const state = useDemo();
  const user = selectActiveUser(state);
  const workspace = selectActiveWorkspace(state);
  const branches = selectScopedBranches(state);
  const members = selectScopedMembers(state);
  const inviteMember = useDemo((s) => s.inviteMember);
  const resendMemberInvite = useDemo((s) => s.resendMemberInvite);
  const revokeMemberOrInvite = useDemo((s) => s.revokeMemberOrInvite);

  const defaultBranch = branches[0]?.name ?? workspace.name;
  const [inviteOpen, setInviteOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('0937 882 190');
  const [roleInput, setRoleInput] = useState<'Quản lý cửa hàng' | 'Nhân viên ca'>(
    'Quản lý cửa hàng'
  );
  const [branchInput, setBranchInput] = useState(defaultBranch);
  const [phoneError, setPhoneError] = useState<string | undefined>();

  useEffect(() => {
    setBranchInput(branches[0]?.name ?? workspace.name);
  }, [workspace.id]);

  const [editMember, setEditMember] = useState<WorkspaceMember | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<WorkspaceMember | null>(null);

  if (!user.permissions.canAdminWorkspace) {
    return (
      <EmptyState
        kind="no-permission"
        eyebrow="PHÂN QUYỀN QUẢN TRỊ"
        title="Chỉ chủ cửa hàng mới có quyền quản trị"
        description="Vai trò hiện tại không có quyền quản lý thành viên và phân quyền cửa hàng."
        primaryAction={{ label: 'Về Hôm nay', onClick: () => navigate('/home') }}
      />
    );
  }

  const activeMembersCount = members.filter((m) => m.status === 'active').length;
  const pendingInvitesCount = members.filter((m) => m.status === 'pending').length;

  const handleSendInvite = () => {
    if (!phoneInput.trim()) {
      setPhoneError('Vui lòng nhập số điện thoại hoặc tài khoản Zalo');
      return;
    }
    setPhoneError(undefined);
    const shortBranch = branchInput.includes('Bình An') ? 'Bình An' : branchInput;
    inviteMember(phoneInput.trim(), phoneInput.trim(), roleInput, shortBranch);
    setInviteOpen(false);
  };

  const columns: DataTableColumn<WorkspaceMember>[] = [
    {
      key: 'name',
      header: 'Thành viên',
      render: (row) => (
        <div>
          <div className="font-medium text-ink">{row.name}</div>
          <div className="text-label text-ink-muted font-normal num">
            {row.status === 'pending' ? 'Lời mời' : row.phone}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      render: (row) => row.roleLabel,
    },
    {
      key: 'branch',
      header: 'Cửa hàng',
      render: (row) => row.branchLabel,
    },
    {
      key: 'finance',
      header: 'Tài chính',
      render: (row) => (row.canViewFinance ? 'Có' : 'Không'),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        if (row.status === 'active') {
          return (
            <Badge tone="brand" icon={<CheckCircle2 className="h-3 w-3" />}>
              Đang hoạt động
            </Badge>
          );
        }
        if (row.status === 'pending') {
          return (
            <Badge tone="warning" icon={<AlertTriangle className="h-3 w-3" />}>
              <span className="num">{row.expiresLabel ?? 'Chờ · hết hạn 10/12'}</span>
            </Badge>
          );
        }
        return <Badge tone="danger">Đã thu hồi</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (row) => {
        if (row.roleLabel === 'Chủ sở hữu') {
          return <span className="text-ink-muted">—</span>;
        }
        if (row.status === 'revoked') {
          return <span className="text-label text-ink-muted font-normal">Đã thu hồi</span>;
        }
        if (row.status === 'pending') {
          return (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => resendMemberInvite(row.id)}
                className="text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                Gửi lại
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(`/invite/${row.inviteId ?? 'inv-binh-an'}`)
                }
                className="text-ui font-medium text-brand hover:underline cursor-pointer"
              >
                Mở trang lời mời
              </button>
              <button
                type="button"
                onClick={() => setRevokeTarget(row)}
                className="text-ui font-medium text-danger hover:underline cursor-pointer"
              >
                Thu hồi
              </button>
            </div>
          );
        }
        if (row.name === 'Nguyễn Thị Mai') {
          return (
            <button
              type="button"
              onClick={() => setEditMember(row)}
              className="text-ui font-medium text-brand hover:underline cursor-pointer"
            >
              Sửa quyền
            </button>
          );
        }
        return (
          <button
            type="button"
            onClick={() => setRevokeTarget(row)}
            className="text-ui font-medium text-brand hover:underline cursor-pointer"
          >
            Thu hồi
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-auto">
          <Tabs
            value="members"
            onValueChange={(val) => {
              if (val === 'business') navigate('/settings/business');
            }}
            items={[
              { value: 'members', label: 'Thành viên và quyền' },
              { value: 'business', label: 'Cài đặt doanh nghiệp' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('/account/preferences')}
          className="text-ui font-medium text-brand hover:underline cursor-pointer"
        >
          Tùy chọn cá nhân của bạn
        </button>
      </div>

      <PageHeader
        title="Thành viên và quyền truy cập"
        subtitle={`${activeMembersCount} thành viên · ${pendingInvitesCount} lời mời đang chờ`}
        actions={
          <Button
            variant="primary"
            iconLeft={<UserPlus className="h-4 w-4" />}
            onClick={() => {
              setPhoneError(undefined);
              setInviteOpen(true);
            }}
          >
            Mời thành viên
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
        <DataTable
          columns={columns}
          rows={members}
          rowKey={(m) => m.id}
          emptyNode={
            <EmptyState
              kind="empty"
              title="Chưa có thành viên nào"
              description={`Mời quản lý hoặc nhân viên của ${workspace.name} cùng cộng tác trên nền tảng.`}
              primaryAction={{
                label: 'Mời thành viên',
                onClick: () => setInviteOpen(true),
              }}
            />
          }
        />

        {/* Right Permission Info Card */}
        <Card className="space-y-4">
          <div className="space-y-2.5">
            <h3 className="text-h3 text-ink">Quản lý cửa hàng có thể</h3>
            <ul className="space-y-2 text-ui text-ink list-none pl-0">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                <span>Tạo và gửi báo cáo ca</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                <span>Xem hàng sắp hết, sắp hết hạn</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                <span>Nhận việc được giao</span>
              </li>
            </ul>
          </div>

          <div className="border-t border-border pt-4 space-y-2.5">
            <h3 className="text-h3 text-ink">Không thấy</h3>
            <ul className="space-y-2 text-ui text-ink-muted list-none pl-0">
              <li className="flex items-start gap-2">
                <X className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
                <span>Lãi lỗ và giá vốn của cửa hàng</span>
              </li>
              <li className="flex items-start gap-2">
                <X className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
                <span>Dữ liệu cửa hàng khác</span>
              </li>
            </ul>
          </div>
        </Card>
      </div>

      {/* Invite Member Drawer */}
      <Drawer
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Mời thành viên"
        width={460}
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleSendInvite}>
              Gửi lời mời
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField
            label="Số điện thoại hoặc Zalo"
            htmlFor="invite-phone"
            required
            error={phoneError}
          >
            <input
              id="invite-phone"
              type="text"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0937 ••• 640"
              className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink num focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </FormField>

          <FormField
            label="Vai trò"
            htmlFor="invite-role"
            required
            hint="Tạo báo cáo ca, xem tồn kho, nhận việc được giao"
          >
            <select
              id="invite-role"
              value={roleInput}
              onChange={(e) =>
                setRoleInput(
                  e.target.value as 'Quản lý cửa hàng' | 'Nhân viên ca'
                )
              }
              className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              <option value="Quản lý cửa hàng">Quản lý cửa hàng</option>
              <option value="Nhân viên ca">Nhân viên ca</option>
            </select>
          </FormField>

          <FormField label="Cửa hàng" htmlFor="invite-branch" required>
            <select
              id="invite-branch"
              value={branchInput}
              onChange={(e) => setBranchInput(e.target.value)}
              className="h-11 w-full rounded-[8px] border border-border bg-surface px-3 text-ui text-ink focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {branches.length > 0 ? (
                branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))
              ) : (
                <option value={workspace.name}>{workspace.name}</option>
              )}
            </select>
          </FormField>

          <div className="flex items-center justify-between gap-3 py-1">
            <div>
              <div className="text-ui font-semibold text-ink">Xem tài chính</div>
              <div className="text-label text-ink-muted font-normal">
                Vai trò này không được xem tài chính
              </div>
            </div>
            <input
              type="checkbox"
              checked={false}
              disabled
              aria-label="Xem tài chính"
              className="h-5 w-5 rounded border-border accent-brand disabled:opacity-40"
            />
          </div>

          <div className="rounded-[10px] bg-subtle/80 border border-border/70 p-3.5 space-y-1">
            <div className="text-label text-ink-muted uppercase tracking-wide">
              NGƯỜI ĐƯỢC MỜI SẼ THẤY
            </div>
            <p className="text-ui text-ink">
              “{user.name} mời bạn vào {workspace.legalTitle} · {roleInput}”
            </p>
          </div>
        </div>
      </Drawer>

      {/* Edit Permission Dialog */}
      <Dialog
        open={Boolean(editMember)}
        onOpenChange={(open) => {
          if (!open) setEditMember(null);
        }}
        eyebrow="PHÂN QUYỀN THÀNH VIÊN"
        title={editMember?.name ?? ''}
        description={`Vai trò hiện tại: ${editMember?.roleLabel ?? ''} · Cửa hàng: ${editMember?.branchLabel ?? ''}. Thành viên này được tạo báo cáo ca, kiểm kho và nhận việc được giao; không xem lãi lỗ và giá vốn.`}
        maxWidth="sm"
        footer={
          <Button variant="primary" onClick={() => setEditMember(null)}>
            Đóng
          </Button>
        }
      />

      {/* Revoke Confirmation Dialog */}
      <Dialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        eyebrow="THU HỒI QUYỀN TRUY CẬP"
        title={`Thu hồi quyền của ${revokeTarget?.name ?? ''}?`}
        description={`Thành viên hoặc lời mời này sẽ không còn truy cập vào không gian làm việc ${workspace.legalTitle}. Lịch sử báo cáo trước đó vẫn được giữ nguyên.`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRevokeTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (revokeTarget) revokeMemberOrInvite(revokeTarget.id);
                setRevokeTarget(null);
              }}
            >
              Xác nhận thu hồi
            </Button>
          </>
        }
      />
    </div>
  );
}
