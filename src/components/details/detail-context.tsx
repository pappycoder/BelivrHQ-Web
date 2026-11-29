"use client";
import { createContext, useContext } from "react";
export const DetailPresentationContext = createContext(false);
export function useDetailPresentation() { return useContext(DetailPresentationContext); }
