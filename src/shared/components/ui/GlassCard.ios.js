import React from "react";
import { BlurView } from "expo-blur";
import GlassCardBase from "./GlassCard.shared";

const GlassCard = React.memo((props) => <GlassCardBase {...props} BlurComponent={BlurView} />);

GlassCard.displayName = "GlassCard";

export default GlassCard;
