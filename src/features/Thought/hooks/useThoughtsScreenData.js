import { useCallback, useEffect, useState } from "react";
import {
  getAllCategoryBoards,
  getAllNodes,
  getDiaries,
  getHabitLinkedItems,
} from "@shared/database";

export default function useThoughtsScreenData({
  currentPile,
  isHabitDetailVisible,
  selectedPlan,
}) {
  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]);
  const [categoryBoards, setCategoryBoards] = useState([]);
  const [selectedPlanItems, setSelectedPlanItems] = useState([]);

  const loadDiaries = useCallback(async () => {
    const data = await getDiaries();
    setDiaries(data);
  }, []);

  const loadCategoryBoards = useCallback(async () => {
    const boards = await getAllCategoryBoards();
    setCategoryBoards(boards);
  }, []);

  const loadThoughts = useCallback(async () => {
    const parentId = currentPile ? currentPile.id : null;
    const data = await getAllNodes(parentId);
    setThoughts(data.filter((item) => item.type !== "board"));
  }, [currentPile]);

  useEffect(() => {
    let isCancelled = false;

    const loadLinkedItems = async () => {
      if (!isHabitDetailVisible || !selectedPlan) {
        setSelectedPlanItems([]);
        return;
      }

      try {
        const items = await getHabitLinkedItems(selectedPlan.id);
        if (!isCancelled) {
          setSelectedPlanItems(items);
        }
      } catch (error) {
        console.error("加载关联实体失败:", error);
        if (!isCancelled) {
          setSelectedPlanItems([]);
        }
      }
    };

    void loadLinkedItems();

    return () => {
      isCancelled = true;
    };
  }, [isHabitDetailVisible, selectedPlan]);

  return {
    diaries,
    thoughts,
    categoryBoards,
    selectedPlanItems,
    setSelectedPlanItems,
    loadDiaries,
    loadCategoryBoards,
    loadThoughts,
  };
}
