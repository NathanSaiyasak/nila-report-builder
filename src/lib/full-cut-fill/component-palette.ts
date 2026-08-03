import type { FullCutFillComponentCreateInput } from "./mutations";
import type {
  FullCutFillComponentType,
  FullCutFillSurveySegment,
} from "./types";

export type FullCutFillPaletteCategory =
  | "Text"
  | "Facts & analysis"
  | "Visuals"
  | "Workflow & delivery"
  | "Layout";

export interface FullCutFillPaletteItem {
  id: string;
  type: FullCutFillComponentType;
  label: string;
  category: FullCutFillPaletteCategory;
  description: string;
  preset?: FullCutFillPalettePreset;
}

export type FullCutFillPalettePreset =
  | "survey_setup"
  | "reference_volume_methodology"
  | "calculation_summary"
  | "segment_volume_summary"
  | "segment_summary"
  | "method_comparison"
  | "earthwork_distribution"
  | "classification_table"
  | "highest_cut_fill"
  | "mass_balance"
  | "earthwork_movement_flow"
  | "earthwork_balance_overview"
  | "quality_summary"
  | "area_overview";

export const FULL_CUT_FILL_PALETTE: FullCutFillPaletteItem[] = [
  { id: "heading", type: "heading", label: "Heading", category: "Text", description: "Editable heading level and text" },
  { id: "narrative", type: "narrative", label: "Free text", category: "Text", description: "Multiline report narrative" },
  { id: "note", type: "note", label: "Note", category: "Text", description: "Reference-style note panel" },
  { id: "finding", type: "finding", label: "Finding", category: "Text", description: "Numbered survey finding" },
  { id: "recommendation", type: "recommendation", label: "Recommendation", category: "Text", description: "Numbered action panel" },
  { id: "text-panel", type: "text_panel", label: "Text panel", category: "Text", description: "Framed text block with a title band" },
  { id: "project-summary", type: "project_summary", label: "Project info table", category: "Facts & analysis", description: "Project facts linked to Stage 1" },
  { id: "survey-setup", type: "data_table", preset: "survey_setup", label: "Calculation methodology", category: "Facts & analysis", description: "Existing and reference surfaces, software, methods, AEA interval, and units" },
  { id: "volume-summary", type: "volume_summary", label: "Volume summary", category: "Facts & analysis", description: "Cut, fill, and net by method" },
  { id: "calculation-summary", type: "data_table", preset: "calculation_summary", label: "Calculation summary", category: "Facts & analysis", description: "Editable calculation totals table" },
  { id: "segment-volume-summary", type: "data_table", preset: "segment_volume_summary", label: "Segment volume summary", category: "Facts & analysis", description: "Editable Average End Area cut, fill, and net volumes by project segment" },
  { id: "segment-summary", type: "data_table", preset: "segment_summary", label: "Detailed volume table", category: "Facts & analysis", description: "Surface areas and editable cut, fill, and net totals by project segment" },
  { id: "method-comparison", type: "data_table", preset: "method_comparison", label: "Method comparison", category: "Facts & analysis", description: "Surface-to-Surface and Average End Area comparison" },
  { id: "boq-summary", type: "boq_summary", label: "BOQ variance", category: "Facts & analysis", description: "LiDAR versus BOQ comparison" },
  { id: "earthwork-distribution", type: "stat_card_group", preset: "earthwork_distribution", label: "Earthwork distribution", category: "Facts & analysis", description: "Cut and fill distribution cards" },
  { id: "highest-cut-fill", type: "stat_card_group", preset: "highest_cut_fill", label: "Highest cut / fill", category: "Facts & analysis", description: "Peak cut and fill KPI comparison" },
  { id: "mass-balance", type: "mass_balance_summary", preset: "mass_balance", label: "Mass balance summary", category: "Facts & analysis", description: "Automated excavation, fill demand, and balance cards" },
  { id: "earthwork-movement-flow", type: "earthwork_movement_flow", preset: "earthwork_movement_flow", label: "Earthwork movement flow", category: "Facts & analysis", description: "Automated cut source, internal movement, and fill area story" },
  { id: "earthwork-balance-overview", type: "earthwork_balance_overview", preset: "earthwork_balance_overview", label: "Earthwork balance overview", category: "Facts & analysis", description: "Automated cut minus fill balance explanation" },
  { id: "kpi-cards", type: "stat_card_group", label: "KPI / stat cards", category: "Facts & analysis", description: "Manual cards with optional automated KPI sources" },
  { id: "data-table", type: "data_table", label: "Table", category: "Facts & analysis", description: "Manual table with optional automated data sources" },
  { id: "classification-table", type: "data_table", preset: "classification_table", label: "Cut / fill classification", category: "Facts & analysis", description: "Editable station classification table" },
  { id: "quality-summary", type: "data_table", preset: "quality_summary", label: "Quality summary", category: "Facts & analysis", description: "Accuracy class, RMSE, checkpoints, standard, and status" },
  { id: "station-table", type: "station_table", label: "Station table", category: "Facts & analysis", description: "Station values linked to a segment" },
  { id: "mass-haul-chart", type: "interval_volume_chart", label: "Mass-haul chart", category: "Facts & analysis", description: "Station interval volume chart" },
  { id: "ranked-intervals", type: "ranked_interval_list", label: "Ranked intervals", category: "Facts & analysis", description: "Top five cut or fill intervals" },
  { id: "haul-plan-table", type: "haul_plan_table", label: "Haul plan table", category: "Facts & analysis", description: "Cut-source and fill-destination haul planning table" },
  { id: "cut-fill-timeline", type: "segmented_timeline", label: "Cut/fill timeline", category: "Facts & analysis", description: "Color-coded station ranges" },
  { id: "interval-classification-table", type: "interval_classification_table", label: "Interval classification table", category: "Facts & analysis", description: "Automated cut/fill classification by station interval" },
  { id: "truck-trips", type: "truck_trip_table", label: "Truck trips", category: "Facts & analysis", description: "Editable capacity and calculated trips" },
  { id: "truck-type-comparison", type: "truck_type_comparison", label: "Truck type comparison", category: "Facts & analysis", description: "Compare estimated cut and fill trips across common truck capacities" },
  { id: "figure", type: "figure", label: "Figure / photo", category: "Visuals", description: "Single image with caption and credit" },
  { id: "image-pair", type: "image_pair", label: "Image gallery", category: "Visuals", description: "Multiple images with captions and adjustable sizing" },
  { id: "process-flow", type: "process_flow", label: "Process flow", category: "Workflow & delivery", description: "Editable connected process steps" },
  { id: "signature-table", type: "signature_table", label: "Approval table", category: "Workflow & delivery", description: "Names, roles, signatures, and dates" },
  { id: "deliverable", type: "deliverable_item", label: "Deliverable", category: "Workflow & delivery", description: "Reference-style linked deliverable row" },
  { id: "attachment-link-row", type: "attachment_link_row", label: "Attachment link row", category: "Workflow & delivery", description: "One-line editable attachment link strip" },
  { id: "page-break", type: "page_break", label: "Page break", category: "Layout", description: "Start following content on a new page" },
];

