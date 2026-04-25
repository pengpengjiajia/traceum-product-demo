import React from "react";
import GlassEditBarBase from "./GlassEditBar.shared";

export { EDIT_BAR_BTN, EDIT_BAR_DIVIDER, EDIT_BAR_TEXT } from "./GlassEditBar.shared";

const GlassEditBar = React.memo((props) => (
  <GlassEditBarBase {...props} includeSurfaceFill />
));

GlassEditBar.displayName = "GlassEditBar";

export default GlassEditBar;
