import React from "react";
import { BlurView } from "expo-blur";
import GlassEditBarBase from "./GlassEditBar.shared";

export { EDIT_BAR_BTN, EDIT_BAR_DIVIDER, EDIT_BAR_TEXT } from "./GlassEditBar.shared";

const GlassEditBar = React.memo((props) => (
  <GlassEditBarBase {...props} BlurComponent={BlurView} />
));

GlassEditBar.displayName = "GlassEditBar";

export default GlassEditBar;
