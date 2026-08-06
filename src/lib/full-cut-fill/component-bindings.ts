import type {
  BoqSummaryView,
  ComponentFactBinding,
  FactOverrideValue,
  FullCutFillComponent,
  FullCutFillComponentType,
  FullCutFillFacts,
  RankedIntervalMetric,
  TruckTripVolumeMethod,
  VolumeSummaryMethods,
  VolumeSummaryMetric,
} from "./types";

export interface FactBindingPreset {
  id: string;
  label: string;
  description: string;
}

const FACT_COMPONENT_TYPES = new Set<FullCutFillComponentType>([
  "project_summary",
  "volume_summary",
  "mass_balance_summary",
  "earthwork_movement_flow",
  "earthwork_balance_overview",
  "boq_summary",
  "data_table",
  "station_table",
  "interval_volume_chart",
  "ranked_interval_list",
  "haul_plan_table",
  "truck_trip_table",
  "truck_type_comparison",
  "segmented_timeline",
  "stat_card_group",
]);

export function componentSupportsFactsBinding(
  type: FullCutFillComponentType,
): boolean {
  return FACT_COMPONENT_TYPES.has(type);
}

export function createComponentFactBinding(
  presetId: string,
  overrides: Record<string, FactOverrideValue> = {},
): ComponentFactBinding {
  return {
    presetId,
    mode: Object.keys(overrides).length > 0 ? "customized" : "linked",
    overrides,
  };
}

export function normalizeComponentFactBinding(
  value: unknown,
  fallbackPresetId: string,
): ComponentFactBinding {
  const raw =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const overridesRaw =
    raw.overrides && typeof raw.overrides === "object"
      ? (raw.overrides as Record<string, unknown>)
      : {};
  const overrides: Record<string, FactOverrideValue> = {};
  for (const [key, item] of Object.entries(overridesRaw)) {
    if (
      typeof item === "string" ||
      typeof item === "number" ||
      typeof item === "boolean" ||
      item === null
    ) {
      overrides[key] = item;
    }
  }
  const isManualPreset = fallbackPresetId.endsWith(".manual");
  const requestedMode =
    raw.mode === "manual" && isManualPreset
      ? "manual"
      : raw.mode === "customized"
        ? "customized"
      : isManualPreset
        ? "manual"
        : "linked";
  return {
    presetId:
      typeof raw.presetId === "string" && raw.presetId.trim()
        ? raw.presetId
        : fallbackPresetId,
    mode:
      requestedMode === "manual"
        ? "manual"
        : Object.keys(overrides).length > 0
          ? "customized"
          : "linked",
    overrides,
  };
}

