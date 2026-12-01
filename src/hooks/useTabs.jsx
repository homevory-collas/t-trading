import { useState } from "react";

export function useTabs(_tabs, defaultValue) {
  const [activeTab, setActiveTab] = useState(defaultValue);
  return { activeTab, setActiveTab };
}
