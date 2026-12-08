import React from 'react';
import { View, ViewStyle, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { ArrowRight, Gauge, Sliders, ClipboardCheck } from 'lucide-react-native';
import { MobileTab, TuneResult } from '../../types/tuning';
import { THEME } from '../../theme';
import { t } from '../../i18n';
import { FadeSlideIn, ScalePressable } from '../../utils/motion';

interface StickyMobileBarProps {
  tune: TuneResult;
  mobileTab: MobileTab;
  onNavigateTab: (tab: MobileTab) => void;
  onViewTune?: () => void;
  onOpenChecklist: () => void;
  checkedCount?: number;
}

const STICKY_HIT_SLOP = { top: 6, bottom: 6, left: 4, right: 4 } as const;
const WEB_FROSTED_GLASS: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
      } as unknown as ViewStyle)
    : undefined;

export const StickyMobileBar: React.FC<StickyMobileBarProps> = React.memo(function StickyMobileBar({
  tune,
  mobileTab,
  onNavigateTab,
  onViewTune,
  onOpenChecklist,
  checkedCount,
}) {
  const handleJumpTune = () => {
    onNavigateTab('tune');
    onViewTune?.();
  };

  let ctaLabel: string;
  let ctaTarget: MobileTab;
  let ctaIcon: React.ReactNode;

  if (mobileTab === 'specs') {
    ctaLabel = t('nextLimits');
    ctaTarget = 'limits';
    ctaIcon = <ArrowRight size={12} color="#ffffff" strokeWidth={2.5} />;
  } else if (mobileTab === 'limits') {
    ctaLabel = t('viewTune');
    ctaTarget = 'tune';
    ctaIcon = <Gauge size={12} color="#ffffff" strokeWidth={2.5} />;
  } else {
    ctaLabel = t('editSpecs');
    ctaTarget = 'specs';
    ctaIcon = <Sliders size={12} color="#ffffff" strokeWidth={2.5} />;
  }

  return (
    <FadeSlideIn offsetY={14} duration={180} initialOpacity={0} style={styles.fadeWrapper}>
      <View style={[styles.stickyMobileBar, WEB_FROSTED_GLASS]}>
        <TouchableOpacity
          style={styles.stickyStatsGroup}
          onPress={handleJumpTune}
          accessibilityRole="button"
          accessibilityLabel="Jump to Tune Sheet"
          hitSlop={STICKY_HIT_SLOP}
        >
          <View style={styles.stickyStatItem}>
            <Text style={styles.stickyStatLabel}>TIRES</Text>
            <Text style={styles.stickyStatVal} numberOfLines={1}>
              {`${tune.tireFrontCold}/${tune.tireRearCold}`}
            </Text>
          </View>
          <View style={styles.stickyStatItem}>
            <Text style={styles.stickyStatLabel}>ARB</Text>
            <Text style={styles.stickyStatVal} numberOfLines={1}>
              {`${tune.arbFront}/${tune.arbRear}`}
            </Text>
          </View>
          <View style={styles.stickyStatItem}>
            <Text style={styles.stickyStatLabel}>FD</Text>
            <Text style={styles.stickyStatVal} numberOfLines={1}>
              {tune.finalDrive}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.stickyActionsGroup}>
          <ScalePressable
            style={styles.stickyJumpBtn}
            onPress={() => onNavigateTab(ctaTarget)}
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            hitSlop={STICKY_HIT_SLOP}
          >
            <Text style={styles.stickyJumpBtnText}>{ctaLabel}</Text>
            {ctaIcon}
          </ScalePressable>
          <ScalePressable
            scaleTo={0.93}
            style={styles.stickyChecklistBtn}
            onPress={onOpenChecklist}
            accessibilityRole="button"
            accessibilityLabel={t('checklist')}
            hitSlop={STICKY_HIT_SLOP}
          >
            <ClipboardCheck size={14} color={THEME.accentSuccess} strokeWidth={2.3} />
            {checkedCount != null && checkedCount > 0 ? (
              <View style={styles.checklistBadge}>
                <Text style={styles.checklistBadgeText}>{checkedCount}</Text>
              </View>
            ) : null}
          </ScalePressable>
        </View>
      </View>
    </FadeSlideIn>
  );
});

const styles = StyleSheet.create({
  fadeWrapper: {
    width: '100%',
    maxWidth: 616,
    alignSelf: 'center',
  },
  stickyMobileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    width: '100%',
    backgroundColor: 'rgba(23, 26, 33, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  stickyStatsGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    minWidth: 0,
  },
  stickyStatItem: {
    flexShrink: 1,
    minWidth: 0,
  },
  stickyStatLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: THEME.textMuted,
    letterSpacing: 0.5,
  },
  stickyStatVal: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  stickyActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stickyJumpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.accentBrand,
    paddingHorizontal: 13,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 999,
  },
  stickyJumpBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  stickyChecklistBtn: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checklistBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    paddingHorizontal: 4,
    backgroundColor: THEME.accentSuccess,
    borderWidth: 1.5,
    borderColor: THEME.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checklistBadgeText: {
    color: THEME.bgCanvas,
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
});
