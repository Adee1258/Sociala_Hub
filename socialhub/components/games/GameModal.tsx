/**
 * GameModal.tsx — True Full-Screen Game Container
 *
 * - Covers 100% of screen including status bar
 * - No bottom-sheet, no slide-up animation — game opens instantly
 * - Pure black background so game background shows cleanly
 * - No header/title bar — GameShell handles all controls inside
 */

import React from 'react';
import { StyleSheet, View, Modal, StatusBar } from 'react-native';

interface GameModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Kept for backward compat — no longer changes appearance */
  darkMode?: boolean;
  title?: string;
}

export default function GameModal({
  visible,
  children,
}: GameModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      hardwareAccelerated
      presentationStyle="fullScreen"
    >
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View style={styles.root}>
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
