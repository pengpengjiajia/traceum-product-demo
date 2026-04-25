import React from "react";
import FloatingGlassPillBase from "./FloatingGlassPill.shared";

const FloatingGlassPill = React.memo((props) => <FloatingGlassPillBase {...props} />);

FloatingGlassPill.displayName = "FloatingGlassPill";

export default FloatingGlassPill;
