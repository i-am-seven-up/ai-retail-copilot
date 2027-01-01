import { useState } from 'react';
import { useNavigate } from 'react-router';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { clsx } from 'clsx';
import { QA_FAULTS, ROLE_ORDER } from '../data/constants';
import { selectActiveUser } from '../data/selectors';
import { useDemo } from '../store/useDemo';
import { Dialog } from '../components/Dialog';
import { Button } from '../components/Button';

export function DemoToolbar() {
  const navigate = useNavigate();
  const state = useDemo();
  const activeUser = selectActiveUser(state);
  const switchRole = useDemo((s) => s.switchRole);
  const resetDemo = useDemo((s) => s.resetDemo);
  const toggleQaFault = useDemo((s) => s.toggleQaFault);

  const [collapsed, setCollapsed] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [faultMenuOpen, setFaultMenuOpen] = useState(false);

  const handleConfirmReset = () => {
    resetDemo();
    setConfirmResetOpen(false);
    navigate('/home');
  };

  return (
    <>
      <div
        data-testid="demo-toolbar"
        className="fixed bottom-3 right-3 z-40 flex items-center gap-1.5 rounded-full border border-sidebar/20 bg-sidebar px-2.5 py-1.5 text-white shadow-lg"
      >
        {!collapsed && (
          <>
            {/* Đổi vai trò */}
            <DropdownMenuPrimitive.Root>
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[12px] font-medium text-white cursor-pointer transition-colors"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Đổi vai trò: {activeUser.name}</span>
                  <ChevronDown className="h-3 w-3 opacity-80" />
                </button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content
                  side="top"
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[230px] rounded-[10px] border border-border bg-surface p-1.5 shadow-xl focus:outline-none"
                >
                  {ROLE_ORDER.map((roleId) => {
                    const p = state.personas.find((x) => x.id === roleId);
                    if (!p) return null;
                    const active = p.id === activeUser.id;
                    return (
                      <DropdownMenuPrimitive.Item
                        key={p.id}
                        onSelect={() => switchRole(p.id)}
                        className={clsx(
                          'flex items-center justify-between gap-3 rounded-[6px] px-3 py-2 text-ui cursor-pointer select-none focus:outline-none',
                          active
                            ? 'bg-brand-tint text-brand font-semibold'
                            : 'text-ink hover:bg-brand-faint focus:bg-brand-faint'
                        )}
                      >
                        <div>
                          <div>{p.name}</div>
                          <div className="text-[11px] text-ink-muted font-normal">
                            {p.roleLabel}
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 text-brand shrink-0" />}
                      </DropdownMenuPrimitive.Item>
                    );
                  })}
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>

            {/* Thử tình huống */}
            <DropdownMenuPrimitive.Root
              open={faultMenuOpen}
              onOpenChange={setFaultMenuOpen}
            >
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[12px] font-medium text-white cursor-pointer transition-colors"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>
                    Thử tình huống
                    {state.activeQaFaults.length > 0
                      ? ` (${state.activeQaFaults.length})`
                      : ''}
                  </span>
                </button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content
                  side="top"
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[290px] rounded-[10px] border border-border bg-surface p-1.5 shadow-xl focus:outline-none"
                >
                  {QA_FAULTS.map((fault) => {
                    const active = state.activeQaFaults.includes(fault.id);
                    return (
                      <DropdownMenuPrimitive.Item
                        key={fault.id}
                        onSelect={(e) => {
                          if (fault.id === 'session_expired') {
                            setFaultMenuOpen(false);
                          } else {
                            e.preventDefault();
                          }
                          toggleQaFault(fault.id);
                        }}
                        className={clsx(
                          'flex items-start justify-between gap-2.5 rounded-[6px] px-3 py-2 text-ui cursor-pointer select-none focus:outline-none',
                          active
                            ? 'bg-warn-bg text-warn-ink'
                            : 'text-ink hover:bg-brand-faint focus:bg-brand-faint'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-medium">{fault.label}</div>
                          <div className="text-[11px] text-ink-muted">
                            {fault.description}
                          </div>
                        </div>
                        <span
                          className={clsx(
                            'mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0',
                            active
                              ? 'bg-brand border-brand text-white'
                              : 'border-border bg-surface'
                          )}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                      </DropdownMenuPrimitive.Item>
                    );
                  })}
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>

            {/* Đặt lại demo */}
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[12px] font-medium text-white cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Đặt lại demo</span>
            </button>
          </>
        )}

        <button
          type="button"
          aria-label={collapsed ? 'Mở thanh công cụ demo' : 'Thu gọn thanh công cụ demo'}
          onClick={() => setCollapsed((v) => !v)}
          className="inline-flex items-center justify-center h-6 w-6 rounded-full hover:bg-white/15 cursor-pointer"
        >
          {collapsed ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <Dialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        eyebrow="THANH CÔNG CỤ DEMO"
        title="Đặt lại toàn bộ dữ liệu demo?"
        description="Thao tác này sẽ xóa các thay đổi bạn đã lưu trong trình duyệt, khôi phục toàn bộ dữ liệu mẫu ban đầu và đưa bạn về trang Hôm nay."
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmResetOpen(false)}
            >
              Hủy
            </Button>
            <Button variant="danger" onClick={handleConfirmReset}>
              Xác nhận đặt lại
            </Button>
          </>
        }
      />
    </>
  );
}
