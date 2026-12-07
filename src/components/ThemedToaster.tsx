import { Toaster } from "sonner";
import { useTheme } from "../lib/theme";

/** Sonner, following the app's light/dark switch. Styled in index.css (.gen-toast). */
export default function ThemedToaster() {
  return (
    <Toaster
      theme={useTheme()}
      position="top-center"
      offset={20}
      mobileOffset={{ top: 64 }}
      gap={8}
      toastOptions={{ className: "gen-toast" }}
    />
  );
}
