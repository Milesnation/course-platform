"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type {
  AdminLessonDetail,
  AdminSectionDetail,
} from "@/lib/admin-courses";
import { cn } from "@/lib/utils";

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface SortableLessonRowProps {
  lesson: AdminLessonDetail;
  sectionId: string;
  index: number;
  total: number;
  active: boolean;
  onSelect: (lessonId: string) => void;
  onMove: (sectionId: string, index: number, delta: -1 | 1) => void;
  onDelete: (sectionId: string, lesson: AdminLessonDetail) => void;
}

function SortableLessonRow({
  lesson,
  sectionId,
  index,
  total,
  active,
  onSelect,
  onMove,
  onDelete,
}: SortableLessonRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `lesson:${lesson.id}` });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors",
        active
          ? "border-border-strong bg-primary/14 text-foreground"
          : "border-transparent bg-card/70 text-muted-foreground hover:text-foreground"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag lesson ${lesson.title}`}
          className="cursor-grab rounded p-0.5 text-muted-foreground/70 hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-3.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelect(lesson.id)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
        >
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              lesson.videoStatus === "ready"
                ? "bg-success"
                : lesson.videoStatus === "processing"
                  ? "bg-warning"
                  : "bg-muted-foreground/40"
            )}
            title={`Video: ${lesson.videoStatus}`}
          />
          <span className="truncate font-medium">{lesson.title}</span>
          {lesson.isFreePreview && (
            <Badge variant="preview" className="px-1.5 py-0 text-[9px]">
              Free
            </Badge>
          )}
        </button>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <span className="mr-1 font-mono text-[10px] tabular-nums text-muted-foreground">
          {formatDuration(lesson.videoDurationSeconds)}
        </span>
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMove(sectionId, index, -1)}
          className="rounded p-1 hover:bg-secondary disabled:opacity-30 cursor-pointer"
          aria-label="Move lesson up"
        >
          <ArrowUp className="size-3" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={() => onMove(sectionId, index, 1)}
          className="rounded p-1 hover:bg-secondary disabled:opacity-30 cursor-pointer"
          aria-label="Move lesson down"
        >
          <ArrowDown className="size-3" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(sectionId, lesson)}
          className="rounded p-1 text-destructive/80 hover:bg-secondary cursor-pointer"
          aria-label="Delete lesson"
        >
          <Trash2 className="size-3" />
        </button>
      </div>
    </div>
  );
}

interface SortableSectionCardProps {
  section: AdminSectionDetail;
  secIdx: number;
  totalSections: number;
  selectedLessonId: string | null;
  editingSectionId: string | null;
  sectionTitleDraft: string;
  busyCurriculum: boolean;
  onStartEditSection: (section: AdminSectionDetail) => void;
  onChangeSectionDraft: (value: string) => void;
  onSaveSectionTitle: (sectionId: string) => void;
  onCancelEditSection: () => void;
  onMoveSection: (index: number, delta: -1 | 1) => void;
  onDeleteSection: (section: AdminSectionDetail) => void;
  onSelectLesson: (lessonId: string) => void;
  onMoveLesson: (sectionId: string, index: number, delta: -1 | 1) => void;
  onReorderLessons: (sectionId: string, lessonIds: string[]) => void;
  onDeleteLesson: (sectionId: string, lesson: AdminLessonDetail) => void;
  onAddLesson: (sectionId: string) => void;
}

function SortableSectionCard({
  section,
  secIdx,
  totalSections,
  selectedLessonId,
  editingSectionId,
  sectionTitleDraft,
  busyCurriculum,
  onStartEditSection,
  onChangeSectionDraft,
  onSaveSectionTitle,
  onCancelEditSection,
  onMoveSection,
  onDeleteSection,
  onSelectLesson,
  onMoveLesson,
  onReorderLessons,
  onDeleteLesson,
  onAddLesson,
}: SortableSectionCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `section:${section.id}` });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const handleLessonDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id).replace(/^lesson:/, "");
    const overId = String(over.id).replace(/^lesson:/, "");
    const oldIndex = section.lessons.findIndex((l) => l.id === activeId);
    const newIndex = section.lessons.findIndex((l) => l.id === overId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

    const reordered = arrayMove(section.lessons, oldIndex, newIndex);
    onReorderLessons(
      section.id,
      reordered.map((l) => l.id)
    );
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-border bg-background/50 p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Drag section ${section.title}`}
            className="cursor-grab rounded p-0.5 text-muted-foreground hover:text-foreground active:cursor-grabbing"
          >
            <GripVertical className="size-3.5 shrink-0" />
          </button>

          {editingSectionId === section.id ? (
            <input
              type="text"
              autoFocus
              aria-label="Section title"
              value={sectionTitleDraft}
              onChange={(e) => onChangeSectionDraft(e.target.value)}
              onBlur={() => onSaveSectionTitle(section.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onSaveSectionTitle(section.id);
                } else if (e.key === "Escape") {
                  onCancelEditSection();
                }
              }}
              className="h-7 w-full rounded-md border border-border-strong bg-background px-2 text-xs font-semibold text-foreground focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => onStartEditSection(section)}
              title="Click to rename section"
              className="truncate text-left text-xs font-semibold text-foreground hover:text-primary cursor-pointer"
            >
              {section.title}
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={secIdx === 0}
            onClick={() => onMoveSection(secIdx, -1)}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30 cursor-pointer"
            aria-label="Move section up"
          >
            <ArrowUp className="size-3" />
          </button>
          <button
            type="button"
            disabled={secIdx === totalSections - 1}
            onClick={() => onMoveSection(secIdx, 1)}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-30 cursor-pointer"
            aria-label="Move section down"
          >
            <ArrowDown className="size-3" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteSection(section)}
            className="rounded p-1 text-destructive/80 hover:bg-secondary cursor-pointer"
            aria-label="Delete section"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 space-y-1.5">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleLessonDragEnd}
        >
          <SortableContext
            items={section.lessons.map((l) => `lesson:${l.id}`)}
            strategy={verticalListSortingStrategy}
          >
            {section.lessons.map((lesson, lIdx) => (
              <SortableLessonRow
                key={lesson.id}
                lesson={lesson}
                sectionId={section.id}
                index={lIdx}
                total={section.lessons.length}
                active={lesson.id === selectedLessonId}
                onSelect={onSelectLesson}
                onMove={onMoveLesson}
                onDelete={onDeleteLesson}
              />
            ))}
          </SortableContext>
        </DndContext>

        <button
          type="button"
          disabled={busyCurriculum}
          onClick={() => onAddLesson(section.id)}
          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-1.5 text-[11px] font-medium text-primary transition-colors hover:border-border-strong hover:bg-secondary/50 cursor-pointer"
        >
          <Plus className="size-3" />
          Add lesson
        </button>
      </div>
    </div>
  );
}

