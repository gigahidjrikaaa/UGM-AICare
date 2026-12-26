"use client";

import { MotionConfig } from "framer-motion";
import { SessionProvider } from "next-auth/react";
import React from "react";
import { I18nProvider } from "@/i18n/I18nProvider";
import SessionSync from "./SessionSync";

type Props = {
  children: React.ReactNode;
};

const ClientProvider = ({ children }: Props) => {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider storageKey="app_locale">
        <SessionProvider refetchInterval={300} refetchOnWindowFocus>
          <SessionSync />
          {children}
        </SessionProvider>
      </I18nProvider>
    </MotionConfig>
  );
};

export default ClientProvider;