export function createPaletteComponentInput(
  type: FullCutFillComponentType,
  surveySegments: FullCutFillSurveySegment[],
  preset?: FullCutFillPalettePreset,
): FullCutFillComponentCreateInput {
  const segmentId = surveySegments[0]?.id ?? "";
  if (preset === "area_overview") {
    return {
      type: "text_panel",
      content: {
        title: "",
        body: "",
      },
    };
  }
  if (preset === "earthwork_distribution") {
    const segment = surveySegments[0];
    const segmentLabel = segment?.label.trim() || "ช่วงที่ 1";
    const segmentRange =
      segment === undefined
        ? "กิโลเมตร —"
        : `กิโลเมตร ${segment.startStation.trim() || "—"} – ${
            segment.endStation.trim() || "—"
          }`;
    return {
      type: "stat_card_group",
      factBinding: {
        presetId: `kpi.earthwork_distribution.${segmentId}`,
        mode: "linked",
        overrides: {},
      },
      content: {
        heading: "สรุปการกระจายงานดิน",
        subheading: `${segmentLabel}: ${segmentRange}`,
        cards: [
          { id: "", label: "ดินตัด", value: "—", unit: "ช่วง", tag: "", tone: "cut" },
          { id: "", label: "ดินถม", value: "—", unit: "ช่วง", tag: "", tone: "fill" },
        ],
      },
    };
  }
  if (preset === "highest_cut_fill") {
    return {
      type: "stat_card_group",
      factBinding: {
        presetId: "kpi.highest_cut_fill",
        mode: "linked",
        overrides: {},
      },
      content: {
        cards: [
          { id: "", label: "ช่วงดินตัดสูงสุด", value: "—", unit: "ลบ.ม.", tag: "CUT", tone: "cut" },
          { id: "", label: "ช่วงดินถมสูงสุด", value: "—", unit: "ลบ.ม.", tag: "FILL", tone: "fill" },
        ],
      },
    };
  }
  if (preset === "mass_balance") {
    return {
      type: "mass_balance_summary",
      factBinding: {
        presetId: "mass_balance.summary",
        mode: "linked",
        overrides: {},
      },
      content: {
        segmentId,
        heading: "สรุปการกระจายงานดิน",
        subheading: "ช่วงที่ 1: กิโลเมตร 3+515 – 7+060",
        cutLabel: "Total cut volume",
        fillLabel: "Total fill volume",
        netLabel: "Net volume",
      },
    };
  }
  if (preset === "earthwork_movement_flow") {
    return {
      type: "earthwork_movement_flow",
      factBinding: {
        presetId: "earthwork.movement_flow",
        mode: "linked",
        overrides: {},
      },
      content: {
        cutTitle: "แหล่งดินตัด",
        cutDescription: "ปริมาณดินตัดทั้งหมดที่คำนวณได้จาก Cut Sections ตามแนวโครงการ",
        movementTitle: "การเคลื่อนย้ายภายในโครงการ",
        movementDescription:
          "นำดินตัดที่ผ่านการตรวจสอบกลับมาใช้เป็นดินถมภายในโครงการ เพื่อลดต้นทุนและปริมาณดินส่วนเกิน",
        fillTitle: "พื้นที่รับดินถม",
        fillDescription: "ปริมาณดินถมทั้งหมดที่ต้องการจาก Fill Sections ตามแนวโครงการ",
      },
    };
  }
  if (preset === "earthwork_balance_overview") {
    return {
      type: "earthwork_balance_overview",
      factBinding: {
        presetId: "earthwork.balance_overview",
        mode: "linked",
        overrides: {},
      },
      content: {
        title: "ภาพรวมสมดุลมวลดิน",
        body:
          "ปริมาณดินตัดรวมสูงกว่าความต้องการดินถมประมาณ **2.25 เท่า** ในเชิงปริมาตร โครงการจึงมีดินตัดเพียงพอสำหรับรองรับงานถมทั้งหมด อย่างไรก็ตาม การใช้ดินตัดทดแทนดินถมขึ้นอยู่กับคุณสมบัติของวัสดุ ลำดับการก่อสร้าง และความพร้อมของเส้นทางขนย้าย",
        cutLabel: "แหล่งดินตัดทั้งหมด",
        fillLabel: "ความต้องการดินถมทั้งหมด",
        netLabel: "ปริมาณดินส่วนเกินโดยประมาณ",
      },
    };
  }
  if (preset) {
    const tablePresets = {
      survey_setup: {
        title: "ข้อมูลการสำรวจและการคำนวณ",
        columns: ["รายการ", "รายละเอียด"],
        rows: [
          ["พื้นผิวเดิม", "Existing Ground / Digital Terrain Model (DTM)"],
          ["พื้นผิวอ้างอิง", "Datum / Design Surface"],
          ["โปรแกรมที่ใช้", "Autodesk Civil 3D"],
          ["วิธีคำนวณ", "Surface to Surface และ Average End Area"],
          ["ระยะหน้าตัดสำหรับ AEA", "ทุก 25 เมตร"],
          ["หน่วยปริมาตร", "ลูกบาศก์เมตร (ลบ.ม.)"],
        ],
        totalsRow: ["", ""],
        showTotals: false,
        style: "calculation_methodology",
        methodologyVariant: "setup",
      },
      reference_volume_methodology: {
        title: "",
        columns: ["รายการ", "รายละเอียด"],
        rows: [
          ["ปริมาณงานดินอ้างอิง", "ผลการคำนวณแบบ Average End Area"],
          ["หน่วยปริมาตร", "ลูกบาศก์เมตร (ลบ.ม.)"],
          ["ประเภทวัสดุ", "ดินจากการขุดตัดภายในแนวโครงการ (กรณีใช้ดินได้ทั้งหมด)"],
          ["ประเภทรถบรรทุก", "รถบรรทุก 10 ล้อ"],
          ["ความจุ", "ประมาณ 15 ลบ.ม./เที่ยว"],
          ["ประสิทธิภาพการบรรทุก", "90% ของความจุตามพิกัด"],
          ["ปริมาตรบรรทุกที่ใช้คำนวณ", "ประมาณ 14 ลบ.ม./เที่ยว"],
        ],
        totalsRow: ["", ""],
        showTotals: false,
        style: "calculation_methodology",
        methodologyVariant: "reference_volume",
      },
      calculation_summary: {
        title: "สรุปผลการคำนวณปริมาตร",
        columns: ["รายการ", "ปริมาณ", "หน่วย"],
        rows: [["ดินตัด", "—", "ลบ.ม."], ["ดินถม", "—", "ลบ.ม."], ["ปริมาณสุทธิ", "—", "ลบ.ม."]],
        totalsRow: ["รวม", "—", "ลบ.ม."],
        showTotals: true,
        style: "standard",
      },
      segment_volume_summary: {
        title: "",
        columns: [
          "ช่วงโครงการ",
          "ดินตัด\n(ลบ.ม.)",
          "ดินถม\n(ลบ.ม.)",
          "ดินสุทธิ\n(ลบ.ม.)",
        ],
        rows: [
          ["DOH 2182 ช่วงที่ 1", "46,450.33", "4,975.22", "41,475.11 Cut"],
          ["DOH 2182 ช่วงที่ 2", "95,796.71", "58,274.81", "37,521.90 Cut"],
          ["สรุปปริมาตร", "142,247.04", "63,250.03", "78,997.01 Cut"],
        ],
        totalsRow: ["", "", "", ""],
        showTotals: false,
        style: "segment_volume",
      },
      segment_summary: {
        title: "",
        columns: [
          "ช่วงโครงการ",
          "Surface 1",
          "Surface 2",
          "พื้นที่ 2D\n(ตร.ม.)",
          "ดินตัด\n(ลบ.ม.)",
          "ดินถม\n(ลบ.ม.)",
          "ดินสุทธิ",
        ],
        rows: [
          ["DOH 2182\nช่วงที่ 1", "Existing Ground", "Datum", "108,286.68", "45,722.77", "4,191.93", "41,530.84 Cut"],
          ["DOH 2182\nช่วงที่ 2", "Existing Ground", "Datum", "365,040.73", "93,469.44", "57,388.03", "36,081.41 Cut"],
        ],
        totalsRow: ["รวม", "", "", "473,327.41", "139,192.20", "61,579.96", "77,612.24 Cut"],
        showTotals: true,
        style: "segment_volume",
      },
      method_comparison: {
        title: "",
        columns: [
          "รายการ",
          "Surface to Surface (ลบ.ม.)",
          "Average End Area (ลบ.ม.)",
          "ผลต่าง (ลบ.ม.)",
          "ผลต่าง (%)",
        ],
        rows: [
          ["ดินตัด", "139,192.20", "142,247.04", "3,054.84", "2.19%"],
          ["ดินถม", "61,579.96", "63,250.03", "1,670.07", "2.71%"],
          ["ดินสุทธิ", "77,612.24 Cut", "78,997.01 Cut", "1,384.77", "1.78%"],
        ],
        totalsRow: ["", "", "", "", ""],
        showTotals: false,
        style: "method_comparison",
      },
      classification_table: {
        title: "การจำแนกช่วงดินตัด–ดินถม",
        columns: ["Station เริ่มต้น", "Station สิ้นสุด", "ประเภท", "ปริมาตร"],
        rows: [["—", "—", "ดินตัด", "—"], ["—", "—", "ดินถม", "—"]],
        totalsRow: ["", "", "", ""],
        showTotals: false,
        style: "standard",
      },
      quality_summary: {
        title: "สรุปคุณภาพและความถูกต้อง",
        columns: ["รายการตรวจสอบ", "ผลลัพธ์"],
        rows: [["รายการตรวจสอบ", "ASPRS"], ["ชั้นความถูกต้อง", "—"], ["RMSE Z", "— เมตร"], ["จำนวนจุดตรวจสอบ", "—"], ["มาตรฐานอ้างอิง", "—"], ["สถานะ", "รอตรวจสอบ"]],
        totalsRow: ["", ""],
        showTotals: false,
        style: "accuracy_badge_summary",
      },
    } as const;
    const table = tablePresets[preset as keyof typeof tablePresets];
    if (table) {
      return {
        type: "data_table",
        content: { ...table, rows: table.rows.map((row) => [...row]), columns: [...table.columns], totalsRow: [...table.totalsRow], sortable: false },
      };
    }
  }
  switch (type) {
    case "heading":
      return {
        type,
        content: { text: "New heading", level: 1, fontWeight: "bold" },
      };
    case "narrative":
      return { type, content: { body: "" } };
    case "note":
      return { type, content: { title: "", body: "", bodyStartsOnNewLine: false } };
    case "finding":
    case "recommendation":
      return { type, content: { title: "", body: "" } };
    case "figure":
      return { type, content: {} };
    case "project_summary":
      return {
        type,
        content: {
          heading: "1.1 ภาพรวมโครงการและขอบเขตการสำรวจ",
          variant: "project_overview",
          figures: [],
        },
      };
    case "boq_summary":
      return { type, content: { view: "both" } };
    case "signature_table":
      return {
        type,
        content: {
          rows: [
            {
              id: "",
              groupLabel: "รายชื่อผู้ตรวจสอบ / จัดทำโดย",
              name: "จารุกิจ วิชัยร่มย์",
              role: "Data Analyst",
              signature: "",
              date: "23/07/2569",
            },
            {
              id: "",
              groupLabel: "ตรวจทาน / อนุมัติโดย",
              name: "วโรดม ปราบรัตน์",
              role: "Civil Engineer",
              signature: "",
              date: "24/07/2569",
            },
            {
              id: "",
              groupLabel: "รับรองโดย",
              name: "พิชญุตม์ โสมนตรี",
              role: "PO/PM Cut and Fill",
              signature: "",
              date: "24/07/2569",
            },
          ],
        },
      };
    case "volume_summary":
      return {
        type,
        content: { methods: "average_end_area", metric: "all" },
      };
    case "mass_balance_summary":
      return {
        type,
        factBinding: {
          presetId: "mass_balance.summary",
          mode: "linked",
          overrides: {},
        },
        content: {
          segmentId,
          heading: "สรุปการกระจายงานดิน",
          subheading: "ช่วงที่ 1: กิโลเมตร 3+515 – 7+060",
          cutLabel: "Total cut volume",
          fillLabel: "Total fill volume",
          netLabel: "Net volume",
        },
      };
    case "earthwork_movement_flow":
      return {
        type,
        factBinding: {
          presetId: "earthwork.movement_flow",
          mode: "linked",
          overrides: {},
        },
        content: {
          cutTitle: "แหล่งดินตัด",
          cutDescription: "ปริมาณดินตัดทั้งหมดที่คำนวณได้จาก Cut Sections ตามแนวโครงการ",
          movementTitle: "การเคลื่อนย้ายภายในโครงการ",
          movementDescription:
            "นำดินตัดที่ผ่านการตรวจสอบกลับมาใช้เป็นดินถมภายในโครงการ เพื่อลดต้นทุนและปริมาณดินส่วนเกิน",
          fillTitle: "พื้นที่รับดินถม",
          fillDescription: "ปริมาณดินถมทั้งหมดที่ต้องการจาก Fill Sections ตามแนวโครงการ",
        },
      };
    case "earthwork_balance_overview":
      return {
        type,
        factBinding: {
          presetId: "earthwork.balance_overview",
          mode: "linked",
          overrides: {},
        },
        content: {
          title: "ภาพรวมสมดุลมวลดิน",
          body:
            "ปริมาณดินตัดรวมสูงกว่าความต้องการดินถมประมาณ **2.25 เท่า** ในเชิงปริมาตร โครงการจึงมีดินตัดเพียงพอสำหรับรองรับงานถมทั้งหมด อย่างไรก็ตาม การใช้ดินตัดทดแทนดินถมขึ้นอยู่กับคุณสมบัติของวัสดุ ลำดับการก่อสร้าง และความพร้อมของเส้นทางขนย้าย",
          cutLabel: "แหล่งดินตัดทั้งหมด",
          fillLabel: "ความต้องการดินถมทั้งหมด",
          netLabel: "ปริมาณดินส่วนเกินโดยประมาณ",
        },
      };
    case "station_table":
    case "interval_volume_chart":
      return { type, content: { segmentId } };
    case "haul_plan_table":
      return { type, content: { segmentId, rowCount: 3 } };
    case "ranked_interval_list":
      return {
        type,
        content: {
          metric: "cut",
          heading: "จัดอันดับจาก **ปริมาณดินตัด** ที่เกิดขึ้นในแต่ละช่วงกิโลเมตร",
        },
      };
    case "truck_trip_table":
      return {
        type,
        content: {
          truckType: "",
          capacityM3: null,
          volumeMethod: "surface_to_surface",
        },
      };
    case "truck_type_comparison":
      return { type, content: { volumeMethod: "average_end_area" } };
    case "stat_card_group":
      return { type, content: { cards: [] } };
    case "data_table":
      return {
        type,
        content: {
          title: "",
          columns: ["Column 1", "Column 2"],
          rows: [["", ""]],
          totalsRow: ["Total", ""],
          showTotals: false,
          sortable: true,
          style: "standard",
        },
      };
    case "segmented_timeline":
      return {
        type,
        content: { segmentId, segments: [], deriveFromFacts: true },
      };
    case "interval_classification_table":
      return { type, content: { segmentId } };
    case "process_flow":
      return { type, content: { title: "", nodes: [] } };
    case "text_panel":
      return { type, content: { title: "", body: "" } };
    case "image_pair":
      return { type, content: {} };
    case "deliverable_item":
      return {
        type,
        content: {
          title: "",
          description: "",
          linkLabel: "",
          linkUrl: "",
          thumbnailUrl: "",
        },
      };
    case "attachment_link_row":
      return {
        type,
        content: {
          label: "ลิงก์เอกสารแนบทั้งหมด",
          linkLabel: "คลิก",
          linkUrl: "",
        },
      };
    case "page_break":
      return { type, content: {} };
    default: {
      const exhaustive: never = type;
      throw new Error(`Unhandled palette component: ${String(exhaustive)}`);
    }
  }
}
