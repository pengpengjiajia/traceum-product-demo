import React from "react";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const WarehouseBackground = ({ warehouseGradientColors }) => (
  <LinearGradient
    colors={warehouseGradientColors}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={StyleSheet.absoluteFill}
  />
);

export default React.memo(WarehouseBackground);
