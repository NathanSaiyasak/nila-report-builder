"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { FullCutFillBodyEditor } from "@/components/full-cut-fill/FullCutFillBodyEditor";
import { FullCutFillSelectField } from "@/components/full-cut-fill/FullCutFillSelect";
import {
  FullCutFillFactsEditor,
  type FullCutFillDraftChange,
} from "@/components/full-cut-fill/FullCutFillFactsEditor";
import type { FullCutFillReportData } from "@/lib/full-cut-fill/types";
import { normalizeFullCutFillData } from "@/lib/full-cut-fill/normalize";
import {
  updateFullCutFillReport,
  updateReportStatus,
  type ReportStatus,
} from "@/lib/report-service";
import { getFullCutFillPreviewPath } from "@/lib/report-routes";

type EditorTab = "facts" | "body";
type ValidationIssue = {
  severity: "error" | "warning" | "info";
  tab: EditorTab;
  title: string;
  detail: string;
};

const lifecycleStatusOptions: Array<{ value: ReportStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready for review" },
  { value: "needs_review", label: "Needs review" },
  { value: "exported", label: "Exported" },
];

function historyStructuralSignature(data: FullCutFillReportData): string {
  return JSON.stringify({
    sections: data.sections.map((section) => ({
      id: section.id,
      visible: section.visible,
      order: section.order,
    })),
    components: data.components.map((component) => ({
      id: component.id,
      sectionId: component.sectionId,
      order: component.order,
      type: component.type,
      visible: component.visible,
      width: component.width,
    })),
  });
}

function buildValidationIssues(data: FullCutFillReportData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const project = data.facts.project;
  if (!project.reportTitle.trim()) {
    issues.push({
      severity: "error",
      tab: "facts",
      title: "ยังไม่ได้ระบุชื่อรายงาน",
      detail: "กรอกชื่อที่จะใช้บนหน้าปกและหัวกระดาษ",
    });
  }
  if (!project.projectName.trim()) {
    issues.push({
      severity: "error",
      tab: "facts",
      title: "ยังไม่ได้ระบุชื่อโครงการ",
      detail: "จำเป็นต้องมีชื่อโครงการสำหรับส่วนสรุปทางเทคนิค",
    });
  }
  if (!project.highwayNumber.trim()) {
    issues.push({
      severity: "warning",
      tab: "facts",
      title: "ยังไม่ได้ระบุหมายเลขทางหลวง",
      detail: "หน้าปกและหัวกระดาษจะแสดงเครื่องหมายแทนข้อมูล",
    });
  }
  if (data.facts.surveySegments.length === 0) {
    issues.push({
      severity: "warning",
      tab: "facts",
      title: "ยังไม่มีช่วงสำรวจ",
      detail: "ตาราง Station กราฟ และการจัดอันดับช่วงต้องใช้ข้อมูลสำรวจ",
    });
  }
  const hasStationCsv = data.facts.sourceDatasets.some(
    (dataset) =>
      dataset.category === "station_data" &&
      (dataset.status === "imported" || dataset.status === "reviewed"),
  );
  const stationRowCount = data.facts.surveySegments.reduce(
    (total, segment) => total + segment.stationSeries.length,
    0,
  );
  if (!hasStationCsv || stationRowCount === 0) {
    issues.push({
      severity: "error",
      tab: "facts",
      title: "ยังไม่ได้นำเข้า CSV Station",
      detail: "CSV Station เป็นข้อมูลบังคับสำหรับคำนวณปริมาณและยืนยันรายงาน",
    });
  }
  const hasVolume =
    data.facts.volumes.averageEndArea.cutM3 !== null ||
    data.facts.volumes.averageEndArea.fillM3 !== null ||
    data.facts.volumes.surfaceToSurface.cutM3 !== null ||
    data.facts.volumes.surfaceToSurface.fillM3 !== null;
  if (!hasVolume) {
    issues.push({
      severity: "warning",
      tab: "facts",
      title: "ยังไม่มีผลการคำนวณปริมาณดิน",
      detail: "KPI ดินตัด ดินถม และปริมาณสุทธิจะแสดงว่ายังไม่ระบุ",
    });
  }
  if (!data.sections.some((section) => section.visible)) {
    issues.push({
      severity: "error",
      tab: "body",
      title: "ไม่มีส่วนเนื้อหาที่แสดงผล",
      detail: "รายงาน A4 ต้องมีส่วนเนื้อหาที่เปิดใช้งานอย่างน้อยหนึ่งส่วน",
    });
  }
  if (!data.components.some((component) => component.visible)) {
    issues.push({
      severity: "warning",
      tab: "body",
      title: "ไม่มีคอมโพเนนต์ที่แสดงผล",
      detail: "เพิ่มหรือเปิดใช้งานคอมโพเนนต์ในตัวสร้างรายงาน",
    });
  }
  if (issues.length === 0) {
    issues.push({
      severity: "info",
      tab: "body",
      title: "โครงสร้างรายงานพร้อมใช้งาน",
      detail: "ไม่พบปัญหาข้อมูลหรือเค้าโครงที่ขัดขวางการส่งออก",
    });
  }
  return issues;
}

