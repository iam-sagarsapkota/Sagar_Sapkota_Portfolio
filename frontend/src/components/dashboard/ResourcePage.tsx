import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { FaGripVertical, FaPen, FaPlus, FaTrash } from "react-icons/fa6";

import { adminListQuery, deleteRow, reorderRows, type Row, saveRow } from "../../api/admin";
import { ResourceForm } from "./ResourceForm";
import type { ResourceDef } from "./resources";

function SortableRow({
  row,
  def,
  onEdit,
  onDelete,
  onTogglePublish,
}: {
  row: Row;
  def: ResourceDef;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: row.id,
    disabled: !def.orderable,
  });
  const title = String(row[def.titleKey] || `Untitled ${def.singular}`);
  const subtitle = def.subtitleKey ? String(row[def.subtitleKey] ?? "") : "";
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`glass flex min-w-0 items-center gap-3 rounded-md p-3 ${isDragging ? "z-10 shadow-lg" : ""}`}
    >
      {def.orderable && (
        <button
          type="button"
          className="cursor-grab touch-none p-2 text-muted"
          aria-label={`Reorder ${title}`}
          {...attributes}
          {...listeners}
        >
          <FaGripVertical aria-hidden />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      </div>
      {def.publishable && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--c-accent)]"
            checked={Boolean(row.is_published)}
            onChange={onTogglePublish}
          />
          Published
        </label>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="p-2 hover:text-primary"
        aria-label={`Edit ${title}`}
      >
        <FaPen aria-hidden />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="p-2 hover:text-[#ff6b8b]"
        aria-label={`Delete ${title}`}
      >
        <FaTrash aria-hidden />
      </button>
    </li>
  );
}

export function ResourcePage({ def }: { def: ResourceDef }) {
  const qc = useQueryClient();
  const { data, isPending, isError } = useQuery(adminListQuery(def.key));
  // Optimistic order while a drag-and-drop save is in flight.
  const [localOrder, setLocalOrder] = useState<number[] | null>(null);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const rows = useMemo(() => {
    const list = data ?? [];
    if (!localOrder) return list;
    const pos = new Map(localOrder.map((id, i) => [id, i]));
    return [...list].sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
  }, [data, localOrder]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", def.key] });
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderRows(def.key, ids),
    onSettled: async () => {
      await invalidate();
      setLocalOrder(null);
    },
  });
  const toggle = useMutation({
    mutationFn: (r: Row) => saveRow(def.key, { is_published: !r.is_published }, r.id),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteRow(def.key, id),
    onSettled: invalidate,
  });

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      rows,
      rows.findIndex((r) => r.id === active.id),
      rows.findIndex((r) => r.id === over.id),
    );
    setLocalOrder(next.map((r) => r.id));
    reorder.mutate(next.map((r) => r.id));
  };

  if (editing) {
    const isNew = editing === "new";
    const initial = isNew
      ? Object.fromEntries(
          def.fields.map((f) => [
            f.name,
            f.type === "m2m" || f.type === "list"
              ? []
              : f.type === "boolean"
                ? false
                : f.type === "select"
                  ? f.options?.[0]?.value
                  : "",
          ]),
        )
      : editing;
    return (
      <section aria-labelledby="edit-title" className="max-w-3xl">
        <h1 id="edit-title" className="font-display text-3xl font-bold">
          {isNew ? `New ${def.singular}` : `Edit ${def.singular}`}
        </h1>
        <div className="mt-8">
          <ResourceForm
            key={isNew ? "new" : editing.id}
            fields={def.fields}
            initial={initial}
            submitLabel={isNew ? `Create ${def.singular}` : "Save changes"}
            onCancel={() => setEditing(null)}
            onSubmit={async (changes) => {
              await saveRow(def.key, changes, isNew ? undefined : editing.id);
              await invalidate();
              setEditing(null);
            }}
          />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="list-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 id="list-title" className="font-display text-3xl font-bold">
          {def.title}
        </h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          <FaPlus aria-hidden /> New {def.singular}
        </button>
      </div>
      {def.orderable && rows.length > 1 && (
        <p className="mt-2 text-sm text-muted">
          Drag the handle (or focus it and use the arrow keys) to change the order on the site.
        </p>
      )}
      {isError && (
        <p className="mt-6 field-error">This list could not be loaded. Refresh to try again.</p>
      )}
      {!isPending && rows.length === 0 && (
        <div className="glass mt-8 rounded-md p-8">
          <p className="font-medium">No {def.title.toLowerCase()} yet</p>
          <p className="mt-1 text-sm text-muted">
            Create the first {def.singular} and it will appear on the site once published.
          </p>
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
          <ul className="mt-6 grid gap-2">
            {rows.map((r) => (
              <SortableRow
                key={r.id}
                row={r}
                def={def}
                onEdit={() => setEditing(r)}
                onTogglePublish={() => toggle.mutate(r)}
                onDelete={() => {
                  if (window.confirm(`Delete this ${def.singular}? This can't be undone.`))
                    remove.mutate(r.id);
                }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </section>
  );
}