export function inferFactPresetId(
  type: FullCutFillComponentType,
  content: Record<string, unknown>,
): string {
  switch (type) {
    case "project_summary":
      return `project.${String(content.variant || "project_overview")}`;
    case "volume_summary":
      return `volume.${String(content.methods || "both")}.${String(content.metric || "all")}`;
    case "mass_balance_summary":
      return "mass_balance.summary";
    case "earthwork_movement_flow":
      return "earthwork.movement_flow";
    case "earthwork_balance_overview":
      return "earthwork.balance_overview";
    case "boq_summary":
      return `boq.${String(content.view || "both")}`;
    case "data_table": {
      if (content.methodologyVariant === "reference_volume") {
        return "table.reference_volume_methodology";
      }
      if (content.methodologyVariant === "setup") {
        return "table.survey_setup";
      }
      return "table.manual";
    }
    case "station_table":
      return `stations.${String(content.segmentId || "")}`;
    case "interval_volume_chart":
      return `chart.${String(content.segmentId || "")}`;
    case "ranked_interval_list":
      return `ranked.${String(content.metric || "cut")}`;
    case "haul_plan_table":
      return `haul_plan.${String(content.segmentId || "")}`;
    case "truck_trip_table":
    case "truck_type_comparison":
      return `trips.${String(content.volumeMethod || "surface_to_surface")}`;
    case "segmented_timeline":
      return `timeline.${String(content.segmentId || "")}`;
    case "stat_card_group": {
      const cards = Array.isArray(content.cards) ? content.cards : [];
      const hasEarthworkDistributionCards = ["ดินตัด", "ดินถม"].every((label) =>
        cards.some(
          (card) =>
            typeof card === "object" &&
            card !== null &&
            "label" in card &&
            card.label === label,
        ),
      );
      if (hasEarthworkDistributionCards) {
        return "kpi.earthwork_distribution";
      }
      const hasMassBalanceCards = [
        "ปริมาณดินขุด",
        "ความต้องการดินถม",
        "สมดุลดินสุทธิ",
      ].every((label) =>
        cards.some(
          (card) =>
            typeof card === "object" &&
            card !== null &&
            "label" in card &&
            card.label === label,
        ),
      );
      if (hasMassBalanceCards) {
        return "kpi.mass_balance";
      }
      const hasHighestCutFillCards = [
        "ช่วงดินตัดสูงสุด",
        "ช่วงดินถมสูงสุด",
      ].every((label) =>
        cards.some(
          (card) =>
            typeof card === "object" &&
            card !== null &&
            "label" in card &&
            card.label === label,
        ),
      );
      if (hasHighestCutFillCards) {
        return "kpi.highest_cut_fill";
      }
      return "kpi.manual";
    }
    default:
      return "";
  }
}

