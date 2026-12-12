"use client";
import { createContext, useContext } from "react";
import type { Language } from "../lib/invitation";
export const LanguageContext = createContext<Language>("ar");
export const useInitialLanguage = () => useContext(LanguageContext);
