// One accent colour and neutral greys, shared by naive-ui and the toast helper.
const accent = "#6D28D9";
const focusRing = "0 0 0 3px rgba(109, 40, 217, 0.15)";

export const themeOverrides = {
  common: {
    primaryColor: accent,
    primaryColorHover: "#7C3AED",
    primaryColorPressed: "#5B21B6",
    primaryColorSuppl: "#7C3AED",
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: "15px",
    fontSizeMedium: "15px",
    fontSizeLarge: "15px",
    textColorBase: "#1d1d1f",
    textColor1: "#1d1d1f",
    textColor2: "#3a3a3d",
    textColor3: "#68686e",
    placeholderColor: "#a1a1a6",
    borderColor: "#e5e5ea",
    dividerColor: "#f0f0f3",
    borderRadius: "10px",
    borderRadiusSmall: "8px",
    heightMedium: "40px",
    heightLarge: "44px",
  },
  Button: {
    fontWeight: "500",
    paddingLarge: "0 22px",
    heightLarge: "44px",
    opacityDisabled: "0.4",
  },
  Input: {
    border: "1px solid #d9d9de",
    borderHover: "1px solid #b9b9c0",
    borderFocus: `1px solid ${accent}`,
    boxShadowFocus: focusRing,
    paddingMedium: "0 12px",
  },
  Select: {
    peers: {
      InternalSelection: {
        border: "1px solid #d9d9de",
        borderHover: "1px solid #b9b9c0",
        borderActive: `1px solid ${accent}`,
        borderFocus: `1px solid ${accent}`,
        boxShadowActive: focusRing,
        boxShadowFocus: focusRing,
      },
    },
  },
  DataTable: {
    thColor: "#fafafa",
    thTextColor: "#68686e",
    thFontWeight: "600",
    tdColorHover: "#f7f7f9",
    borderColor: "#f0f0f3",
    borderRadius: "12px",
    thPaddingMedium: "12px 16px",
    tdPaddingMedium: "14px 16px",
    fontSizeMedium: "14px",
  },
  Switch: { railColorActive: accent },
  Pagination: { itemBorderRadius: "8px" },
  Dialog: { borderRadius: "16px" },
};
