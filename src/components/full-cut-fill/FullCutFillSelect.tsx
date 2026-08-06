"use client";

import {
  Children,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export type FullCutFillSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type FullCutFillSelectProps = {
  value: string | number;
  options: FullCutFillSelectOption[];
  onValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
};

type FullCutFillSelectFieldProps = {
  value: string | number;
  onChange: (event: { target: { value: string } }) => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

type MenuPosition = {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
};

const MENU_GAP = 5;
const VIEWPORT_MARGIN = 8;
const DESIRED_MENU_HEIGHT = 240;
const STRUCTURED_LABEL_PREFIXES = [
  "เปรียบเทียบ LiDAR กับ BOQ",
  "Calculation methodology",
  "Surface to Surface",
  "Average End Area",
  "ทั้งสองวิธี",
];

function renderStructuredOptionLabel(label: string, compact = false) {
  const prefix = STRUCTURED_LABEL_PREFIXES.find(
    (candidate) =>
      label === candidate || label.startsWith(`${candidate} `),
  );

  if (!prefix) return label;

  const detail = label.slice(prefix.length).trim();
  if (!detail) {
    return <span className="truncate font-semibold">{prefix}</span>;
  }

  return compact ? (
    <span className="flex min-w-0 items-baseline gap-1">
      <span className="truncate font-semibold">{prefix}</span>
      <span className="truncate font-normal text-[#64748B]">{detail}</span>
    </span>
  ) : (
    <span className="min-w-0">
      <span className="block truncate font-semibold">{prefix}</span>
      <span className="mt-0.5 block truncate text-[0.92em] font-normal text-[#64748B]">
        {detail}
      </span>
    </span>
  );
}

export function FullCutFillSelect({
  value,
  options,
  onValueChange,
  className = "",
  disabled = false,
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
}: FullCutFillSelectProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const selectedIndex = options.findIndex(
    (option) => option.value === String(value),
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updateMenuPosition = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(button);
    const editorHeaderBottom =
      document
        .querySelector(".fcf-report-editor > header")
        ?.getBoundingClientRect().bottom ?? 0;
    const minMenuTop = Math.max(
      VIEWPORT_MARGIN,
      editorHeaderBottom + VIEWPORT_MARGIN,
    );
    const spaceBelow =
      window.innerHeight - rect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - minMenuTop;
    const openAbove =
      spaceBelow < 140 && spaceAbove > Math.max(spaceBelow, 140);
    const maxHeight = Math.max(
      96,
      Math.min(DESIRED_MENU_HEIGHT, openAbove ? spaceAbove : spaceBelow),
    );

    setMenuPosition({
      left: Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.left, window.innerWidth - rect.width - VIEWPORT_MARGIN),
      ),
      top: openAbove
        ? Math.max(
            minMenuTop,
            rect.top - MENU_GAP - Math.min(DESIRED_MENU_HEIGHT, spaceAbove),
          )
        : rect.bottom + MENU_GAP,
      width: rect.width,
      maxHeight,
      fontFamily: computedStyle.fontFamily,
      fontSize: computedStyle.fontSize,
      fontWeight: computedStyle.fontWeight,
      lineHeight: computedStyle.lineHeight,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleResize = () => updateMenuPosition();
    const handleScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeOption = menuRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`,
    );
    activeOption?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const selectOption = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onValueChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const moveActive = (direction: 1 | -1) => {
    if (options.length === 0) return;
    let next = activeIndex;
    for (let step = 0; step < options.length; step += 1) {
      next = (next + direction + options.length) % options.length;
      if (!options[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openMenu();
        else moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) openMenu();
        else moveActive(-1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!open) openMenu();
        else selectOption(activeIndex);
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
      case "Home":
        if (open) {
          event.preventDefault();
          setActiveIndex(options.findIndex((option) => !option.disabled));
        }
        break;
      case "End":
        if (open) {
          event.preventDefault();
          for (let index = options.length - 1; index >= 0; index -= 1) {
            if (!options[index]?.disabled) {
              setActiveIndex(index);
              break;
            }
          }
        }
        break;
      default:
        break;
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-controls={listboxId}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`fcf-custom-select-trigger flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <span className="min-w-0 flex-1 truncate font-semibold">
          {selectedOption
            ? renderStructuredOptionLabel(selectedOption.label, true)
            : "Select an option"}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path
            d="m4 6 4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </button>

      {open && menuPosition
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              className="fcf-custom-select-menu fixed z-[1000] overflow-y-auto rounded-[5px] border border-[#CBD5E1] bg-white p-1"
              style={{
                left: menuPosition.left,
                top: menuPosition.top,
                width: menuPosition.width,
                maxHeight: menuPosition.maxHeight,
                fontFamily: menuPosition.fontFamily,
                fontSize: menuPosition.fontSize,
                fontWeight: menuPosition.fontWeight,
                lineHeight: menuPosition.lineHeight,
              }}
            >
              {options.map((option, index) => {
                const selected = option.value === String(value);
                const active = index === activeIndex;
                return (
                  <button
                    key={`${option.value}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-option-index={index}
                    disabled={option.disabled}
                    onPointerMove={() => setActiveIndex(index)}
                    onClick={() => selectOption(index)}
                    className={`flex w-full items-center gap-2 rounded-[3px] px-3 py-2 text-left text-[#2B2B2B] disabled:cursor-not-allowed disabled:opacity-40 ${
                      active ? "bg-[#EAF3FD]" : "bg-white"
                    } ${selected ? "font-semibold" : "font-normal"}`}
                  >
                    <span className="min-w-0 flex-1">
                      {renderStructuredOptionLabel(option.label)}
                    </span>
                    {selected ? (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="h-4 w-4 shrink-0 text-[#0869D8]"
                      >
                        <path
                          d="m3 8.5 3 3 7-7"
                          fill="none"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                        />
                      </svg>
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/**
 * Drop-in bridge for existing report editor fields. It keeps their familiar
 * `<option>` declarations while rendering an application-owned listbox.
 */
export function FullCutFillSelectField({
  value,
  onChange,
  children,
  className,
  disabled,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: FullCutFillSelectFieldProps) {
  const options = Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string | number;
        disabled?: boolean;
        children?: ReactNode;
      }>(child)
    ) {
      return [];
    }
    const optionValue = child.props.value;
    if (optionValue === undefined) return [];
    const label =
      typeof child.props.children === "string" ||
      typeof child.props.children === "number"
        ? String(child.props.children)
        : String(optionValue);
    return [
      {
        value: String(optionValue),
        label,
        disabled: child.props.disabled,
      },
    ];
  });

  return (
    <FullCutFillSelect
      value={value}
      options={options}
      onValueChange={(nextValue) => onChange({ target: { value: nextValue } })}
      className={className}
      disabled={disabled}
      ariaLabel={ariaLabel}
      ariaInvalid={ariaInvalid}
      ariaDescribedBy={ariaDescribedBy}
    />
  );
}
