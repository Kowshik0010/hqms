import Tailwind from "primereact/passthrough/tailwind";
import { usePassThrough } from "primereact/passthrough";

// ─────────────────────────────────────────────────────────────────────────────
// BASE TOKENS
// All form inputs share these tokens for visual consistency.
// Height: 36px | Font: 13px | Placeholder: 12px | Radius: 6px | Padding: 6px 10px
// ─────────────────────────────────────────────────────────────────────────────

const INPUT_BASE = [
  // sizing
  "h-9", // 36px fixed height
  "w-full",
  // typography
  "text-[13px]",
  "text-gray-800",
  "leading-none", // prevents line-height from inflating height
  // spacing
  "px-2.5", // 10px horizontal
  // shape
  "rounded-[6px]",
  // border
  "border border-gray-300",
  "bg-white",
  // placeholder
  "[&::placeholder]:text-[12px]",
  "[&::placeholder]:text-gray-400",
  "[&::placeholder]:font-normal",
  // transitions
  "transition-all duration-150",
  // focus
  "outline-none",
  "focus:border-primary",
  "focus:ring-1 focus:ring-primary/30",
  // disabled
  "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50",
].join(" ");

export const ptConfig = usePassThrough(
  Tailwind,

  {
    // ── INPUTTEXT ─────────────────────────────────────────────────────────────
    inputtext: {
      root: {
        className: INPUT_BASE,
      },
    },

    // ── TEXTAREA ──────────────────────────────────────────────────────────────
    // Not a fixed-height component — min-height instead
    textarea: {
      root: {
        className: [
          "w-full min-h-[72px]",
          "px-2.5 py-1.5",
          "rounded-[6px]",
          "border border-gray-300 bg-white",
          "resize-y",
          "[&::placeholder]:text-[12px] [&::placeholder]:text-gray-400",
          "transition-all duration-150 outline-none",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50",
        ].join(" "),
      },
    },

    // ── PASSWORD ──────────────────────────────────────────────────────────────
    password: {
      root: { className: "!w-full !block" },
      input: {
        className: [INPUT_BASE, "pr-9"].join(" "),
      },
      showIcon: {
        className: [
          "absolute right-2.5 top-1/2 -translate-y-1/2",
          "text-gray-400 hover:text-gray-600",
          "cursor-pointer text-[14px]",
          "transition-colors duration-150",
        ].join(" "),
      },
      hideIcon: {
        className: [
          "absolute right-2.5 top-1/2 -translate-y-1/2",
          "text-gray-400 hover:text-gray-600",
          "cursor-pointer text-[14px]",
          "transition-colors duration-150",
        ].join(" "),
      },
      // Strength meter
      meter: {
        className: "mt-1.5 h-1 rounded-full bg-gray-200 overflow-hidden",
      },
      meterLabel: {
        className: "h-full rounded-full transition-all duration-300",
      },
      panel: {
        className: [
          "bg-white border border-gray-200 rounded-lg shadow-xl",
          "p-3 mt-1 text-[12px] text-gray-600 z-50",
        ].join(" "),
      },
    },

    // ── INPUTNUMBER ───────────────────────────────────────────────────────────
    inputnumber: {
      root: { className: "w-full flex h-9" },
      input: {
        className: [
          // Base styles minus w-full and height (handled by flex parent)
          "flex-1 min-w-0",
          "rounded-l-[6px] rounded-r-none",
          "border border-gray-300 border-r-0",
          "bg-white",
          "px-2.5",
          "text-[13px] text-gray-800",
          "[&::placeholder]:text-[12px] [&::placeholder]:text-gray-400",
          "outline-none",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50",
          "transition-all duration-150",
        ].join(" "),
      },
      buttonGroup: { className: "flex flex-col" },
      incrementButton: {
        className: [
          "flex-1 flex items-center justify-center w-7",
          "border border-gray-300 border-l-0 border-b-[0.5px]",
          "rounded-tr-[6px]",
          "bg-gray-50 hover:bg-gray-100",
          "text-gray-500 hover:text-gray-700",
          "text-[10px] cursor-pointer",
          "transition-colors duration-100",
        ].join(" "),
      },
      decrementButton: {
        className: [
          "flex-1 flex items-center justify-center w-7",
          "border border-gray-300 border-l-0 border-t-[0.5px]",
          "rounded-br-[6px]",
          "bg-gray-50 hover:bg-gray-100",
          "text-gray-500 hover:text-gray-700",
          "text-[10px] cursor-pointer",
          "transition-colors duration-100",
        ].join(" "),
      },
    },

    // ── DROPDOWN ──────────────────────────────────────────────────────────────
    dropdown: {
      root: {
        className: [
          "w-full h-9 flex items-center", // 36px, flex for perfect alignment
          "border border-gray-300 rounded-[6px] bg-white",
          "cursor-pointer",
          "transition-all duration-150 outline-none",
          "hover:border-gray-400",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
          // aria-disabled state
          "aria-disabled:opacity-50 aria-disabled:cursor-not-allowed",
        ].join(" "),
      },
      input: ({ context }: any) => ({
        className: [
          "flex-1 min-w-0 h-full",
          "flex items-center px-2.5 truncate",
          "text-[13px] outline-none bg-transparent placeholder:text-gray-400 font-medium",
          context?.props?.value !== null && typeof context?.props?.value !== 'undefined' && context?.props?.value !== ''
            ? "text-gray-800"
            : "text-gray-400",
        ].join(" "),
      }),
      trigger: {
        className: [
          "flex items-center justify-center",
          "w-7 h-full shrink-0",
          "text-gray-400",
          "pr-1",
        ].join(" "),
      },
      // Dropdown icon inside trigger
      dropdownIcon: {
        className: "text-[11px] text-gray-400",
      },
      panel: {
        className: [
          "bg-white border border-gray-200 rounded-lg shadow-xl",
          "mt-1 overflow-hidden z-50",
          "min-w-full",
        ].join(" "),
      },
      wrapper: {
        className: "max-h-[220px] overflow-y-auto overscroll-contain",
      },
      list: { className: "py-1" },
      item: {
        className: [
          "flex items-center",
          "px-2.5 py-2 h-8",
          "text-[13px] text-gray-700",
          "cursor-pointer",
          "hover:bg-primary/8 hover:text-primary",
          "transition-colors duration-100",
          // selected
          "[&.p-highlight]:bg-primary/10 [&.p-highlight]:text-primary [&.p-highlight]:font-medium",
        ].join(" "),
      },

      emptyMessage: {
        className: "px-2.5 py-3 text-[12px] text-gray-400 text-center",
      },
      filterContainer: {
        className: "border-b border-gray-100",
      },
      filterInput: {
        className: [INPUT_BASE, "h-8 px-2"].join(" "),
      },
      filterIcon: "absolute left-[525px] top-[25px]",
    },

    // ── MULTISELECT ───────────────────────────────────────────────────────────
    multiselect: {
      root: {
        className: [
          "w-full min-h-9 flex items-center",
          "border border-gray-300 rounded-[6px] bg-white",
          "cursor-pointer",
          "transition-all duration-150 outline-none",
          "hover:border-gray-400",
          "focus:border-primary focus:ring-1 focus:ring-primary/30",
        ].join(" "),
      },
      labelContainer: { className: "flex-1 min-w-0 overflow-hidden" },
      label: {
        className: [
          "flex flex-wrap items-center gap-1",
          "px-2.5 py-1",
          "min-h-[34px]", // 36px - 2px border
          "text-[13px] text-gray-800",
          "[&.p-placeholder]:text-gray-400 [&.p-placeholder]:text-[12px]",
        ].join(" "),
      },
      token: {
        className: [
          "inline-flex items-center gap-1",
          "bg-primary/10 text-primary",
          "text-[11px] font-medium",
          "px-2 py-0.5 rounded-full",
          "leading-none",
        ].join(" "),
      },
      removeTokenIcon: {
        className: [
          "text-primary/60 hover:text-primary",
          "text-[10px] cursor-pointer ml-0.5",
          "transition-colors duration-100",
        ].join(" "),
      },
      trigger: {
        className:
          "flex items-center justify-center w-7 h-full shrink-0 pr-1 text-gray-400",
      },
      dropdownIcon: { className: "text-[11px] text-gray-400" },
      panel: {
        className: [
          "bg-white border border-gray-200 rounded-lg shadow-xl",
          "mt-1 overflow-hidden z-50 min-w-full",
        ].join(" "),
      },
      header: {
        className: [
          "flex items-center gap-2",
          "px-2.5 py-2 border-b border-gray-100",
          "bg-gray-50",
        ].join(" "),
      },
      headerCheckboxContainer: { className: "shrink-0" },
      wrapper: {
        className: "max-h-[220px] overflow-y-auto overscroll-contain py-1",
      },
      item: {
        className: [
          "flex items-center gap-2",
          "px-2.5 py-2 h-8",
          "text-[13px] text-gray-700 cursor-pointer",
          "hover:bg-primary/8 hover:text-primary",
          "transition-colors duration-100",
          "[&.p-highlight]:bg-primary/10",
        ].join(" "),
      },
      checkboxIcon: { className: "text-[12px]" },
      emptyMessage: {
        className: "px-2.5 py-3 text-[12px] text-gray-400 text-center",
      },
      filterContainer: { className: "p-2 border-b border-gray-100" },
      filterInput: { className: [INPUT_BASE, "h-8"].join(" ") },
      closeButton: {
        className: [
          "ml-auto flex items-center justify-center",
          "w-6 h-6 rounded-md",
          "text-gray-400 hover:text-gray-600 hover:bg-gray-100",
          "cursor-pointer transition-colors duration-100",
        ].join(" "),
      },
    },
    // AUTOCOMPLETE would be similar to Dropdown / MultiSelect — handle if needed
    autocomplete: {
      // 1. Ensure the root is the reference point for absolute children
      root: {
        className: "relative w-full inline-flex",
      },

      // 2. Add padding-right to the input so text doesn't go under the button
      input: {
        root: {
          className: [INPUT_BASE, "w-full pr-10"].join(" "),
        },
      },

      loader: { className: "!hidden" },

      dropdownButton: {
        root: {
          className: [
            "!absolute !right-0 !top-0 !h-full !w-10", // Match width with input pr-10
            "!flex !items-center !justify-center",
            "!bg-transparent !border-none !shadow-none !outline-none",
            "text-gray-400 hover:text-primary",
            "cursor-pointer transition-colors duration-150",
            "!m-0 !z-10", // Ensure it sits above the input
          ].join(" "),
          style: {
            // Force-clearing PrimeReact internal styles
            background: "transparent",
            border: "none",
          },
        },
        // 3. Style the icon specifically to center it
        label: { className: "hidden" }, // Hide the 'select' text if it appears
        icon: { className: "w-4 h-4" },
      },

      panel: {
        className:
          "bg-white border border-gray-200 rounded-lg shadow-xl mt-1 overflow-hidden z-50 min-w-full",
      },

      list: {
        className: "py-1 max-h-[220px] overflow-y-auto overscroll-contain",
      },

      item: ({ context }: any) => ({
        className: [
          "flex items-center px-2.5 h-8",
          "text-[13px] cursor-pointer transition-colors duration-100",
          context.selected
            ? "bg-primary/10 text-primary font-medium"
            : "text-gray-700 hover:bg-primary/10 hover:text-primary",
        ].join(" "),
      }),
    },


    // ── CALENDAR ──────────────────────────────────────────────────────────────
    // Icon INSIDE the input — achieved via iconDisplay="input" prop on the component.
    // The config below is tuned for <Calendar iconDisplay="input" showIcon />
    calendar: {
      root: { className: "w-full relative inline-flex items-center" },

      input: {
        className: [
          INPUT_BASE,
          "pr-8", // room for icon on the right
        ].join(" "),
      },

      inputIcon: {
        className: [
          "absolute right-3 top-1/2 -translate-y-1/2",
          "text-gray-400",
          "text-[13px]",
          "pointer-events-none", // important so input click works
        ].join(" "),
      },

      // button: {
      //   className: [
      //     "absolute right-0 top-0 h-full w-8",
      //     "flex items-center justify-center",
      //     "cursor-pointer transition-colors duration-150",
      //     "rounded-r-[6px]",
      //   ].join(" "),
      //   style: {
      //     background: "transparent !important",
      //     backgroundColor: "transparent !important",
      //     border: "none !important",
      //     boxShadow: "none !important",
      //     padding: "0 !important",
      //     color: "#9ca3af",
      //   },
      // },

      // ── Datepicker popup panel ────────────────────────────────────────────
      panel: {
        className: [
          "bg-white border border-gray-200 rounded-xl shadow-2xl",
          "p-3 mt-1 z-50",
          "w-[330px]", // compact calendar, not oversized
        ].join(" "),
      },

      header: {
        className: [
          "flex items-center justify-between",
          "mb-2 pb-2 border-b border-gray-100",
        ].join(" "),
      },

      // Header row: [prev] [title flex-1 centered] [next]
      title: {
        className: "flex items-center justify-center gap-1 flex-1",
      },

      // Month / Year title buttons — these sit inside title which is flex-1 centered
      monthTitle: {
        className: [
          "text-[13px] font-semibold text-gray-700",
          "hover:text-primary cursor-pointer",
          "transition-colors duration-100 outline-none",
          "rounded px-1.5 py-0.5 hover:bg-primary/10",
        ].join(" "),
      },

      yearTitle: {
        className: [
          "text-[13px] font-semibold text-gray-700",
          "hover:text-primary cursor-pointer",
          "transition-colors duration-100 outline-none",
          "rounded px-1.5 py-0.5 hover:bg-primary/10",
        ].join(" "),
      },

      // Prev / Next navigation buttons
      previousButton: {
        className: [
          "flex items-center justify-center w-7 h-7 rounded-md",
          "text-gray-400 hover:text-gray-700 hover:bg-gray-100",
          "cursor-pointer transition-colors duration-100 outline-none",
        ].join(" "),
      },

      nextButton: {
        className: [
          "flex items-center justify-center w-7 h-7 rounded-md",
          "text-gray-400 hover:text-gray-700 hover:bg-gray-100",
          "cursor-pointer transition-colors duration-100 outline-none",
        ].join(" "),
      },

      table: { className: "w-full border-collapse" },

      // Day-of-week header cells (Su Mo Tu ...)
      tableHeaderCell: {
        className: "p-0 pb-1 text-center",
      },

      weekHeader: {
        className: "text-[11px] text-gray-400 font-medium text-center",
      },

      // Each date cell wrapper
      tableBodyRow: { className: "" },

      day: {
        className: "p-[1px]",
      },

      // Individual date button
      dayLabel: ({ context }: any) => ({
        className: [
          "w-8 h-8 mx-auto flex items-center justify-center",
          "rounded-lg text-[12px]",
          "cursor-pointer transition-all duration-100 outline-none",

          // Default
          !context.selected && !context.disabled && !context.today
            ? "text-gray-700 hover:bg-primary/10 hover:text-primary"
            : "",

          // Today (unselected)
          context.today && !context.selected
            ? "border border-primary/50 text-primary font-semibold bg-primary/5"
            : "",

          // Selected
          context.selected
            ? "bg-primary text-white font-semibold shadow-sm hover:bg-primary/90"
            : "",

          // Disabled / other month
          context.disabled
            ? "text-gray-300 cursor-default hover:bg-transparent pointer-events-none"
            : "",

          // Other month (not grayed out in all themes — handle if needed)
          context.otherMonth ? "text-gray-300" : "",
        ].join(" "),
      }),

      // Month/year picker views
      // The wrapper containers need grid layout
      monthPicker: {
        className: "grid grid-cols-3 gap-1 p-1",
      },

      yearPicker: {
        className: "grid grid-cols-3 gap-1 p-1",
      },

      month: ({ context }: any) => ({
        className: [
          "flex items-center justify-center",
          "px-2 py-2 rounded-md text-[12px] cursor-pointer",
          "transition-colors duration-100 outline-none text-center",
          context.selected
            ? "bg-primary text-white font-semibold"
            : "text-gray-700 hover:bg-primary/10 hover:text-primary",
        ].join(" "),
      }),

      year: ({ context }: any) => ({
        className: [
          "flex items-center justify-center",
          "px-2 py-2 rounded-md text-[12px] cursor-pointer",
          "transition-colors duration-100 outline-none text-center",
          context.selected
            ? "bg-primary text-white font-semibold"
            : "text-gray-700 hover:bg-primary/10 hover:text-primary",
        ].join(" "),
      }),

      // Time picker
      timePicker: {
        className: [
          "flex items-center justify-center gap-2",
          "pt-2 mt-2 border-t border-gray-100",
        ].join(" "),
      },

      separatorContainer: {
        className: "text-gray-400 text-[13px] font-medium",
      },

      hourPicker: { className: "flex flex-col items-center gap-1" },
      minutePicker: { className: "flex flex-col items-center gap-1" },
      secondPicker: { className: "flex flex-col items-center gap-1" },
      ampmPicker: { className: "flex flex-col items-center gap-1" },

      incrementButton: {
        className: [
          "flex items-center justify-center w-7 h-7 rounded-md",
          "text-gray-400 hover:text-primary hover:bg-primary/8",
          "cursor-pointer transition-colors duration-100",
        ].join(" "),
      },

      decrementButton: {
        className: [
          "flex items-center justify-center w-7 h-7 rounded-md",
          "text-gray-400 hover:text-primary hover:bg-primary/8",
          "cursor-pointer transition-colors duration-100",
        ].join(" "),
      },

      hour: {
        className: "text-[13px] font-medium text-gray-700 w-6 text-center",
      },
      minute: {
        className: "text-[13px] font-medium text-gray-700 w-6 text-center",
      },
      second: {
        className: "text-[13px] font-medium text-gray-700 w-6 text-center",
      },
      ampm: { className: "text-[12px] font-medium text-gray-600" },

      buttonBar: {
        className: [
          "flex items-center justify-between",
          "pt-2 mt-2 border-t border-gray-100",
        ].join(" "),
      },

      todayButton: {
        className: [
          "text-[12px] font-medium text-primary",
          "hover:underline cursor-pointer",
          "transition-colors duration-100 outline-none",
        ].join(" "),
      },

      clearButton: {
        className: [
          "text-[12px] font-medium text-gray-400",
          "hover:text-gray-600 hover:underline cursor-pointer",
          "transition-colors duration-100 outline-none",
        ].join(" "),
      },
    },

    // ── INPUTSWITCH ───────────────────────────────────────────────────────────
    // PrimeReact toggles the class `p-inputswitch-checked` on the ROOT element.
    // We style via that class using Tailwind's group + group-[...] pattern.
    // The knob is a real child element (thumb) — NOT a pseudo-element — in PrimeReact v10+.
    // For v9 and below the slider IS the only element; we use a CSS-vars trick.
    inputswitch: {
      root: {
        className:
          "inline-flex items-center cursor-pointer relative select-none outline-none",
      },
      slider: ({ props }: any) => ({
        className: [
          "relative w-9 h-5 rounded-full transition-colors duration-200 ease-in-out",
          "before:content-[''] before:absolute before:top-[3px] before:left-[3px]",
          "before:w-[14px] before:h-[14px] before:rounded-full before:bg-white before:shadow-sm",
          "before:transition-transform before:duration-200 before:ease-in-out",
          props.checked
            ? "bg-primary before:translate-x-[16px]"
            : "bg-gray-300 before:translate-x-0",
        ].join(" "),
      }),
      input: {
        className: "sr-only",
      },
    },

    // ── CHECKBOX ──────────────────────────────────────────────────────────────
    checkbox: {
      root: {
        className: "inline-flex items-center cursor-pointer select-none",
      },
      box: ({ props }: any) => ({
        className: [
          "w-[15px] h-[15px] shrink-0",
          "border-2 rounded",
          "flex items-center justify-center",
          "transition-all duration-150",
          props.checked
            ? "bg-primary border-primary"
            : "bg-white border-gray-300 hover:border-primary",
          props.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        ].join(" "),
      }),
      icon: {
        className: "text-white text-[10px] font-bold leading-none",
      },
      input: { className: "sr-only" },
    },

    // ── RADIOBUTTON ───────────────────────────────────────────────────────────
    radiobutton: {
      root: {
        className: "inline-flex items-center cursor-pointer select-none",
      },
      box: ({ props }: any) => ({
        className: [
          "w-[15px] h-[15px] shrink-0",
          "border-2 rounded-full",
          "flex items-center justify-center",
          "transition-all duration-150",
          props.checked
            ? "border-primary"
            : "border-gray-300 hover:border-primary",
          props.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        ].join(" "),
      }),
      icon: ({ props }: any) => ({
        className: [
          "w-1.5 h-1.5 rounded-full",
          "transition-transform duration-150",
          props.checked ? "bg-primary scale-100" : "bg-transparent scale-0",
        ].join(" "),
      }),
      input: { className: "sr-only" },
    },

    // ── BUTTON ────────────────────────────────────────────────────────────────
    button: {
      root: ({ props }: any) => ({
        className: [
          // Base
          "inline-flex items-center justify-center",
          !props.label && props.icon ? "" : "gap-1.5",
          "rounded-[6px] font-medium cursor-pointer",
          "transition-all duration-150 active:scale-[0.98]",
          "focus:ring-2 focus:ring-offset-1",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
          "rounded-[6px] font-medium cursor-pointer outline-none",
          !props.outlined ? "border-none" : "",

          // ── Size (only when has label) ─────
          !props.label && props.icon && !props.size ? "!p-0 !w-9 !h-9" : "",
          !props.label && props.icon && props.size === "small"
            ? "!p-0 !w-7 !h-7"
            : "",
          !props.label && props.icon && props.size === "large"
            ? "!p-0 !w-11 !h-11"
            : "",

          // ── Size (labeled buttons) ─────────
          props.label && props.size === "small" ? "h-7 px-2.5 text-[11px]" : "",
          props.label && props.size === "large" ? "h-11 px-6 text-[15px]" : "",
          props.label && !props.size ? "h-9 px-4 text-[13px]" : "",
          // default size when no label and no size (icon-only default)
          !props.label && !props.size ? "text-[13px]" : "",

          // ── Solid fills ───────────────────
          !props.outlined && !props.text && !props.link && !props.severity
            ? "bg-primary hover:bg-primary/90 text-white focus:ring-primary/30"
            : "",
          !props.outlined && !props.text && props.severity === "secondary"
            ? "bg-gray-500 hover:bg-gray-600 text-white focus:ring-gray-300"
            : "",
          !props.outlined && !props.text && props.severity === "success"
            ? "bg-green-500 hover:bg-green-600 text-white focus:ring-green-300"
            : "",
          !props.outlined && !props.text && props.severity === "info"
            ? "bg-blue-500 hover:bg-blue-600 text-white focus:ring-blue-300"
            : "",
          !props.outlined && !props.text && props.severity === "warning"
            ? "bg-yellow-500 hover:bg-yellow-600 text-white focus:ring-yellow-300"
            : "",
          !props.outlined && !props.text && props.severity === "danger"
            ? "bg-red-500 hover:bg-red-600 text-white focus:ring-red-300"
            : "",
          !props.outlined && !props.text && props.severity === "contrast"
            ? "bg-gray-900 hover:bg-gray-800 text-white focus:ring-gray-400"
            : "",

          // ── Outlined ──────────────────────
          props.outlined && !props.severity
            ? "border border-primary text-primary hover:bg-primary/10 focus:ring-primary/30 bg-transparent"
            : "",
          props.outlined && props.severity === "secondary"
            ? "border border-gray-400 text-gray-600 hover:bg-gray-100 focus:ring-gray-300 bg-transparent"
            : "",
          props.outlined && props.severity === "success"
            ? "border border-green-500 text-green-600 hover:bg-green-50 focus:ring-green-300 bg-transparent"
            : "",
          props.outlined && props.severity === "info"
            ? "border border-blue-500 text-blue-600 hover:bg-blue-50 focus:ring-blue-300 bg-transparent"
            : "",
          props.outlined && props.severity === "warning"
            ? "border border-yellow-500 text-yellow-600 hover:bg-yellow-50 focus:ring-yellow-300 bg-transparent"
            : "",
          props.outlined && props.severity === "danger"
            ? "border border-red-500 text-red-600 hover:bg-red-50 focus:ring-red-300 bg-transparent"
            : "",

          // ── Text ──────────────────────────
          props.text && !props.severity
            ? "bg-transparent text-primary hover:bg-primary/10 focus:ring-primary/20 px-2"
            : "",
          props.text && props.severity === "secondary"
            ? "bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-200 px-2"
            : "",
          props.text && props.severity === "success"
            ? "bg-transparent text-green-600 hover:bg-green-50 focus:ring-green-200 px-2"
            : "",
          props.text && props.severity === "info"
            ? "bg-transparent text-blue-600 hover:bg-blue-50 focus:ring-blue-200 px-2"
            : "",
          props.text && props.severity === "warning"
            ? "bg-transparent text-yellow-600 hover:bg-yellow-50 focus:ring-yellow-200 px-2"
            : "",
          props.text && props.severity === "danger"
            ? "bg-transparent text-red-500 hover:bg-red-50 focus:ring-red-200 px-2"
            : "",

          // ── Link ──────────────────────────
          props.link
            ? "bg-transparent text-primary underline hover:bg-transparent px-0 focus:ring-primary/20"
            : "",
        ]
          .filter(Boolean)
          .join(" "),
      }),
      label: ({ props }: any) => ({
        className: [
          "font-medium tracking-[0.01em] leading-none",
          !props.label ? "hidden" : "",
        ].join(" "),
      }),
      icon: { className: "text-[14px] leading-none" },
      loadingIcon: { className: "text-[14px] animate-spin" },
      badge: { className: "ml-1 text-[10px]" },
    },

    // ── CARD ──────────────────────────────────────────────────────────────────
    card: {
      root: {
        className:
          "bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden",
      },
      body: { className: "px-5 py-4" },
      title: { className: "text-[14px] font-semibold text-gray-800 mb-1" },
      subTitle: { className: "text-[12px] text-gray-500 mb-3" },
      content: { className: "text-[13px] text-gray-600" },
      footer: {
        className:
          "px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center gap-2",
      },
    },

    // ── PANEL ─────────────────────────────────────────────────────────────────
    panel: {
      root: {
        className:
          "border border-gray-200 rounded-xl overflow-hidden shadow-sm",
      },
      header: {
        className:
          "flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200",
      },
      title: { className: "text-[13px] font-semibold text-gray-700" },
      content: { className: "px-4 py-4 text-[13px] text-gray-600" },
      toggler: {
        className:
          "p-1 rounded-lg hover:bg-gray-200 text-gray-500 cursor-pointer transition-colors",
      },
      togglerIcon: { className: "text-[12px]" },
    },

    // ── DIALOG ────────────────────────────────────────────────────────────────
    dialog: {
      root: {
        className: "bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl shadow-2xl w-full max-w-lg mx-4",
      },
      mask: {
        className: "backdrop-blur-[2px] bg-gray-900/40",
      },
      header: {
        className:
          "flex items-center justify-between px-5 py-4 border-b border-white/20 bg-transparent",
      },
      title: { className: "text-[14px] font-semibold text-gray-800" },
      content: { className: "px-5 py-4 text-[13px] text-gray-600 bg-transparent" },
      footer: {
        className:
          "flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-white/20 bg-white/40 rounded-b-2xl",
      },
      closeButton: {
        className: [
          "p-1 rounded-lg hover:bg-gray-100",
          "text-gray-400 hover:text-gray-600",
          "transition-colors cursor-pointer outline-none",
        ].join(" "),
      },
    },

    // ── CONFIRMDIALOG ─────────────────────────────────────────────────────────
    confirmdialog: {
      root: {
        className: "bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4",
      },
      header: {
        className:
          "flex items-center justify-between px-5 py-4 border-b border-gray-100",
      },
      title: { className: "text-[14px] font-semibold text-gray-800" },
      content: {
        className: "px-5 py-4 flex items-start gap-3 text-[13px] text-gray-600",
      },
      icon: { className: "text-xl text-secondary shrink-0 mt-0.5" },
      message: { className: "text-[13px] text-gray-600" },
      footer: {
        className:
          "flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-gray-100 bg-gray-50 rounded-b-2xl",
      },
      rejectButton: {
        className: [
          "h-9 px-4 text-[13px] font-medium",
          "text-gray-600 bg-white border border-gray-200 rounded-[6px]",
          "hover:bg-gray-50 transition-colors cursor-pointer outline-none",
        ].join(" "),
      },
      acceptButton: {
        className: [
          "h-9 px-4 text-[13px] font-medium",
          "text-white bg-primary rounded-[6px]",
          "hover:bg-primary/90 transition-colors cursor-pointer outline-none",
        ].join(" "),
      },
    },

    // ── TOAST ─────────────────────────────────────────────────────────────────
    toast: {
      root: { className: "fixed top-4 right-4 z-50 flex flex-col p-0" },
      message: ({ props }: any) => ({
        className: [
          "relative rounded-xl shadow-lg",
          "flex items-start gap-2 p-1",
          "min-w-[280px] max-w-xs border",
          "text-[13px]",
          props.severity === "success" &&
          "bg-green-50 border-green-200 text-green-900",
          props.severity === "error" && "bg-red-50 border-red-200 text-red-900",
          props.severity === "warn" &&
          "bg-yellow-50 border-yellow-200 text-yellow-900",
          props.severity === "info" &&
          "bg-blue-50 border-blue-200 text-blue-900",
        ]
          .filter(Boolean)
          .join(" "),
      }),
      content: { className: "flex items-start w-full gap-3 !p-0" },
      text: {
        className: "flex flex-col flex-1",
      },
      summary: { className: "text-[13px] font-semibold" },
      detail: { className: "text-[12px] opacity-75 mt-0.5" },
      icon: ({ props }: any) => ({
        className: [
          "text-[16px] mt-0.5 shrink-0",
          props.severity === "success" && "pi pi-check-circle text-green-500",
          props.severity === "error" && "pi pi-times-circle text-red-500",
          props.severity === "warn" &&
          "pi pi-exclamation-triangle text-yellow-500",
          props.severity === "info" && "pi pi-info-circle text-blue-500",
        ]
          .filter(Boolean)
          .join(" "),
      }),
      closeButton: {
        className:
          "ml-auto self-start text-gray-400 hover:text-gray-600 cursor-pointer",
      },
      closeIcon: { className: "pi pi-times text-[11px]" },
    },

    // ── DATATABLE ─────────────────────────────────────────────────────────────
    datatable: {
      root: { className: "w-full" },
      wrapper: {
        className:
          "overflow-x-auto rounded-xl border border-gray-200 shadow-sm",
      },
      table: { className: "w-full border-collapse text-[13px]" },
      header: {
        className: "px-4 py-3 bg-gray-50 border-b border-gray-200 rounded-t-xl",
      },
      column: {
        headerCell: {
          className: [
            "px-4 py-3 text-left",
            "text-[11px] font-semibold text-gray-500 uppercase tracking-wider",
            "bg-gray-50 border-b border-gray-200",
          ].join(" "),
        },
        bodyCell: { className: "px-4 py-2.5 text-[13px] text-gray-700" },
        sortIcon: { className: "ml-1 text-gray-400 text-[11px]" },
        headerContent: { className: "flex items-center gap-1" },
      },
      bodyRow: {
        className:
          "border-b border-gray-100 hover:bg-primary/4 transition-colors",
      },
      emptyMessage: {
        className: "px-4 py-8 text-center text-[13px] text-gray-400",
      },
      loadingOverlay: {
        className:
          "absolute inset-0 bg-white/70 flex items-center justify-center",
      },
    },

    // ── PAGINATOR ─────────────────────────────────────────────────────────────
    paginator: {
      root: {
        className:
          "flex items-center justify-center gap-2 px-4 py-2.5 bg-white border-t border-gray-200",
      },
      firstPageButton: {
        className:
          "w-7 h-7 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer",
      },
      prevPageButton: {
        className:
          "w-7 h-7 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer",
      },
      nextPageButton: {
        className:
          "w-7 h-7 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer",
      },
      lastPageButton: {
        className:
          "w-7 h-7 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer",
      },
      pageButton: ({ context }: any) => ({
        className: [
          "!w-7 !h-7 flex items-center justify-center rounded-md text-[12px] cursor-pointer transition-colors",
          context.active
            ? "bg-primary text-white font-semibold"
            : "text-gray-600 hover:bg-gray-100",
        ].join(" "),
      }),
      current: { className: "text-[12px] text-gray-400 mx-2" },
    },

    // ── TABVIEW ───────────────────────────────────────────────────────────────
    tabview: {
      root: { className: "w-full" },
      navContainer: { className: "border-b border-gray-200 bg-gray-50/50" },
      nav: { className: "flex -mb-px" },
      panelContainer: { className: "p-0" },
      inkbar: { className: "hidden" },
    },

    tabpanel: {
      header: ({ context }: any) => ({
        className: context?.selected || context?.active ? "bg-primary rounded-t-lg" : "bg-transparent mx-0.5 rounded-t-lg"
      }),
      headerAction: ({ context }: any) => ({
        className: [
          "flex items-center gap-2 px-6 py-4",
          "text-[13px] font-bold border-b-2 -mb-[2px]",
          "transition-all duration-200 cursor-pointer outline-none relative z-10",
          context?.selected || context?.active
            ? "!text-white !border-primary !bg-primary rounded-t-lg shadow-inner"
            : "text-gray-500 border-2 border-primary my-2 mx-1 bg-white/40 rounded-t-lg hover:text-primary hover:border-primary/60 hover:bg-white",
        ].join(" "),
      }),
      content: { className: "text-[13px] text-gray-600" },
    },

    // ── ACCORDION ─────────────────────────────────────────────────────────────
    accordion: {
      root: {
        className:
          "w-full border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-200",
      },
    },

    accordiontab: {
      root: { className: "" },
      headerAction: {
        className: [
          "w-full flex items-center justify-between",
          "px-4 py-3 text-[13px] font-medium text-gray-700",
          "bg-white hover:bg-gray-50",
          "transition-colors duration-150 cursor-pointer outline-none",
        ].join(" "),
      },
      headerIcon: { className: "text-[11px] text-gray-400" },
      content: {
        className:
          "px-4 py-3.5 text-[13px] text-gray-600 bg-white border-t border-gray-100",
      },
    },

    // ── MENU ──────────────────────────────────────────────────────────────────
    menu: {
      root: {
        className:
          "bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden py-1 min-w-[160px]",
      },
      menuitem: { className: "" },
      content: {
        className: "hover:bg-primary/8 hover:text-primary transition-colors",
      },
      action: {
        className:
          "flex items-center gap-2 px-3 py-2 text-[13px] text-gray-700 cursor-pointer outline-none",
      },
      icon: { className: "text-[13px] text-gray-400" },
      label: { className: "flex-1 text-[13px]" },
      separator: { className: "my-1 border-t border-gray-100" },
      submenuHeader: {
        className:
          "px-3 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider",
      },
    },

    // ── SLIDER ────────────────────────────────────────────────────────────────
    slider: {
      root: {
        className:
          "relative w-full h-1.5 bg-gray-200 rounded-full cursor-pointer",
      },
      range: { className: "absolute h-full bg-primary rounded-full" },
      handle: {
        className: [
          "absolute top-1/2 -translate-y-1/2 -translate-x-1/2",
          "w-4 h-4 bg-white border-2 border-primary rounded-full shadow-sm",
          "cursor-grab active:cursor-grabbing outline-none",
          "focus:ring-2 focus:ring-primary/30",
          "transition-shadow duration-150",
        ].join(" "),
      },
    },

    // ── PROGRESSBAR ───────────────────────────────────────────────────────────
    progressbar: {
      root: {
        className: "w-full h-1.5 bg-gray-100 rounded-full overflow-hidden",
      },
      value: {
        className: "h-full bg-primary rounded-full transition-all duration-500",
      },
      label: { className: "sr-only" },
    },

    // ── BADGE ─────────────────────────────────────────────────────────────────
    badge: {
      root: {
        className:
          "inline-flex items-center justify-center bg-primary text-white text-[11px] font-semibold rounded-full px-1.5 py-0.5 min-w-[18px] leading-none",
      },
    },

    // ── TAG ───────────────────────────────────────────────────────────────────
    tag: {
      root: ({ props }: any) => ({
        className: [
          // BASE
          "inline-flex items-center gap-1.5",
          "text-[11px] font-medium leading-none",
          "rounded-full px-3 py-1",
          "whitespace-nowrap",

          // DEFAULT (PRIMARY)
          !props.severity ? "bg-primary text-white shadow-sm" : "",

          // SUCCESS
          props.severity === "success" ? "bg-green-100 text-green-700" : "",

          // DANGER
          props.severity === "danger" ? "bg-red-100 text-red-600" : "",

          // INFO
          props.severity === "info" ? "bg-blue-100 text-blue-600" : "",

          // WARNING
          props.severity === "warning" ? "bg-yellow-100 text-yellow-700" : "",

          // CONTRAST
          props.severity === "contrast" ? "bg-gray-800 text-white" : "",
        ]
          .filter(Boolean)
          .join(" "),
      }),

      value: {
        className: "leading-none",
      },

      icon: {
        className: "text-[11px]",
      },
    },

    // ── CHIP ──────────────────────────────────────────────────────────────────
    chip: {
      root: {
        className:
          "inline-flex items-center gap-1.5 bg-gray-100 text-gray-700 text-[12px] rounded-full px-3 py-1",
      },
      label: { className: "text-[12px] leading-none" },
      icon: { className: "text-[12px] text-gray-500" },
      removeIcon: {
        className:
          "text-gray-400 hover:text-gray-600 cursor-pointer transition-colors ml-0.5 text-[11px]",
      },
    },

    // ── AVATAR ────────────────────────────────────────────────────────────────
    avatar: {
      root: {
        className:
          "inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/15 text-primary font-semibold text-[12px] overflow-hidden",
      },
      label: { className: "text-[12px] font-medium" },
      icon: { className: "text-[14px]" },
    },

    // ── SKELETON ──────────────────────────────────────────────────────────────
    skeleton: {
      root: { className: "bg-gray-200 rounded-md animate-pulse" },
    },

    // ── DIVIDER ───────────────────────────────────────────────────────────────
    divider: {
      root: ({ props }: any) => ({
        className: [
          "flex items-center my-3 w-full",

          props.align === "left" && "justify-start",
          props.align === "right" && "justify-end",
          (!props.align || props.align === "center") && "justify-center",

          props.content
            ? "gap-3 before:flex-1 before:h-px before:bg-gray-200 after:flex-1 after:h-px after:bg-gray-200"
            : "h-px bg-gray-200",
        ]
          .filter(Boolean)
          .join(" "),
      }),

      content: {
        className: "text-[11px] text-gray-400 whitespace-nowrap",
      },
    },

    // ── BREADCRUMB ────────────────────────────────────────────────────────────
    breadcrumb: {
      root: { className: "flex items-center gap-1 text-[12px]" },
      menu: { className: "flex items-center gap-1" },
      menuitem: { className: "flex items-center gap-1" },
      action: {
        className:
          "text-gray-500 hover:text-primary transition-colors cursor-pointer",
      },
      separator: { className: "text-gray-300 mx-0.5" },
    },

    // ── TOOLTIP ───────────────────────────────────────────────────────────────
    tooltip: {
      root: { className: "z-50 absolute" },
      arrow: { className: "hidden" },
      text: {
        className:
          "bg-gray-800 text-white text-[11px] rounded-lg px-2 py-1.5 shadow-lg max-w-[200px] leading-snug",
      },
    },

    // ── STEPS ─────────────────────────────────────────────────────────────────
    steps: {
      root: { className: "w-full" },
      menu: { className: "flex items-center" },
      menuitem: { className: "flex-1 relative flex items-center" },
      action: {
        className:
          "flex flex-col items-center gap-1.5 cursor-pointer outline-none",
      },
      step: ({ context }: any) => ({
        className: [
          "w-7 h-7 flex items-center justify-center rounded-full border-2",
          "text-[12px] font-semibold",
          "transition-all duration-200",
          context.active
            ? "bg-primary border-primary text-white"
            : context.completed
              ? "bg-primary/15 border-primary text-primary"
              : "border-gray-200 text-gray-400 bg-white",
        ].join(" "),
      }),
      label: ({ context }: any) => ({
        className: [
          "text-[11px] font-medium",
          context.active ? "text-primary" : "text-gray-400",
        ].join(" "),
      }),
    },


    // ── TIMELINE ──────────────────────────────────────────────────────────────
    timeline: {
      root: ({ props }: any) => ({
        className: [
          "flex grow",
          props.layout === "vertical" ? "flex-col" : "flex-row flex-1",
        ].join(" "),
      }),
      event: ({ props, context }: any) => ({
        className: [
          "flex relative min-h-[80px]",
          props.layout === "vertical" ? "flex-row" : "flex-col flex-1",
          props.align === "alternate" && context.index % 2 !== 0 ? "flex-row-reverse" : ""
        ].join(" "),
      }),
      opposite: ({ props, context }: any) => ({
        className: [
          "flex-1 px-4 py-2",
          props.align === "left" ? "text-right" : "",
          props.align === "right" ? "text-left" : "",
          props.align === "alternate" ? "w-1/2" : "",
          props.align === "alternate" && context.index % 2 === 0 ? "text-right" : "text-left",
        ].join(" "),
      }),
      separator: ({ props }: any) => ({
        className: [
          "flex items-center flex-initial shrink-0",
          props.layout === "vertical" ? "flex-col" : "flex-row",
        ].join(" "),
      }),
      marker: {
        className: [
          "flex items-center justify-center rounded-full w-4 h-4 bg-primary text-white z-10 shadow-sm"
        ].join(" ")
      },
      connector: ({ props }: any) => ({
        className: [
          "bg-gray-200 w-[2px] grow",
          props.layout === "vertical" ? "h-full" : "w-full h-[2px]",
        ].join(" "),
      }),
      content: ({ props, context }: any) => ({
        className: [
          "flex-1 px-4 py-2",
          props.align === "left" ? "text-left" : "",
          props.align === "right" ? "text-right" : "",
          props.align === "alternate" ? "w-1/2" : "",
          props.align === "alternate" && context.index % 2 === 0 ? "text-left" : "text-right",
        ].join(" "),
      }),
    },
  },

  { mergeSections: true, mergeProps: true },
);

// ─────────────────────────────────────────────────────────────────────────────
// USAGE
// Wrap your PrimeReact app with PrimeReactProvider and pass pt={ptConfig}:
//
//   import { PrimeReactProvider } from "primereact/api";
//   import { ptConfig } from "./ptConfig";
//
//   <PrimeReactProvider value={{ pt: ptConfig, ripple: true }}>
//     <App />
//   </PrimeReactProvider>
//
// For Calendar with icon inside input, add:
//   <Calendar showIcon iconDisplay="input" ... />
//
// For InputSwitch, pass the checked prop so the slider class fn receives it:
//   <InputSwitch checked={val} onChange={...} />
// ─────────────────────────────────────────────────────────────────────────────