export interface SortableCurriculumTreeProps {
  sections: AdminSectionDetail[];
  selectedLessonId: string | null;
  editingSectionId: string | null;
  sectionTitleDraft: string;
  busyCurriculum: boolean;
  onStartEditSection: (section: AdminSectionDetail) => void;
  onChangeSectionDraft: (value: string) => void;
  onSaveSectionTitle: (sectionId: string) => void;
  onCancelEditSection: () => void;
  onMoveSection: (index: number, delta: -1 | 1) => void;
  onReorderSections: (sectionIds: string[]) => void;
  onDeleteSection: (section: AdminSectionDetail) => void;
  onSelectLesson: (lessonId: string) => void;
  onMoveLesson: (sectionId: string, index: number, delta: -1 | 1) => void;
  onReorderLessons: (sectionId: string, lessonIds: string[]) => void;
  onDeleteLesson: (sectionId: string, lesson: AdminLessonDetail) => void;
  onAddLesson: (sectionId: string) => void;
}

export function SortableCurriculumTree(props: SortableCurriculumTreeProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleSectionDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id).replace(/^section:/, "");
    const overId = String(over.id).replace(/^section:/, "");
    const oldIndex = props.sections.findIndex((s) => s.id === activeId);
    const newIndex = props.sections.findIndex((s) => s.id === overId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

    const reordered = arrayMove(props.sections, oldIndex, newIndex);
    props.onReorderSections(reordered.map((s) => s.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleSectionDragEnd}
    >
      <SortableContext
        items={props.sections.map((s) => `section:${s.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-4">
          {props.sections.map((section, secIdx) => (
            <SortableSectionCard
              key={section.id}
              section={section}
              secIdx={secIdx}
              totalSections={props.sections.length}
              selectedLessonId={props.selectedLessonId}
              editingSectionId={props.editingSectionId}
              sectionTitleDraft={props.sectionTitleDraft}
              busyCurriculum={props.busyCurriculum}
              onStartEditSection={props.onStartEditSection}
              onChangeSectionDraft={props.onChangeSectionDraft}
              onSaveSectionTitle={props.onSaveSectionTitle}
              onCancelEditSection={props.onCancelEditSection}
              onMoveSection={props.onMoveSection}
              onDeleteSection={props.onDeleteSection}
              onSelectLesson={props.onSelectLesson}
              onMoveLesson={props.onMoveLesson}
              onReorderLessons={props.onReorderLessons}
              onDeleteLesson={props.onDeleteLesson}
              onAddLesson={props.onAddLesson}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
