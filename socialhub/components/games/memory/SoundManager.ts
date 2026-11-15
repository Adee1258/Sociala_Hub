/**
 * SoundManager.ts — Haptic-based sound simulation for Memory Match.
 *
 * Uses expo-haptics to create distinct tactile patterns for each sound event.
 * Pattern: rapid sequences of impacts simulate different "sounds".
 */

import * as Haptics from 'expo-haptics';

export type SoundEvent =
  | 'cardFlip'       // soft click
  | 'match'          // pleasant chime (ascending per combo)
  | 'mismatch'       // error buzz
  | 'timerWarning'   // tick tick (< 10s)
  | 'win'            // fanfare
  | 'lose'           // descending tone
  | 'combo'          // special combo hit
  | 'hint'           // magical sparkle
  | 'powerUp'        // power-up activation
  | 'zoneTransition'; // whoosh

export interface SoundSettings {
  haptics: boolean;
}

class SoundManagerClass {
  private settings: SoundSettings = { haptics: true };

  updateSettings(s: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...s };
  }

  async play(event: SoundEvent, comboLevel?: number): Promise<void> {
    if (!this.settings.haptics) return;

    switch (event) {
      case 'cardFlip': {
        // Single light click
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      }

      case 'match': {
        const combo = comboLevel ?? 1;
        if (combo >= 8) {
          // Combo 8+: Success + Heavy@60ms + Medium@120ms + Success@200ms
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 60);
          setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 120);
          setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 200);
        } else if (combo >= 4) {
          // Combo 4-7: Success + Medium@80ms + Light@160ms
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 80);
          setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 160);
        } else {
          // Combo 1-3: Success + Light@100ms
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 100);
        }
        break;
      }

      case 'mismatch': {
        // Error + Error@150ms
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error), 150);
        break;
      }

      case 'timerWarning': {
        // Light, 200ms, Light
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 200);
        break;
      }

      case 'win': {
        // Success + Success@200ms + Success@400ms + Heavy@600ms
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 200);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 400);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 600);
        break;
      }

      case 'lose': {
        // Error + Heavy@300ms + Error@500ms
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 300);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error), 500);
        break;
      }

      case 'combo': {
        // Heavy + Success@100ms
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 100);
        break;
      }

      case 'hint': {
        // Light + Light@80ms + Light@160ms
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 80);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 160);
        break;
      }

      case 'powerUp': {
        // Medium + Heavy@150ms + Success@300ms
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 150);
        setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 300);
        break;
      }

      case 'zoneTransition': {
        // Heavy + Medium@200ms + Light@400ms
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 200);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 400);
        break;
      }

      default:
        break;
    }
  }
}

export const SoundManager = new SoundManagerClass();
