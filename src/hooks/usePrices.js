// Hook nhận giá theo thời gian thực (sổ tay React mục 13: Mount → đăng ký, Unmount → hủy).
import { useEffect, useState } from "react";
import { getSnapshot, subscribe } from "../services/priceApi.js";

export default function usePrices() {
  const [snapshot, setSnapshot] = useState(getSnapshot);

  useEffect(() => {
    // Mount: đăng ký nhận giá
    const unsubscribe = subscribe(setSnapshot);
    // Unmount: hủy đăng ký để không rò rỉ bộ hẹn giờ
    return unsubscribe;
  }, []);

  return snapshot;
}
