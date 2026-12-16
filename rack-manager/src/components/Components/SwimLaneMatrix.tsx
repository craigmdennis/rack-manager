import { Fragment, useState } from 'react';
import { useDroppable } from '@dnd-kit/react';
import type { Component, SystemStatus } from '../../types';
import { ComponentCard } from './ComponentCard';
import { getComponentTypeIcon } from './component-icons';
import { CloseIcon } from '../icons';

export interface LaneColumn {
  id: string;
  title: string;
  status?: SystemStatus;
}

interface Props {
  columns: LaneColumn[];
  rowTypes: string[];
  cells: Record<string, Record<string, Component[]>>;
  onSelectComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onAddAtCell: (colId: string, type: string) => void;
  onAddRowType: (type: string) => void;
  onRenameRowType: (oldType: string, newType: string) => void;
  /** Row types that can be deleted. The built-in rows cannot. */
  deletableTypes: string[];
  onDeleteRowType: (type: string) => void;
}

export function SwimLaneMatrix({
  columns,
  rowTypes,
  cells,
  onSelectComponent,
  onDuplicateComponent,
  onAddAtCell,
  onAddRowType,
  onRenameRowType,
  deletableTypes,
  onDeleteRowType,
}: Props) {
  const gridTemplateColumns = `max-content repeat(${columns.length}, minmax(160px, 1fr))`;

  return (
    <div className="flex-1 min-h-0 overflow-auto px-5 pb-5 pt-4">
      <div className="grid gap-x-1.5 gap-y-1 items-stretch" style={{ gridTemplateColumns }}>
        <div />
        {columns.map((col) => (
          <div
            key={col.id}
            className="flex items-center gap-2 px-2 pt-1 pb-2 border-b border-border-secondary sticky top-0 bg-bg-primary z-[1]"
          >
            <span className="text-sm font-semibold text-text-primary truncate">{col.title}</span>
            {col.status && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium shrink-0 ${statusClass(col.status)}`}
              >
                {col.status}
              </span>
            )}
          </div>
        ))}

        {rowTypes.map((type) => {
          const typeKey = type.toLowerCase();
          return (
            <Fragment key={type}>
              <RowTypeLabel
                type={type}
                existingTypes={rowTypes}
                onRename={(newType) => onRenameRowType(type, newType)}
                onDelete={deletableTypes.includes(type) ? () => onDeleteRowType(type) : undefined}
              />
              {columns.map((col) => (
                <LaneCell
                  key={`${col.id}::${typeKey}`}
                  colId={col.id}
                  type={type}
                  components={(cells[typeKey] && cells[typeKey][col.id]) || []}
                  onSelect={onSelectComponent}
                  onDuplicate={onDuplicateComponent}
                  onAdd={onAddAtCell}
                />
              ))}
            </Fragment>
          );
        })}

        <AddRowTypeRow
          columnCount={columns.length}
          existingTypes={rowTypes}
          onAdd={onAddRowType}
        />
      </div>
    </div>
  );
}

interface RowTypeLabelProps {
  type: string;
  existingTypes: string[];
  onRename: (newType: string) => void;
  onDelete?: () => void;
}

function RowTypeLabel({ type, existingTypes, onRename, onDelete }: RowTypeLabelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(type);

  function commit() {
    const trimmed = value.trim();
    setIsEditing(false);
    if (!trimmed || trimmed.toLowerCase() === type.toLowerCase()) {
      setValue(type);
      return;
    }
    const collides = existingTypes.some(
      (t) => t.toLowerCase() !== type.toLowerCase() && t.toLowerCase() === trimmed.toLowerCase(),
    );
    if (collides) {
      setValue(type);
      return;
    }
    onRename(trimmed);
  }

  if (isEditing) {
    return (
      <div className="flex items-center px-1 py-1">
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setValue(type);
              setIsEditing(false);
            }
          }}
          className="w-full text-[10px] uppercase tracking-wide bg-bg-secondary border border-accent rounded px-1.5 py-1 text-text-primary focus:outline-none"
          aria-label={`Rename ${type}`}
        />
      </div>
    );
  }

  return (
    <div className="group flex items-center">
    <button
      type="button"
      onDoubleClick={() => {
        setValue(type);
        setIsEditing(true);
      }}
      onClick={(e) => {
        if (e.detail === 0) {
          setValue(type);
          setIsEditing(true);
        }
      }}
      className="flex items-center gap-1.5 px-2 py-1.5 text-text-muted hover:text-text-primary transition-colors text-left"
      title="Double-click to rename"
    >
      <span className="shrink-0">{getComponentTypeIcon(type)}</span>
      <span className="text-[10px] uppercase tracking-wide whitespace-nowrap">{type}</span>
    </button>
    {onDelete && (
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${type} row`}
        title="Delete row"
        className="rounded p-0.5 text-text-faint opacity-0 transition-opacity hover:text-status-red-text focus-visible:opacity-100 group-hover:opacity-100"
      >
        <CloseIcon size={12} />
      </button>
    )}
    </div>
  );
}

interface AddRowTypeRowProps {
  columnCount: number;
  existingTypes: string[];
  onAdd: (type: string) => void;
}

function AddRowTypeRow({ columnCount, existingTypes, onAdd }: AddRowTypeRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState('');

  function commit() {
    const trimmed = value.trim();
    if (!trimmed) {
      setIsEditing(false);
      setValue('');
      return;
    }
    const duplicate = existingTypes.some((t) => t.toLowerCase() === trimmed.toLowerCase());
    if (!duplicate) onAdd(trimmed);
    setValue('');
    setIsEditing(false);
  }

  return (
    <>
      <div className="flex items-center px-2 py-1.5">
        {isEditing ? (
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setValue('');
                setIsEditing(false);
              }
            }}
            placeholder="Section name"
            className="w-full text-[10px] uppercase tracking-wide bg-bg-secondary border border-accent rounded px-1.5 py-1 text-text-primary focus:outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-text-faint hover:text-accent transition-colors"
          >
            <span className="shrink-0 text-sm leading-none">+</span>
            <span className="whitespace-nowrap">Add section</span>
          </button>
        )}
      </div>
      {Array.from({ length: columnCount }).map((_, i) => (
        <div key={i} />
      ))}
    </>
  );
}

