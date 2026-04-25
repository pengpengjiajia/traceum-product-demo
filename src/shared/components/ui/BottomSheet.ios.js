import React from "react";
import BottomSheetBase from "./BottomSheet.shared";

const KEYBOARD_EVENTS = {
  show: "keyboardWillShow",
  hide: "keyboardWillHide",
};

export default function BottomSheet(props) {
  return <BottomSheetBase {...props} keyboardEvents={KEYBOARD_EVENTS} />;
}
