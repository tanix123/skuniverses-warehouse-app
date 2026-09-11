import React from 'react';
import InventoryScreen from './InventoryScreen';
import type {BoxLabelInfo} from '../types';

interface Props {
  onBoxLoaded?: (box: BoxLabelInfo) => void;
  onLogout: () => void;
}

export default function WorkspaceScreen({onLogout}: Props) {
  return <InventoryScreen onLogout={onLogout} />;
}