export function getFactBindingPresets(
  component: FullCutFillComponent,
  facts: FullCutFillFacts,
): FactBindingPreset[] {
  switch (component.type) {
    case "project_summary":
      return [
        {
          id: "project.project_overview",
          label: "ภาพรวมโครงการ",
          description: "ข้อมูลโครงการ ระยะทาง จุดเริ่มต้น–สิ้นสุด และหมายเหตุ",
        },
        {
          id: "project.survey_scope",
          label: "ขอบเขตการสำรวจ",
          description: "ช่วงสำรวจ พิกัด และข้อจำกัดการบิน",
        },
        {
          id: "project.earthwork_distribution",
          label: "การกระจายงานดิน",
          description: "แนวโครงการและสรุปการกระจายดินตัด–ดินถม",
        },
      ];
    case "volume_summary": {
      const methods: Array<[VolumeSummaryMethods, string]> = [
        ["average_end_area", "Average End Area"],
        ["surface_to_surface", "Surface to Surface"],
        ["both", "ทั้งสองวิธี"],
        ["boq_lidar_comparison", "เปรียบเทียบ LiDAR กับ BOQ"],
      ];
      const metrics: Array<[VolumeSummaryMetric, string]> = [
        ["all", "ตัด ถม และสุทธิ"],
        ["cut_fill", "ตัด และถม"],
        ["cut", "ดินตัด"],
        ["fill", "ดินถม"],
        ["net", "ปริมาณสุทธิ"],
      ];
      return methods.flatMap(([method, methodLabel]) =>
        method === "boq_lidar_comparison"
          ? [
              {
                id: "volume.boq_lidar_comparison.all",
                label: methodLabel,
                description:
                  "สรุปปริมาณดินตัดและดินถมจาก LiDAR เทียบกับ BOQ",
              },
            ]
          : metrics.map(([metric, metricLabel]) => ({
              id: `volume.${method}.${metric}`,
              label:
                method === "both" && metric === "cut_fill"
                  ? "ทั้งสองวิธี ตัด ถม"
                  : `${methodLabel} ${metricLabel}`,
              description: "ค่าปริมาตรที่คำนวณและจัดเก็บใน Facts",
            })),
      );
    }
    case "mass_balance_summary":
      return [
        {
          id: "mass_balance.summary",
          label: "สรุปการกระจายงานดิน",
          description:
            "ตัด ถม และสุทธิจาก Average End Area พร้อมข้อความหัวเรื่องที่แก้ไขได้",
        },
      ];
    case "earthwork_movement_flow":
      return [
        {
          id: "earthwork.movement_flow",
          label: "เส้นทางการเคลื่อนย้ายงานดิน",
          description:
            "แหล่งดินตัด การเคลื่อนย้ายภายในโครงการ และพื้นที่รับดินถมจาก Average End Area",
        },
      ];
    case "earthwork_balance_overview":
      return [
        {
          id: "earthwork.balance_overview",
          label: "ภาพรวมสมดุลมวลดิน",
          description:
            "สรุปดินตัดรวม ดินถมรวม อัตราส่วน และดินส่วนเกินจาก Average End Area",
        },
      ];
    case "boq_summary": {
      const views: Array<[BoqSummaryView, string, string]> = [
        ["both", "เปรียบเทียบดินตัดและดินถม", "แสดงค่าจาก LiDAR และ BOQ ทั้งสองประเภท"],
        ["cut", "เปรียบเทียบดินตัด", "แสดงเฉพาะข้อมูลดินตัด"],
        ["fill", "เปรียบเทียบดินถม", "แสดงเฉพาะข้อมูลดินถม"],
        ["difference", "ผลต่างจาก BOQ", "เน้นค่าผลต่างของดินตัดและดินถม"],
        ["variance", "เปอร์เซ็นต์ความคลาดเคลื่อน", "เน้น Variance เทียบกับ BOQ"],
      ];
      return views.map(([view, label, description]) => ({
        id: `boq.${view}`,
        label,
        description,
      }));
    }
    case "data_table":
      return [
        {
          id: "table.manual",
          label: "Custom table",
          description: "Manual rows, columns, and table values",
        },
        {
          id: "table.survey_setup",
          label: "Calculation methodology setup",
          description:
            "Existing and reference surfaces, software, methods, AEA interval, and units from Facts",
        },
        {
          id: "table.reference_volume_methodology",
          label: "Calculation methodology reference volume",
          description:
            "Reference volume, material, truck capacity, and loading assumptions from Facts",
        },
        {
          id: "table.calculation_summary",
          label: "Calculation summary",
          description: "Cut, fill, and net volume summary table",
        },
        {
          id: "table.segment_volume_summary",
          label: "Segment volume summary",
          description: "Average End Area cut, fill, and net volumes by project segment",
        },
        {
          id: "table.segment_summary",
          label: "Detailed volume table",
          description: "Surface areas and cut, fill, and net totals by project segment",
        },
        {
          id: "table.method_comparison",
          label: "Method comparison",
          description: "Surface-to-Surface and Average End Area comparison",
        },
        {
          id: "table.classification_table",
          label: "Cut / fill classification",
          description: "Station classification table",
        },
        {
          id: "table.quality_summary",
          label: "Quality summary",
          description: "Accuracy class, RMSE, checkpoints, standard, and status",
        },
      ];
    case "station_table":
      return facts.surveySegments.map((segment, index) => ({
        id: `stations.${segment.id}`,
        label: `ตาราง Station — ${segment.label.trim() || `ช่วงที่ ${index + 1}`}`,
        description: "ข้อมูล Station และปริมาตรจากช่วงสำรวจที่เลือก",
      }));
    case "interval_volume_chart":
      return facts.surveySegments.map((segment, index) => ({
        id: `chart.${segment.id}`,
        label: `กราฟปริมาตร — ${segment.label.trim() || `ช่วงที่ ${index + 1}`}`,
        description: "กราฟปริมาตรรายช่วงจาก Station series",
      }));
    case "ranked_interval_list": {
      const metrics: Array<[RankedIntervalMetric, string]> = [
        ["cut", "ช่วงดินตัดสูงสุด"],
        ["fill", "ช่วงดินถมสูงสุด"],
      ];
      return metrics.map(([metric, label]) => ({
        id: `ranked.${metric}`,
        label,
        description: "จัดอันดับจากทุกช่วงสำรวจใน Facts",
      }));
    }
    case "haul_plan_table":
      return [
        ...(facts.surveySegments.length > 1
          ? [
              {
                id: "haul_plan.__all_survey_segments__",
                label: "Haul plan — ช่วงที่ 1 และ ช่วงที่ 2",
                description:
                  "จับคู่แหล่งดินตัดกับพื้นที่รับดินถมจากทุกช่วง Station",
              },
            ]
          : []),
        ...facts.surveySegments.map((segment, index) => ({
          id: `haul_plan.${segment.id}`,
          label: `Haul plan — ${segment.label.trim() || `ช่วงที่ ${index + 1}`}`,
          description:
            "จับคู่แหล่งดินตัดกับพื้นที่รับดินถมจากช่วง Station ที่เลือก",
        })),
      ];
    case "truck_trip_table":
    case "truck_type_comparison": {
      const methods: Array<[TruckTripVolumeMethod, string]> = [
        ["average_end_area", "เที่ยวรถจาก Average End Area"],
        ["surface_to_surface", "เที่ยวรถจาก Surface to Surface"],
      ];
      return methods.map(([method, label]) => ({
        id: `trips.${method}`,
        label,
        description:
          component.type === "truck_type_comparison"
            ? "เปรียบเทียบจำนวนเที่ยวจากปริมาตรใน Facts ตามประเภทรถมาตรฐาน"
            : "ใช้ปริมาตรจาก Facts และความจุรถที่ผู้ใช้กำหนด",
      }));
    }
    case "segmented_timeline":
      return facts.surveySegments.map((segment, index) => ({
        id: `timeline.${segment.id}`,
        label: `Timeline — ${segment.label.trim() || `ช่วงที่ ${index + 1}`}`,
        description: "สร้างช่วงดินตัด–ดินถมจาก Station ที่เลือก",
      }));
    case "stat_card_group": {
      const distributionPresets = facts.surveySegments.map((segment, index) => {
        const label = segment.label.trim() || `ช่วงที่ ${index + 1}`;
        return {
          id: `kpi.earthwork_distribution.${segment.id}`,
          label: `สรุปการกระจายงานดิน — ${label}`,
          description: "นับจำนวนช่วงดินตัดและดินถมจากค่า interval ใน Facts",
        };
      });
      return [
        ...distributionPresets,
        {
          id: "kpi.mass_balance",
          label: "ผลรวม ณ กิโลเมตรสุดท้าย",
          description: "ดินตัดสะสม ดินถมสะสม และสุทธิจาก Average End Area",
        },
        {
          id: "kpi.highest_cut_fill",
          label: "ช่วงดินตัด/ถมสูงสุด",
          description: "ช่วง Station ที่มีปริมาณดินตัดและดินถมสูงสุด พร้อมสัดส่วนจากปริมาณรวม",
        },
        {
          id: "kpi.quality",
          label: "สรุปคุณภาพงานสำรวจ",
          description: "RMSE, จำนวน checkpoint และสถานะ QA จาก Facts",
        },
        {
          id: "kpi.sources",
          label: "สถานะไฟล์ต้นทาง",
          description: "จำนวนชุดข้อมูลที่ได้รับ นำเข้า และตรวจสอบแล้ว",
        },
        {
          id: "kpi.project",
          label: "ตัวชี้วัดโครงการ",
          description: "ระยะทาง จำนวนช่วงสำรวจ และจำนวน Station",
        },
        {
          id: "kpi.manual",
          label: "KPI แบบกำหนดเอง",
          description: "ใช้การ์ดและค่าที่ผู้ใช้กรอกเอง",
        },
      ];
    }
    default:
      return [];
  }
}

export function factBindingStatusLabel(
  binding: ComponentFactBinding | undefined,
): string {
  if (!binding || binding.mode === "manual") return "Manual";
  return binding.mode === "customized" ? "Customized" : "Linked to ข้อมูลโครงการ";
}
