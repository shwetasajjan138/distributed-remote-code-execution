import React from 'react';
import { Sidebar } from './Sidebar';
import { AuthUser } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: AuthUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  activeProblemTitle?: string;
  onRunQuickCode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = (props) => {
  return <Sidebar {...props} />;
};
