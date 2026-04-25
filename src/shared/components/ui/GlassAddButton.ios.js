import React from "react";
import { BlurView } from "expo-blur";
import { supportsDenseGlassBlur } from "@shared/platform/platformCapabilities";
import GlassAddButtonBase from "./GlassAddButton.shared";

const GlassAddButton = React.memo((props) => (
  <GlassAddButtonBase
    {...props}
    supportsDenseBlur={supportsDenseGlassBlur}
    BlurComponent={BlurView}
  />
));

GlassAddButton.displayName = "GlassAddButton";

export default GlassAddButton;
