"use client";

import { useState } from "react";
import { AppAlertDialog } from "@/components/ui/AppDialog";
import {
  ACCEPTED_IMAGE_EXTENSIONS,
  isValidImageType,
  readImageAsDataUrl,
} from "@/lib/image-upload";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  hint?: string;
  previewClassName?: string;
  objectFit?: "cover" | "contain";
}

export function ImageUploadField({
  label,
  value,
  onChange,
  hint,
  previewClassName = "h-32 w-full",
  objectFit = "contain",
}: ImageUploadFieldProps) {
  const [warningMessage, setWarningMessage] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isValidImageType(file)) {
      setWarningMessage("Please upload a PNG, JPG, or WebP image.");
      e.target.value = "";
      return;
    }

    const dataUrl = await readImageAsDataUrl(file);
    if (dataUrl) {
      onChange(dataUrl);
    } else {
      setWarningMessage("Could not read the image. Please try another file.");
    }
    e.target.value = "";
  }

  return (
    <div className="col-span-2">
      <AppAlertDialog
        open={warningMessage.length > 0}
        title="Image upload"
        message={warningMessage}
        onClose={() => setWarningMessage("")}
      />
      <span className="mb-1 block text-sm font-medium text-[#2B2B2B]">
        {label}
      </span>
      {hint && <p className="mb-2 text-xs text-[#6B7280]">{hint}</p>}

      {value ? (
        <div className="space-y-2">
          <div
            className={`overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] ${previewClassName}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Upload preview"
              className={`h-full w-full ${objectFit === "cover" ? "object-cover" : "object-contain"}`}
            />
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-sm font-medium text-[#EF4B4D] hover:underline"
          >
            Remove image
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-6 transition-colors hover:border-[#0869D8] hover:bg-[#F3F4F6]">
          <span className="text-sm font-medium text-[#0869D8]">
            Choose image (PNG, JPG, WebP)
          </span>
          <span className="mt-1 text-xs text-[#6B7280]">Click to upload</span>
          <input
            type="file"
            accept={ACCEPTED_IMAGE_EXTENSIONS}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
}
