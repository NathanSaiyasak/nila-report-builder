import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReportData } from "./report-data";
import { REPORT_ASSETS_BUCKET } from "./supabase/config";

function dataUrlToBlob(dataUrl: string): { blob: Blob; mimeType: string } {
  const [header, base64] = dataUrl.split(",");
  const mimeType = header?.match(/data:(.*?);/)?.[1] ?? "image/png";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), mimeType };
}

function extensionForMime(mimeType: string): string {
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg";
  if (mimeType.includes("webp")) return "webp";
  return "png";
}

async function uploadDataUrl(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
  fieldKey: string,
  dataUrl: string,
): Promise<string> {
  const { blob, mimeType } = dataUrlToBlob(dataUrl);
  const ext = extensionForMime(mimeType);
  const storagePath = `${userId}/${reportId}/${fieldKey}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(REPORT_ASSETS_BUCKET)
    .upload(storagePath, blob, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error: metaError } = await supabase.from("report_assets").upsert(
    {
      report_id: reportId,
      user_id: userId,
      field_key: fieldKey,
      storage_path: storagePath,
      mime_type: mimeType,
    },
    { onConflict: "report_id,field_key" },
  );

  if (metaError) {
    throw new Error(metaError.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(REPORT_ASSETS_BUCKET).getPublicUrl(storagePath);

  return publicUrl;
}

async function resolveField(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
  fieldKey: string,
  value: string,
): Promise<string> {
  if (!value || !value.startsWith("data:")) {
    return value;
  }
  return uploadDataUrl(supabase, userId, reportId, fieldKey, value);
}

export async function uploadReportAssets(
  supabase: SupabaseClient,
  userId: string,
  reportId: string,
  data: ReportData,
): Promise<ReportData> {
  const next: ReportData = { ...data };

  next.coverImageUrl = await resolveField(
    supabase,
    userId,
    reportId,
    "coverImageUrl",
    data.coverImageUrl,
  );

  next.includedDeliverables = await Promise.all(
    data.includedDeliverables.map(async (item, index) => ({
      ...item,
      previewImageUrl: await resolveField(
        supabase,
        userId,
        reportId,
        `includedDeliverables.${index}.previewImageUrl`,
        item.previewImageUrl,
      ),
    })),
  );

  next.optionalAddOns = await Promise.all(
    data.optionalAddOns.map(async (item, index) => ({
      ...item,
      previewImageUrl: await resolveField(
        supabase,
        userId,
        reportId,
        `optionalAddOns.${index}.previewImageUrl`,
        item.previewImageUrl,
      ),
    })),
  );

  return next;
}
