import React from 'react';
import { Screen } from './Screen';
import { ScreenHeader } from './ScreenHeader';

interface InfoScreenShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const InfoScreenShell = ({ title, subtitle, children }: InfoScreenShellProps) => (
  <Screen scroll>
    <ScreenHeader title={title} subtitle={subtitle} />
    {children}
  </Screen>
);
