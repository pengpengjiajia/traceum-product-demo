import React from "react";
import { InputAccessoryView } from "react-native";

import KeyboardMarkdownAccessoryBase from "./KeyboardMarkdownAccessory.shared";
import { supportsKeyboardAccessory } from "@shared/platform/platformCapabilities";

export default function KeyboardMarkdownAccessory(props) {
  const { iosAccessoryId } = props;
  const renderAccessory =
    supportsKeyboardAccessory && iosAccessoryId
      ? (toolbar) => <InputAccessoryView nativeID={iosAccessoryId}>{toolbar}</InputAccessoryView>
      : null;

  return <KeyboardMarkdownAccessoryBase {...props} renderAccessory={renderAccessory} />;
}
