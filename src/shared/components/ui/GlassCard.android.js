import React from "react";
import GlassCardBase from "./GlassCard.shared";

const GlassCard = React.memo((props) => <GlassCardBase {...props} />);

GlassCard.displayName = "GlassCard";

export default GlassCard;
