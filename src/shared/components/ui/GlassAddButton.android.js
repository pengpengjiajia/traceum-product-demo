import React from "react";
import GlassAddButtonBase from "./GlassAddButton.shared";

const GlassAddButton = React.memo((props) => <GlassAddButtonBase {...props} />);

GlassAddButton.displayName = "GlassAddButton";

export default GlassAddButton;
