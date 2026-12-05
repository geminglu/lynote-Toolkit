import type { TFunction } from "i18next";
import { useMemo } from "react";
export function useToolMessages<T>(create: (t: TFunction) => T, t: TFunction) {
  return useMemo(() => create(t), [create, t]);
}
