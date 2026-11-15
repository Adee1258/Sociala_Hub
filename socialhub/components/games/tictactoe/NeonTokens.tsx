import React from 'react';
import { View, StyleSheet } from 'react-native';

interface NeonTokenProps {
  size?: number;
}

/**
 * NeonX — Vivid neon tube X in Electric Cyan.
 * Triple-layered: outer halo blur → primary tube → white-hot core.
 */
export const NeonX: React.FC<NeonTokenProps> = ({ size = 56 }) => {
  const tube = Math.max(8, Math.round(size * 0.155));
  const core = Math.max(3, Math.round(size * 0.055));
  const len  = Math.round(size * 0.92);
  const halo = tube + 10;

  return (
    <View style={[{ width: size, height: size }, styles.center]}>
      {/* ── Outer atmospheric halo (blurred glow) ── */}
      <View style={[styles.abs, { width: halo, height: len + 6, borderRadius: halo / 2, transform: [{ rotate: '45deg' }], backgroundColor: 'rgba(0,229,255,0.18)', shadowColor: '#00E5FF', shadowRadius: 22, shadowOpacity: 1 }]} />
      <View style={[styles.abs, { width: halo, height: len + 6, borderRadius: halo / 2, transform: [{ rotate: '-45deg' }], backgroundColor: 'rgba(0,229,255,0.18)', shadowColor: '#00E5FF', shadowRadius: 22, shadowOpacity: 1 }]} />

      {/* ── Mid glow layer ── */}
      <View style={[styles.abs, { width: tube + 4, height: len + 2, borderRadius: (tube + 4) / 2, transform: [{ rotate: '45deg' }], backgroundColor: 'rgba(0,229,255,0.5)', shadowColor: '#00E5FF', shadowRadius: 12, shadowOpacity: 1 }]} />
      <View style={[styles.abs, { width: tube + 4, height: len + 2, borderRadius: (tube + 4) / 2, transform: [{ rotate: '-45deg' }], backgroundColor: 'rgba(0,229,255,0.5)', shadowColor: '#00E5FF', shadowRadius: 12, shadowOpacity: 1 }]} />

      {/* ── Primary cyan neon tube ── */}
      <View style={[styles.abs, { width: tube, height: len, borderRadius: tube / 2, transform: [{ rotate: '45deg' }], backgroundColor: '#00CFEE', borderColor: '#6EF9FF', borderWidth: 1, shadowColor: '#00E5FF', shadowRadius: 8, shadowOpacity: 0.95, elevation: 8 }]} />
      <View style={[styles.abs, { width: tube, height: len, borderRadius: tube / 2, transform: [{ rotate: '-45deg' }], backgroundColor: '#00CFEE', borderColor: '#6EF9FF', borderWidth: 1, shadowColor: '#00E5FF', shadowRadius: 8, shadowOpacity: 0.95, elevation: 8 }]} />

      {/* ── Inner white-hot core ── */}
      <View style={[styles.abs, { width: core, height: len - 4, borderRadius: core / 2, transform: [{ rotate: '45deg' }], backgroundColor: '#FFFFFF', opacity: 0.9 }]} />
      <View style={[styles.abs, { width: core, height: len - 4, borderRadius: core / 2, transform: [{ rotate: '-45deg' }], backgroundColor: '#FFFFFF', opacity: 0.9 }]} />
    </View>
  );
};

/**
 * NeonO — Vivid neon tube O in Electric Magenta.
 * Triple-layered: outer halo ring → primary tube ring → white-hot core ring.
 */
export const NeonO: React.FC<NeonTokenProps> = ({ size = 56 }) => {
  const outerDiam = Math.round(size * 0.9);
  const bw        = Math.max(8, Math.round(size * 0.155));
  const coreBw    = Math.max(2.5, Math.round(size * 0.045));
  const haloBw    = bw + 8;

  return (
    <View style={[{ width: size, height: size }, styles.center]}>
      {/* ── Outer atmospheric halo ring ── */}
      <View style={[styles.abs, styles.ring, { width: outerDiam + 10, height: outerDiam + 10, borderRadius: (outerDiam + 10) / 2, borderWidth: haloBw, borderColor: 'rgba(255,0,229,0.2)', shadowColor: '#FF00E5', shadowRadius: 22, shadowOpacity: 1 }]} />

      {/* ── Mid glow ring ── */}
      <View style={[styles.abs, styles.ring, { width: outerDiam + 4, height: outerDiam + 4, borderRadius: (outerDiam + 4) / 2, borderWidth: bw + 4, borderColor: 'rgba(255,0,229,0.45)', shadowColor: '#FF00E5', shadowRadius: 12, shadowOpacity: 1 }]} />

      {/* ── Primary magenta neon tube ring ── */}
      <View style={[styles.abs, styles.ring, { width: outerDiam, height: outerDiam, borderRadius: outerDiam / 2, borderWidth: bw, borderColor: '#FF00E5', shadowColor: '#FF00E5', shadowRadius: 8, shadowOpacity: 0.95, elevation: 8 }]} />

      {/* ── Inner white-hot core ring ── */}
      <View style={[styles.abs, styles.ring, { width: outerDiam - bw + 2, height: outerDiam - bw + 2, borderRadius: (outerDiam - bw + 2) / 2, borderWidth: coreBw, borderColor: 'rgba(255,210,255,0.88)' }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  abs:    { position: 'absolute' },
  ring:   { backgroundColor: 'transparent' },
});
