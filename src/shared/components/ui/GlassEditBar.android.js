import GlassEditBarBase, {
  EDIT_BAR_BTN,
  EDIT_BAR_DIVIDER,
  EDIT_BAR_TEXT,
} from "./GlassEditBar.shared";

export { EDIT_BAR_BTN, EDIT_BAR_DIVIDER, EDIT_BAR_TEXT };

export default function GlassEditBar(props) {
  return <GlassEditBarBase {...props} includeSurfaceFill />;
}