interface LaneCellProps {
  colId: string;
  type: string;
  components: Component[];
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onAdd: (colId: string, type: string) => void;
}

function LaneCell({ colId, type, components, onSelect, onDuplicate, onAdd }: LaneCellProps) {
  const typeKey = type.toLowerCase();
  const { ref, isDropTarget } = useDroppable({
    id: `cell::${colId}::${typeKey}`,
    type: 'cell',
  });

  const isEmpty = components.length === 0;

  return (
    <div ref={ref} className="min-h-[44px] flex flex-col">
      <div
        className={`rounded-md p-1 flex flex-col gap-1 transition-colors ${
          isEmpty
            ? ''
            : isDropTarget
              ? 'bg-accent/10'
              : 'bg-bg-secondary/40'
        }`}
      >
        {components.map((comp) => (
          <ComponentCard
            key={comp.id}
            component={comp}
            onClick={() => onSelect(comp.id)}
            onDuplicate={() => onDuplicate(comp.id)}
          />
        ))}
        {isEmpty && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => onAdd(colId, type)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAdd(colId, type);
              }
            }}
            aria-label={`Add ${type}`}
            className={`relative flex items-center gap-1.5 px-2 py-1.5 border rounded-md transition-colors ${
              isDropTarget
                ? 'border-accent bg-accent/5 text-accent cursor-default'
                : 'border-dashed border-border-dashed text-text-faint cursor-pointer hover:text-accent hover:border-accent hover:border-solid'
            }`}
          >
            <div className="flex-1 min-w-0 invisible" aria-hidden="true">
              <div className="text-[11px] font-medium leading-tight">{'\u00A0'}</div>
              <div className="text-[10px] leading-tight">{'\u00A0'}</div>
            </div>
            <div className="shrink-0 w-4 h-4 invisible" aria-hidden="true" />
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-medium">
              + Add
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function statusClass(status: SystemStatus): string {
  return status === 'active'
    ? 'bg-status-green-bg text-status-green-text'
    : status === 'planning'
      ? 'bg-status-amber-bg text-status-amber-text'
      : status === 'retired'
        ? 'bg-status-grey-bg text-status-grey-text'
        : '';
}
