// Toasts that work outside components too, styled with the app theme.
import { createDiscreteApi } from "naive-ui";
import { themeOverrides } from "@/theme";

const { message } = createDiscreteApi(["message"], {
  configProviderProps: { themeOverrides },
  messageProviderProps: { placement: "top", duration: 3500 },
});

export { message };
