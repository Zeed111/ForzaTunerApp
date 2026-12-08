import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Bookmark, ChevronDown, Stethoscope } from 'lucide-react-native';
import { VehicleInputs } from '../../types/tuning';
import { hpToPs } from '../../utils/units';
import { THEME, getPiColor } from '../../theme';
import { t } from '../../i18n';
import { ScalePressable } from '../../utils/motion';

interface ActiveVehicleHeroProps {
  inputs: VehicleInputs;
  ptwVal: number;
  powerUnit?: 'hp' | 'ps';
  isPresetModified?: boolean;
  onOpenGarage: () => void;
  onOpenDoctor: () => void;
  onCyclePiClass: () => void;
}

const HERO_PI_HIT_SLOP = { top: 8, bottom: 8, left: 6, right: 6 } as const;
const HERO_ACTION_HIT_SLOP = { top: 6, bottom: 6, left: 4, right: 4 } as const;

export const ActiveVehicleHero: React.FC<ActiveVehicleHeroProps> = React.memo(function ActiveVehicleHero({
  inputs,
  ptwVal,
  powerUnit = 'hp',
  isPresetModified = false,
  onOpenGarage,
  onOpenDoctor,
  onCyclePiClass,
}) {
  const piBadgeColor = getPiColor(inputs.piClass);
  const displayName = inputs.carName?.trim() || inputs.activePresetName || t('customBuild');
  const hasActivePreset = Boolean(inputs.activePresetName?.trim());
  const showPresetBadge =
    hasActivePreset && inputs.activePresetName !== inputs.carName;

  const isPs = powerUnit === 'ps';
  const displayPower = isPs ? hpToPs(inputs.hp) : Math.round(inputs.hp);
  const powerLabel = `${displayPower} ${isPs ? t('psUnit') : t('hpUnit')}`;
  const displayPtw = isPs ? hpToPs(ptwVal) : ptwVal;
  const ptwLabel = isPs
    ? t('psToWeight', { ptw: displayPtw })
    : t('powerToWeight', { ptw: displayPtw });

  return (
    <View style={styles.heroCard}>
      <View style={styles.heroLeft}>
        <View style={styles.heroKickerRow}>
          <Text style={styles.heroKicker}>{t('activeVehicle')}</Text>
          {showPresetBadge ? (
            <View style={styles.heroPresetTag}>
              <Text style={styles.heroPresetTagText}>{inputs.activePresetName}</Text>
            </View>
          ) : null}
          {isPresetModified && (showPresetBadge || hasActivePreset) ? (
            <View style={styles.heroModifiedTag}>
              <Text style={styles.heroModifiedTagText}>{t('presetModifiedBadge')}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.heroTitleRow}>
          <ScalePressable
            scaleTo={0.92}
            style={[styles.heroPiBadge, { backgroundColor: piBadgeColor }]}
            onPress={onCyclePiClass}
            accessibilityRole="button"
            accessibilityLabel="Cycle PI class"
            hitSlop={HERO_PI_HIT_SLOP}
          >
            <Text style={styles.heroPiBadgeText}>{inputs.piClass || 'A'}</Text>
            <ChevronDown size={11} color="rgba(255, 255, 255, 0.9)" strokeWidth={2.8} />
          </ScalePressable>
          <Text style={styles.heroCarName} numberOfLines={1}>
            {displayName}
          </Text>
        </View>
        <View style={styles.heroMetaChips}>
          <View style={styles.heroMetaChip}>
            <Text style={styles.heroMetaChipText}>{inputs.drivetrain}</Text>
          </View>
          <View style={styles.heroMetaChip}>
            <Text style={styles.heroMetaChipText}>{powerLabel}</Text>
          </View>
          <View style={styles.heroMetaChip}>
            <Text style={styles.heroMetaChipText}>{ptwLabel}</Text>
          </View>
          <View style={[styles.heroMetaChip, styles.heroMetaChipAccent]}>
            <Text style={[styles.heroMetaChipText, styles.heroMetaChipTextAccent]}>
              {inputs.discipline.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.heroActions}>
        <ScalePressable
          style={styles.heroActionPrimary}
          onPress={onOpenGarage}
          accessibilityRole="button"
          accessibilityLabel={t('garageSave')}
          hitSlop={HERO_ACTION_HIT_SLOP}
        >
          <Bookmark size={13} color="#ffffff" strokeWidth={2.4} />
          <Text style={styles.heroActionPrimaryText}>{t('garageSave')}</Text>
        </ScalePressable>
        <ScalePressable
          style={styles.heroActionSecondary}
          onPress={onOpenDoctor}
          accessibilityRole="button"
          accessibilityLabel={t('doctor')}
          hitSlop={HERO_ACTION_HIT_SLOP}
        >
          <Stethoscope size={13} color={THEME.accentAmber} strokeWidth={2.2} />
          <Text style={styles.heroActionSecondaryText}>{t('doctor')}</Text>
        </ScalePressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
  },
  heroLeft: {
    flex: 1,
    minWidth: 210,
  },
  heroKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  heroKicker: {
    fontSize: 9.5,
    fontWeight: '800',
    color: THEME.textMuted,
    letterSpacing: 1,
  },
  heroPresetTag: {
    backgroundColor: THEME.accentBrandDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 109, 46, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  heroPresetTagText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: THEME.accentBrand,
  },
  heroModifiedTag: {
    backgroundColor: THEME.accentAmberDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 183, 77, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  heroModifiedTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.accentAmber,
    letterSpacing: 0.4,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  heroPiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    minWidth: 34,
    minHeight: 28,
  },
  heroPiBadgeText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '900',
  },
  heroCarName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.2,
  },
  heroMetaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  heroMetaChip: {
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  heroMetaChipAccent: {
    backgroundColor: THEME.accentAmberDim,
    borderColor: 'rgba(255, 183, 77, 0.35)',
  },
  heroMetaChipText: {
    fontSize: 10.5,
    color: THEME.textSecondary,
    fontWeight: '700',
  },
  heroMetaChipTextAccent: {
    color: THEME.accentAmber,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  heroActionPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.accentBrand,
    borderWidth: 1,
    borderColor: THEME.accentBrand,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  heroActionPrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  heroActionSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  heroActionSecondaryText: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
});
