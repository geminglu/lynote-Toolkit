"use client";

import {
  createContext,
  useContext,
  type FC,
  type PropsWithChildren,
} from "react";

import { useSubnetCalculator } from "./hooks/useSubnetCalculator";

const SubnetCalculatorContext = createContext<ReturnType<
  typeof useSubnetCalculator
> | null>(null);

export const SubnetCalculatorProvider: FC<PropsWithChildren> = ({
  children,
}) => {
  const value = useSubnetCalculator();
  return (
    <SubnetCalculatorContext.Provider value={value}>
      {children}
    </SubnetCalculatorContext.Provider>
  );
};

export function useSubnetCalculatorContext() {
  const context = useContext(SubnetCalculatorContext);
  if (!context) throw new Error("SubnetCalculatorProvider is required.");
  return context;
}
