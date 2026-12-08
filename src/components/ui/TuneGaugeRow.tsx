import React, { useState, useRef, useEffect } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Check } from 'lucide-react-native';
import { THEME } from '../../theme';
import { copyOrShareText } from '../../utils/shareTuneCard';
import { FadeSlideIn, FAST_EASE } from '../../utils/motion';

export interface TuneGaugeRowProps {
  label: string;
  valueText: string;
  frontRatio?: number; // 0..1
  rearRatio?: number; // 0..1
  frontTag?: string;
  rearTag?: string;
  singleRatio?: number; // 0..1 (for single-slider items like Caster, Final Drive, Center Diff, Brakes)
  subLabel?: string;
  subValue?: string;
  subColor?: string;
  valueColor?: string;
  isLast?: boolean;
}

function clampRatio(r: number): number {
  if (isNaN(r)) return 0;
  return Math.min(1, Math.max(0, r));
}

function ratioToPercent(r?: number): number {
  if (r === undefined) return 3;
  return Math.max(3, Math.round(clampRatio(r) * 100));
}

export const TuneGaugeRow: React.FC<TuneGaugeRowProps> = React.memo(({
  label,
  valueText,
  frontRatio,
  rearRatio,
  frontTag = 'F',
  rearTag = 'R',
  singleRatio,
  subLabel,
  subValue,
  subColor = THEME.accentAmber,
  valueColor = THEME.textPrimary,
  isLast = false,
}) => {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const frontPctAnim = useRef(new Animated.Value(ratioToPercent(frontRatio))).current;
  const rearPctAnim = useRef(new Animated.Value(ratioToPercent(rearRatio))).current;
  const singlePctAnim = useRef(new Animated.Value(ratioToPercent(singleRatio))).current;
  const frontWidth = frontPctAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });
  const rearWidth = rearPctAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });
  const singleWidth = singlePctAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (frontRatio === undefined) return;
    Animated.timing(frontPctAnim, {
      toValue: ratioToPercent(frontRatio),
      duration: 180,
      easing: FAST_EASE,
      useNativeDriver: false,
    }).start();
  }, [frontRatio, frontPctAnim]);

  useEffect(() => {
    if (rearRatio === undefined) return;
    Animated.timing(rearPctAnim, {
      toValue: ratioToPercent(rearRatio),
      duration: 180,
      easing: FAST_EASE,
      useNativeDriver: false,
    }).start();
  }, [rearRatio, rearPctAnim]);

  useEffect(() => {
    if (singleRatio === undefined) return;
    Animated.timing(singlePctAnim, {
      toValue: ratioToPercent(singleRatio),
      duration: 180,
      easing: FAST_EASE,
      useNativeDriver: false,
    }).start();
  }, [singleRatio, singlePctAnim]);

  const hasDual = frontRatio !== undefined && rearRatio !== undefined;
  const hasSingle = !hasDual && singleRatio !== undefined;

  const handleTapCopy = async () => {
    const payload = Platform.OS === 'web' ? valueText : `${label} ${valueText}`;
    const ok = await copyOrShareText(payload);
    if (!isMountedRef.current) return;
    if (ok) {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      setCopied(true);
      copyTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setCopied(false);
        }
        copyTimerRef.current = null;
      }, 1200);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={handleTapCopy}
      accessibilityRole="button"
      accessibilityLabel={`Copy ${label} ${valueText}`}
      style={[
        styles.rowContainer,
        isLast && styles.rowContainerLast,
        copied && styles.rowContainerCopied,
      ]}
    >
      <View style={styles.topRow}>
        <Text style={styles.outLabel}>{label}</Text>
        <View style={styles.valGroup}>
          {copied && (
            <FadeSlideIn offsetY={3} duration={130} initialOpacity={0.2}>
              <View style={styles.copiedBadge}>
                <Check size={9} color={THEME.bgCanvas} strokeWidth={3} />
                <Text style={styles.copiedBadgeText}>Copied</Text>
              </View>
            </FadeSlideIn>
          )}
          <Text style={[styles.outVal, { color: valueColor }]}>{valueText}</Text>
        </View>
      </View>

      {hasDual && (
        <View style={styles.dualTracksRow}>
          <View style={styles.trackGroup}>
            <Text style={styles.tagF}>{frontTag}</Text>
            <View style={styles.trackBg}>
              <Animated.View style={[styles.fillF, { width: frontWidth }]} />
            </View>
          </View>
          <View style={styles.trackGroup}>
            <Text style={styles.tagR}>{rearTag}</Text>
            <View style={styles.trackBg}>
              <Animated.View style={[styles.fillR, { width: rearWidth }]} />
            </View>
          </View>
        </View>
      )}

      {hasSingle && (
        <View style={styles.singleTrackWrap}>
          <View style={styles.trackBg}>
            <Animated.View style={[styles.fillSingle, { width: singleWidth }]} />
          </View>
        </View>
      )}

      {subLabel && subValue ? (
        <View style={styles.subRow}>
          <Text style={[styles.subLabel, { color: subColor }]}>{subLabel}</Text>
          <Text style={[styles.subVal, { color: subColor }]}>{subValue}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
});

TuneGaugeRow.displayName = 'TuneGaugeRow';

const styles = StyleSheet.create({
  rowContainer: {
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    borderRadius: 12,
  },
  rowContainerLast: {
    borderBottomWidth: 0,
  },
  rowContainerCopied: {
    backgroundColor: THEME.accentSuccessDim,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  outLabel: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
    paddingRight: 8,
  },
  valGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: THEME.accentSuccess,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  copiedBadgeText: {
    color: THEME.bgCanvas,
    fontSize: 9,
    fontWeight: '800',
  },
  outVal: {
    color: THEME.textPrimary,
    fontWeight: '800',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  dualTracksRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    alignItems: 'center',
  },
  trackGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagF: {
    fontSize: 9.5,
    fontWeight: '800',
    color: THEME.accentAmber,
    minWidth: 10,
  },
  tagR: {
    fontSize: 9.5,
    fontWeight: '800',
    color: THEME.accentSteel,
    minWidth: 10,
  },
  singleTrackWrap: {
    marginTop: 6,
  },
  trackBg: {
    flex: 1,
    height: 7,
    backgroundColor: THEME.bgElevated,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  fillF: {
    height: '100%',
    backgroundColor: THEME.accentAmber,
    borderRadius: 999,
  },
  fillR: {
    height: '100%',
    backgroundColor: THEME.accentSteel,
    borderRadius: 999,
  },
  fillSingle: {
    height: '100%',
    backgroundColor: THEME.accentBrand,
    borderRadius: 999,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  subLabel: {
    fontSize: 10.5,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  subVal: {
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
