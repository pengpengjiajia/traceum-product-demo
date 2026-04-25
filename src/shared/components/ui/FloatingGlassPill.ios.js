import React from "react";
import { BlurView } from "expo-blur";
import { supportsDenseGlassBlur } from "@shared/platform/platformCapabilities";
import FloatingGlassPillBase from "./FloatingGlassPill.shared";

const FloatingGlassPill = React.memo((props) => (
  <FloatingGlassPillBase
    {...props}
    supportsDenseBlur={supportsDenseGlassBlur}
    BlurComponent={BlurView}
  />
));

FloatingGlassPill.displayName = "FloatingGlassPill";

export default FloatingGlassPill;
