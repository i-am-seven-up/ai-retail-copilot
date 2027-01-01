import React from 'react';
import { clsx } from 'clsx';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  widthClass?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  isRowSelectable?: (row: T) => boolean;
  emptyNode?: React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  isRowSelectable,
  emptyNode,
  className,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyNode) {
    return <>{emptyNode}</>;
  }

  return (
    <div
      className={clsx(
        'w-full overflow-x-auto rounded-[12px] border border-border bg-surface',
        className
      )}
    >
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-subtle/60">
            {selectable && (
              <th className="w-11 px-4 py-3 text-label text-ink-muted">
                <span className="sr-only">Chọn</span>
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.key}
                className={clsx(
                  'px-4 py-3 text-label text-ink-muted font-semibold whitespace-nowrap',
                  col.align === 'right' ? 'text-right' : 'text-left',
                  col.widthClass
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map((row) => {
            const id = rowKey(row);
            const selected = selectedIds.includes(id);
            const canSelect = isRowSelectable ? isRowSelectable(row) : true;
            const clickable = Boolean(onRowClick);

            return (
              <tr
                key={id}
                onClick={clickable ? () => onRowClick?.(row) : undefined}
                tabIndex={clickable ? 0 : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick?.(row);
                        }
                      }
                    : undefined
                }
                className={clsx(
                  'transition-colors',
                  clickable &&
                    'cursor-pointer hover:bg-brand-faint focus-visible:outline-none focus-visible:bg-brand-faint',
                  selected && 'bg-brand-faint/60'
                )}
              >
                {selectable && (
                  <td
                    className="px-4 py-3.5 align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Chọn dòng ${id}`}
                      checked={selected}
                      disabled={!canSelect}
                      onChange={() => onToggleSelect?.(id)}
                      className="h-4 w-4 rounded border-border text-brand accent-brand cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={clsx(
                      'px-4 py-3.5 text-ui text-ink align-middle',
                      col.align === 'right' ? 'text-right num' : 'text-left',
                      col.widthClass
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