interface FullCutFillReportEditorProps {
  reportId: string;
  reportStatus: ReportStatus;
  data: FullCutFillReportData;
  onChange: FullCutFillDraftChange;
  onSaved?: (data: FullCutFillReportData) => void;
}

/**
 * Facts | Body tab shell.
 * Draft ownership stays with the edit page; this shell owns tab UI + save pipeline.
 */
export function FullCutFillReportEditor({
  reportId,
  reportStatus,
  data,
  onChange,
  onSaved,
}: FullCutFillReportEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("facts");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showValidation, setShowValidation] = useState(false);
  const [confirmFactsChangesOpen, setConfirmFactsChangesOpen] =
    useState(false);
  const [factsDirtySinceCanvas, setFactsDirtySinceCanvas] = useState(false);
  const [lifecycleStatus, setLifecycleStatus] =
    useState<ReportStatus>(reportStatus);
  const [statusSaving, setStatusSaving] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<
    "idle" | "pending" | "saving" | "saved" | "error"
  >("idle");
  const savingLockRef = useRef(false);
  const lastSavedRef = useRef(JSON.stringify(data));
  const currentDataRef = useRef(data);
  const undoStackRef = useRef<FullCutFillReportData[]>([]);
  const redoStackRef = useRef<FullCutFillReportData[]>([]);
  const lastUndoPushAtRef = useRef(0);
  const lastUndoStructuralSignatureRef = useRef(
    historyStructuralSignature(data),
  );

  const baseId = useId();
  const factsTabId = `${baseId}-tab-facts`;
  const bodyTabId = `${baseId}-tab-body`;
  const factsPanelId = `${baseId}-panel-facts`;
  const bodyPanelId = `${baseId}-panel-body`;
  const validationIssues = buildValidationIssues(data);
  const canvasInitialized = data.document.canvasInitialized;
  const visibleActiveTab: EditorTab =
    canvasInitialized || activeTab === "facts" ? activeTab : "facts";
  const saveStatus: ReportStatus =
    lifecycleStatus === "ready" || lifecycleStatus === "exported"
      ? "needs_review"
      : lifecycleStatus;
  const blockingCount = validationIssues.filter(
    (issue) => issue.severity === "error",
  ).length;

  function applyDraft(
    next:
      | FullCutFillReportData
      | ((prev: FullCutFillReportData) => FullCutFillReportData),
  ) {
    const current = currentDataRef.current;
    const resolved = typeof next === "function" ? next(current) : next;
    if (resolved === current) return;
    const now = Date.now();
    const currentStructuralSignature = historyStructuralSignature(current);
    const resolvedStructuralSignature = historyStructuralSignature(resolved);
    const structuralChange =
      currentStructuralSignature !== resolvedStructuralSignature;
    const shouldPushUndo =
      undoStackRef.current.length === 0 ||
      structuralChange ||
      now - lastUndoPushAtRef.current > 1200 ||
      currentStructuralSignature !== lastUndoStructuralSignatureRef.current;
    if (shouldPushUndo) {
      undoStackRef.current.push(current);
      if (undoStackRef.current.length > 100) undoStackRef.current.shift();
      lastUndoPushAtRef.current = now;
      lastUndoStructuralSignatureRef.current = resolvedStructuralSignature;
    }
    redoStackRef.current = [];
    currentDataRef.current = resolved;
    onChange(resolved);
    setAutosaveStatus("pending");
  }

  function applyFactsDraft(next: Parameters<FullCutFillDraftChange>[0]) {
    applyDraft(next);
    if (canvasInitialized) {
      setFactsDirtySinceCanvas(true);
    }
  }

  function requestTabChange(tab: EditorTab): boolean {
    if (tab === "body" && canvasInitialized && factsDirtySinceCanvas) {
      setConfirmFactsChangesOpen(true);
      return false;
    }
    setActiveTab(tab);
    return true;
  }

  function confirmFactsChangesAndOpenCanvas() {
    setFactsDirtySinceCanvas(false);
    setConfirmFactsChangesOpen(false);
    setActiveTab("body");
  }

  useEffect(() => {
    currentDataRef.current = data;
  }, [data]);

  useEffect(() => {
    function handleUndoRedo(event: globalThis.KeyboardEvent) {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLocaleLowerCase() !== "z"
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      const source = event.shiftKey
        ? redoStackRef.current
        : undoStackRef.current;
      const destination = event.shiftKey
        ? undoStackRef.current
        : redoStackRef.current;
      const snapshot = source.pop();
      if (!snapshot) return;

      event.preventDefault();
      destination.push(currentDataRef.current);
      currentDataRef.current = snapshot;
      lastUndoPushAtRef.current = 0;
      lastUndoStructuralSignatureRef.current =
        historyStructuralSignature(snapshot);
      onChange(snapshot);
      setAutosaveStatus("pending");
    }

    window.addEventListener("keydown", handleUndoRedo);
    return () => window.removeEventListener("keydown", handleUndoRedo);
  }, [onChange]);

  useEffect(() => {
    const serialized = JSON.stringify(data);
    if (serialized === lastSavedRef.current) return;

    const timer = window.setTimeout(() => {
      setAutosaveStatus("saving");
      const normalized = normalizeFullCutFillData(data);
      void updateFullCutFillReport(reportId, normalized, saveStatus)
        .then((ok) => {
          if (!ok) {
            setAutosaveStatus("error");
            return;
          }
          lastSavedRef.current = JSON.stringify(normalized);
          setAutosaveStatus("saved");
        })
        .catch(() => setAutosaveStatus("error"));
    }, 900);

    return () => window.clearTimeout(timer);
  }, [data, reportId, saveStatus]);

  async function handleSave() {
    if (savingLockRef.current) return;
    savingLockRef.current = true;
    setSaving(true);
    setAutosaveStatus("saving");
    setSaveError("");

    try {
      const normalized = normalizeFullCutFillData(data);
      const ok = await updateFullCutFillReport(reportId, normalized, saveStatus);
      if (!ok) {
        setSaveError(
          "ไม่สามารถบันทึกรายงาน Cut & Fill ได้ รายงานอาจไม่อยู่ในระบบหรือเป็นประเภทรายงานอื่น",
        );
        setAutosaveStatus("error");
        return;
      }
      onChange(normalized);
      lastSavedRef.current = JSON.stringify(normalized);
      setAutosaveStatus("saved");
      onSaved?.(normalized);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "ไม่สามารถบันทึกรายงานได้",
      );
      setAutosaveStatus("error");
    } finally {
      setSaving(false);
      savingLockRef.current = false;
    }
  }

  async function handleLifecycleStatusChange(status: ReportStatus) {
    if (statusSaving || status === lifecycleStatus) return;
    const previous = lifecycleStatus;
    setLifecycleStatus(status);
    setStatusSaving(true);
    setSaveError("");

    try {
      const ok = await updateReportStatus(reportId, status);
      if (!ok) {
        setLifecycleStatus(previous);
        setSaveError("ไม่สามารถอัปเดตสถานะรายงานได้");
      }
    } catch (error) {
      setLifecycleStatus(previous);
      setSaveError(
        error instanceof Error ? error.message : "ไม่สามารถอัปเดตสถานะรายงานได้",
      );
    } finally {
      setStatusSaving(false);
    }
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    tab: EditorTab,
  ) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const order: EditorTab[] = canvasInitialized ? ["facts", "body"] : ["facts"];
    const index = order.indexOf(tab);
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = order[(index + delta + order.length) % order.length];
    const changed = requestTabChange(next);
    if (!changed) return;
    const nextId = next === "facts" ? factsTabId : bodyTabId;
    requestAnimationFrame(() => {
      document.getElementById(nextId)?.focus();
    });
  }

  const projectTitle =
    data.facts.project.reportTitle.trim() || "Untitled Full Cut & Fill Report";
  const effectiveSaveStatus =
    saving || autosaveStatus === "saving"
      ? "saving"
      : autosaveStatus === "pending"
        ? "unsaved"
        : autosaveStatus === "error"
          ? "error"
          : "saved";
  const saveButtonLabel =
    effectiveSaveStatus === "saving"
      ? "กำลังบันทึก"
      : effectiveSaveStatus === "unsaved"
        ? "มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก กดเพื่อบันทึก"
        : effectiveSaveStatus === "error"
          ? "บันทึกไม่สำเร็จ กดเพื่อลองอีกครั้ง"
          : "บันทึกแล้ว กดเพื่อบันทึกอีกครั้ง";
  const navbarSaveControl = (
    <button
      type="button"
      onClick={() => void handleSave()}
      disabled={effectiveSaveStatus === "saving"}
      className={`flex h-9 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D7E3EE] bg-white transition hover:bg-[#F4F8FC] disabled:cursor-wait ${
        effectiveSaveStatus === "saved"
          ? "text-[#2599D8]"
          : effectiveSaveStatus === "error"
            ? "text-[#D9363E]"
            : effectiveSaveStatus === "unsaved"
              ? "text-[#D28A16]"
              : "text-[#219653]"
      }`}
      aria-label={saveButtonLabel}
      title={saveButtonLabel}
      aria-live="polite"
    >
      {effectiveSaveStatus === "saving" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
        >
          <path
            d="M7.25 18.25h9.25a4 4 0 0 0 .72-7.93A5.75 5.75 0 0 0 6.25 8.75v.2a4.7 4.7 0 0 0 1 9.3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 13a2.7 2.7 0 0 1 4.7-1.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="origin-center animate-spin"
          />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
        >
          <path
            d="M7.25 18.25h9.25a4 4 0 0 0 .72-7.93A5.75 5.75 0 0 0 6.25 8.75v.2a4.7 4.7 0 0 0 1 9.3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {effectiveSaveStatus === "saved" ? (
            <path
              d="m8.75 13.1 2.15 2.15 4.4-4.65"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : effectiveSaveStatus === "error" ? (
            <path
              d="M12 10.25v3.2M12 15.75h.01"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          ) : (
            <circle cx="12" cy="13" r="1.25" fill="currentColor" />
          )}
        </svg>
      )}
    </button>
  );
  const lifecycleStatusControl = (
    <FullCutFillSelectField
      value={lifecycleStatus}
      onChange={(event) =>
        void handleLifecycleStatusChange(event.target.value as ReportStatus)
      }
      disabled={statusSaving}
      aria-label="Status"
      className="fcf-lifecycle-status-select h-8 w-40 rounded-[5px] border border-white/35 bg-white px-3 text-[12px] font-bold text-[#0F5132] shadow-sm outline-none transition hover:bg-[#F5FFF8] focus:ring-2 focus:ring-white/40"
    >
      {lifecycleStatusOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </FullCutFillSelectField>
  );
  const canvasActions = (
    <button
      type="button"
      onClick={() => setShowValidation(true)}
      className={`fcf-canvas-toolbar-button flex h-[26px] items-center rounded-full border px-3 font-bold leading-none transition ${
        blockingCount
          ? "border-[#FCA5A5]/50 bg-[#7F1D1D]/75 text-[#FECACA] hover:bg-[#7F1D1D]"
          : "border-[#86D6A5]/40 bg-[#14532D]/75 text-[#BBF7D0] hover:bg-[#14532D]"
      }`}
    >
      ตรวจสอบ · {validationIssues.length}
    </button>
  );

  return (
    <div className="fcf-report-editor flex h-screen min-h-0 flex-col overflow-hidden bg-[#EEF2F7]">
      <header className="z-40 shrink-0 border-b border-[#1E3A5F] bg-[#0D2E52] px-3 py-2.5 text-white sm:px-5">
        <div className="mx-auto flex max-w-[1900px] flex-wrap items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-white/5 text-lg text-[#ABCDEB] ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
              aria-label="Go to dashboard"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
              >
                <path
                  d="M3.75 10.5 12 3.75l8.25 6.75v9a.75.75 0 0 1-.75.75h-5.25v-6h-4.5v6H4.5a.75.75 0 0 1-.75-.75v-9Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="max-w-56 truncate text-sm font-bold text-white">
                  {projectTitle}
                </p>
                <span className="rounded-[5px] bg-[#D4540A]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#F9C7A7] ring-1 ring-[#D4540A]/30">
                  {
                    lifecycleStatusOptions.find(
                      (option) => option.value === lifecycleStatus,
                    )?.label
                  }
                </span>
              </div>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
          <div
            role="tablist"
            aria-label="ส่วนแก้ไขรายงาน Cut & Fill"
            className="flex items-center gap-1 rounded-[5px] bg-white/10 p-1"
          >
            <button
              id={factsTabId}
              type="button"
              role="tab"
              aria-selected={visibleActiveTab === "facts"}
              aria-controls={factsPanelId}
              tabIndex={visibleActiveTab === "facts" ? 0 : -1}
              onClick={() => requestTabChange("facts")}
              onKeyDown={(e) => handleTabKeyDown(e, "facts")}
              className={
                visibleActiveTab === "facts"
                  ? "fcf-editor-workflow-tab flex h-8 items-center gap-1.5 rounded-[4px] bg-white px-2.5 font-bold text-[#1B4F8A]"
                  : "fcf-editor-workflow-tab flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 font-bold text-[#C7DBEF] hover:bg-white/10 hover:text-white"
              }
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF4FB] text-[10px] font-black text-[#1B4F8A]">
                1
              </span>
              ข้อมูลโครงการ
            </button>
            {canvasInitialized ? (
              <button
                id={bodyTabId}
                type="button"
                role="tab"
                aria-selected={visibleActiveTab === "body"}
                aria-controls={bodyPanelId}
                tabIndex={visibleActiveTab === "body" ? 0 : -1}
                onClick={() => requestTabChange("body")}
                onKeyDown={(e) => handleTabKeyDown(e, "body")}
                className={
                  visibleActiveTab === "body"
                    ? "fcf-editor-workflow-tab flex h-8 items-center gap-1.5 rounded-[4px] bg-white px-2.5 font-bold text-[#1B4F8A]"
                    : "fcf-editor-workflow-tab flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 font-bold text-[#C7DBEF] hover:bg-white/10 hover:text-white"
                }
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF4FB] text-[10px] font-black text-[#1B4F8A]">
                  2
                </span>
                ตัวสร้างรายงาน
              </button>
            ) : null}
          </div>
          {navbarSaveControl}
          {canvasInitialized ? (
            <Link
              href={getFullCutFillPreviewPath(reportId)}
              className="flex h-9 items-center rounded-lg bg-[#2A6BB5] px-4 text-xs font-bold text-white transition hover:bg-[#4A90D4]"
            >
              Preview A4 →
            </Link>
          ) : null}
          </div>
        </div>
      </header>

      <main
        className={`mx-auto min-h-0 w-full max-w-[1900px] flex-1 px-3 py-3 sm:px-5 ${
          visibleActiveTab === "facts" ? "overflow-auto" : "overflow-hidden"
        }`}
      >
        <div
          id={factsPanelId}
          role="tabpanel"
          aria-labelledby={factsTabId}
          hidden={visibleActiveTab !== "facts"}
        >
          <FullCutFillFactsEditor
            data={data}
            onChange={applyFactsDraft}
            onCanvasReady={() => {
              setFactsDirtySinceCanvas(false);
              setActiveTab("body");
            }}
            lifecycleStatusControl={lifecycleStatusControl}
          />
        </div>

        {canvasInitialized ? (
          <div
            id={bodyPanelId}
            role="tabpanel"
            aria-labelledby={bodyTabId}
            hidden={visibleActiveTab !== "body"}
            className="h-full min-h-0"
          >
            <FullCutFillBodyEditor
              data={data}
              onChange={applyDraft}
              canvasActions={canvasActions}
            />
          </div>
        ) : null}
      </main>

      {saveError ? (
        <p className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#7F1D1D] px-4 py-2 text-xs font-semibold text-white">
          {saveError}
        </p>
      ) : null}

      {confirmFactsChangesOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/35 px-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${baseId}-facts-change-title`}
            className="w-full max-w-md rounded-[8px] bg-white p-5 shadow-xl"
          >
            <h2
              id={`${baseId}-facts-change-title`}
              className="text-base font-bold text-[#172033]"
            >
              ยืนยันการเปลี่ยนข้อมูล
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              คุณแก้ไขข้อมูลหลังจากสร้าง Canvas แล้ว
              หากกลับไปตัวสร้างรายงาน ระบบจะใช้ข้อมูลล่าสุดสำหรับการตรวจสอบและการประมวลผลต่อไป
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmFactsChangesOpen(false)}
                className="rounded-[6px] border border-[#D7E3EE] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#334155] transition hover:bg-[#F8FAFC]"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmFactsChangesAndOpenCanvas}
                className="rounded-[6px] bg-[#00813C] px-3.5 py-1.5 text-sm font-bold text-white transition hover:bg-[#006D33]"
              >
                ยืนยันและไปต่อ
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showValidation ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/35">
          <button
            type="button"
            className="min-w-0 flex-1 cursor-default"
            onClick={() => setShowValidation(false)}
            aria-label="ปิดแผงตรวจสอบ"
          />
          <aside className="flex h-full w-full max-w-sm flex-col border-l border-[#E2E8F0] bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-normal text-[#2A6BB5]">
                  การควบคุมคุณภาพ
                </p>
                <h2 className="mt-1 text-base font-bold text-[#172033]">
                  ตรวจสอบความพร้อมของรายงาน
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowValidation(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-[#64748B] hover:bg-[#F1F5F9]"
                aria-label="ปิดการตรวจสอบ"
              >
                ×
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {validationIssues.map((issue) => (
                <button
                  key={`${issue.tab}-${issue.title}`}
                  type="button"
                  onClick={() => {
                    setActiveTab(issue.tab);
                    setShowValidation(false);
                  }}
                  className={`block w-full rounded-lg border p-3 text-left ${
                    issue.severity === "error"
                      ? "border-[#FECACA] bg-[#FEF2F2]"
                      : issue.severity === "warning"
                        ? "border-[#FDE68A] bg-[#FFFBEB]"
                        : "border-[#D1F0DF] bg-[#EDFAF3]"
                  }`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-[#334155]">
                      {issue.title}
                    </span>
                    <span className="rounded bg-white/70 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#64748B]">
                      {issue.tab === "facts" ? "ข้อมูลโครงการ" : "ตัวสร้างรายงาน"}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-[#64748B]">
                    {issue.detail}
                  </span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
