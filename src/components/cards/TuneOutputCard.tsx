import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform } from 'react-native';
import {
  Gauge,
  Share2,
  Check,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  X,
} from 'lucide-react-native';
import { OutputTab, TuneResult, VehicleInputs } from '../../types/tuning';
import { TuneGaugeRow } from '../ui/TuneGaugeRow';
import { GearingChart } from './GearingChart';
import { THEME, GEAR_CHART_COLORS } from '../../theme';
import { t } from '../../i18n';
import { useHorizontalDragScroll } from '../../hooks/useHorizontalDragScroll';
import { copyOrShareText } from '../../utils/shareTuneCard';
import { FadeSlideIn, WEB_SMOOTH_TRANSITION } from '../../utils/motion';

interface TuneOutputCardProps {
  inputs: VehicleInputs;
  tune: TuneResult;
  outputTab: OutputTab;
  onChangeOutputTab: (tab: OutputTab) => void;
  selectedGear: number | null;
  onSelectGear: (gearIdx: number | null) => void;
  copiedShareCard: boolean;
  onCopyShareCard: () => void;
  onOpenChecklist: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const TuneOutputCard: React.FC<TuneOutputCardProps> = React.memo(({
  inputs,
  tune,
  outputTab,
  onChangeOutputTab,
  selectedGear,
  onSelectGear,
  copiedShareCard,
  onCopyShareCard,
  onOpenChecklist,
}) => {
  const isImp = inputs.units === 'imperial';
  const currentBias = inputs.handlingBias || 0;
  const speedUnit = isImp ? 'mph' : 'km/h';

  const {
    scrollRef,
    hasMovedRef,
    canScrollLeft,
    canScrollRight,
    handleScroll,
    handleLayout,
    handleContentSizeChange,
    scrollBy,
  } = useHorizontalDragScroll(true);

  const [copiedGear, setCopiedGear] = useState(false);
  const gearCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (gearCopyTimerRef.current) {
        clearTimeout(gearCopyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setCopiedGear(false);
    if (gearCopyTimerRef.current) {
      clearTimeout(gearCopyTimerRef.current);
      gearCopyTimerRef.current = null;
    }
  }, [selectedGear]);

  const handleCopySelectedGear = async () => {
    if (selectedGear === null || tune.gearRatios[selectedGear] == null) return;
    const ratioStr = tune.gearRatios[selectedGear].toFixed(2);
    const gearMaxSpeed = tune.gearMaxSpeeds[selectedGear];
    const dropRpm = tune.shiftDropRpms[selectedGear];
    const payload =
      Platform.OS === 'web'
        ? ratioStr
        : `G${selectedGear + 1}: ${ratioStr}${gearMaxSpeed != null ? ` • ${gearMaxSpeed} ${speedUnit}` : ''}${selectedGear > 0 && dropRpm > 0 ? ` • Drop ${dropRpm} RPM` : ''}`;
    const ok = await copyOrShareText(payload);
    if (!isMountedRef.current) return;
    if (ok) {
      if (gearCopyTimerRef.current) {
        clearTimeout(gearCopyTimerRef.current);
      }
      setCopiedGear(true);
      gearCopyTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setCopiedGear(false);
        }
        gearCopyTimerRef.current = null;
      }, 1200);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.outputHeaderRow}>
        <View>
          <View style={styles.titleRow}>
            <Gauge size={15} color={THEME.accentBrand} strokeWidth={2.5} />
            <Text style={styles.cardTitleAccent}>{t('calculatedTuneSetup')}</Text>
          </View>
          <Text style={styles.tapCopyHint}>{t('tapRowToCopyHint')}</Text>
        </View>

        <View style={styles.outputHeaderActions}>
          <TouchableOpacity
            style={[styles.miniShareBtn, copiedShareCard && styles.miniShareBtnCopied]}
            onPress={onCopyShareCard}
          >
            {copiedShareCard ? (
              <Check size={12} color={THEME.bgCanvas} strokeWidth={2.8} />
            ) : (
              <Share2 size={12} color={THEME.accentSteel} strokeWidth={2.3} />
            )}
            <Text
              style={[
                styles.miniShareBtnText,
                copiedShareCard && styles.miniShareBtnTextCopied,
              ]}
            >
              {copiedShareCard ? t('tuneCardCopied') : t('copyTuneCard')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.miniChecklistBtn} onPress={onOpenChecklist}>
            <ClipboardCheck size={12} color={THEME.accentSuccess} />
            <Text style={styles.miniChecklistBtnText}>{t('checklist')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Output Category Filter Pills */}
      <View style={styles.outputFilterRow}>
        {canScrollLeft && (
          <TouchableOpacity
            style={styles.filterChevronBtn}
            onPress={() => scrollBy(-140)}
            accessibilityRole="button"
            accessibilityLabel="Scroll output filters left"
          >
            <ChevronLeft size={14} color={THEME.accentBrand} strokeWidth={2.5} />
          </TouchableOpacity>
        )}
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.outputFilterScroll}
          contentContainerStyle={styles.outputFilterContent}
          onScroll={handleScroll}
          onLayout={handleLayout}
          onContentSizeChange={handleContentSizeChange}
          scrollEventThrottle={16}
        >
          {([
            { key: 'all', label: t('filterAllTabs') },
            { key: 'tires', label: t('filterTiresAlign') },
            { key: 'susp', label: t('filterSuspension') },
            { key: 'aero', label: t('filterAeroDiff') },
            { key: 'gears', label: t('filterGearing') },
          ] as { key: OutputTab; label: string }[]).map(tab => {
            const isActive = outputTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.outputFilterChip,
                  WEB_SMOOTH_TRANSITION,
                  isActive && styles.outputFilterChipActive,
                ]}
                onPress={() => {
                  if (hasMovedRef.current) return;
                  onChangeOutputTab(tab.key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[
                    styles.outputFilterChipText,
                    isActive && styles.outputFilterChipTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {canScrollRight && (
          <TouchableOpacity
            style={styles.filterChevronBtn}
            onPress={() => scrollBy(140)}
            accessibilityRole="button"
            accessibilityLabel="Scroll output filters right"
          >
            <ChevronRight size={14} color={THEME.accentBrand} strokeWidth={2.5} />
          </TouchableOpacity>
        )}
      </View>

      {/* Sub-section 1: Tires & Alignment */}
      {(outputTab === 'all' || outputTab === 'tires') && (
        <View>
          <Text style={styles.subSectionHeader}>{t('secTiresAlignment')}</Text>
          <TuneGaugeRow
            label={t('tirePressureFR')}
            valueText={`${tune.tireFrontCold} / ${tune.tireRearCold}`}
            frontRatio={tune.raw.tireFrontRatio}
            rearRatio={tune.raw.tireRearRatio}
            subLabel={t('targetHotTelemetry')}
            subValue={`${tune.tireFrontHot} / ${tune.tireRearHot}`}
            subColor={THEME.accentAmber}
          />
          <TuneGaugeRow
            label={t('camberFR')}
            valueText={`${tune.camberFront} / ${tune.camberRear}`}
            frontRatio={tune.raw.camberFrontRatio}
            rearRatio={tune.raw.camberRearRatio}
          />
          <TuneGaugeRow
            label={t('toeFR')}
            valueText={`${tune.toeFront} / ${tune.toeRear}`}
            frontRatio={clamp01((tune.raw.toeFrontDeg + 1.2) / 2.4)}
            rearRatio={clamp01((tune.raw.toeRearDeg + 1.2) / 2.4)}
          />
          <TuneGaugeRow
            label={t('casterAngle')}
            valueText={tune.caster}
            singleRatio={tune.raw.casterRatio}
            isLast
          />
        </View>
      )}

      {/* Sub-section 2: Suspension & Damping */}
      {(outputTab === 'all' || outputTab === 'susp') && (
        <View>
          <Text style={styles.subSectionHeader}>{t('secSuspensionDamping')}</Text>
          <TuneGaugeRow
            label={t('arbFR')}
            valueText={`${tune.arbFront} / ${tune.arbRear}`}
            frontRatio={tune.raw.arbFrontRatio}
            rearRatio={tune.raw.arbRearRatio}
            subLabel={currentBias !== 0 ? t('handlingBalanceSub') : undefined}
            subValue={currentBias !== 0 ? tune.handlingBiasNote : undefined}
            subColor={currentBias > 0 ? THEME.accentBrand : THEME.accentSteel}
          />
          <TuneGaugeRow
            label={t('springsFR')}
            valueText={`${tune.springFront} / ${tune.springRear}`}
            frontRatio={tune.raw.springFrontRatio}
            rearRatio={tune.raw.springRearRatio}
          />
          <TuneGaugeRow
            label={t('rideHeightFR')}
            valueText={`${tune.heightFront} / ${tune.heightRear}`}
            frontRatio={tune.raw.heightFrontRatio}
            rearRatio={tune.raw.heightRearRatio}
          />
          <TuneGaugeRow
            label={t('reboundDampingFR')}
            valueText={`${tune.rebFront} / ${tune.rebRear}`}
            frontRatio={tune.raw.rebFrontRatio}
            rearRatio={tune.raw.rebRearRatio}
          />
          <TuneGaugeRow
            label={t('bumpDampingFR')}
            valueText={`${tune.bmpFront} / ${tune.bmpRear}`}
            frontRatio={tune.raw.bmpFrontRatio}
            rearRatio={tune.raw.bmpRearRatio}
            isLast
          />
        </View>
      )}

      {/* Sub-section 3: Aero, Brakes & Differential */}
      {(outputTab === 'all' || outputTab === 'aero') && (
        <View>
          <Text style={styles.subSectionHeader}>{t('secAeroBrakesDiff')}</Text>
          <TuneGaugeRow
            label={t('aeroDownforceFR')}
            valueText={`${tune.aeroFront} / ${tune.aeroRear}`}
            frontRatio={tune.raw.aeroFrontRatio}
            rearRatio={tune.raw.aeroRearRatio}
          />
          <TuneGaugeRow
            label={t('brakesBalancePressure')}
            valueText={`${tune.brakeBalance} / ${tune.brakePressure}`}
            frontRatio={tune.raw.brakeBalanceRatio}
            rearRatio={tune.raw.brakePressureRatio}
            frontTag="BAL"
            rearTag="PRS"
            subLabel={tune.brakeBalanceNote ? t('brakeBiasNoteSub') : undefined}
            subValue={tune.brakeBalanceNote}
            subColor={THEME.accentSteel}
            isLast={!tune.diffFront && !tune.diffRear && !tune.diffCenter}
          />
          {tune.diffFront && (
            <TuneGaugeRow
              label={t('frontDiffAccDec')}
              valueText={tune.diffFront}
              frontRatio={tune.raw.diffFrontAccRatio}
              rearRatio={tune.raw.diffFrontDecRatio}
              frontTag="ACC"
              rearTag="DEC"
              isLast={!tune.diffRear && !tune.diffCenter}
            />
          )}
          {tune.diffRear && (
            <TuneGaugeRow
              label={t('rearDiffAccDec')}
              valueText={tune.diffRear}
              frontRatio={tune.raw.diffRearAccRatio}
              rearRatio={tune.raw.diffRearDecRatio}
              frontTag="ACC"
              rearTag="DEC"
              isLast={!tune.diffCenter}
            />
          )}
          {tune.diffCenter && (
            <TuneGaugeRow
              label={t('centerDiffBias')}
              valueText={tune.diffCenter}
              singleRatio={tune.raw.diffCenterRatio}
              isLast
            />
          )}
        </View>
      )}

      {/* Gearing & Interactive Chart */}
      {(outputTab === 'all' || outputTab === 'gears') && (
        <View>
          <Text style={styles.sectionDivider}>{t('gearingTransmission')}</Text>
          <TuneGaugeRow
            label={t('calculatedFinalDrive')}
            valueText={tune.finalDrive}
            singleRatio={clamp01(((parseFloat(tune.finalDrive) || 3.5) - 2.2) / 3.9)}
          />
          <TuneGaugeRow
            label={t('estimatedAeroTopSpeed')}
            valueText={tune.estimatedTopSpeed}
            valueColor={THEME.accentSteel}
            isLast
          />

          {tune.aeroDragNote && (
            <View style={styles.aeroAdvisoryCard}>
              <Text style={styles.aeroAdvisoryTitle}>⚠️ {t('aeroDragAdvisory')}</Text>
              <Text style={styles.aeroAdvisoryText}>{tune.aeroDragNote}</Text>
            </View>
          )}

          <View style={styles.gearsGrid}>
            {tune.gearRatios.map((ratio, idx) => {
              const isGearSelected = selectedGear === idx;
              const gearColor = GEAR_CHART_COLORS[idx % GEAR_CHART_COLORS.length];
              const speedVal = tune.gearMaxSpeeds[idx];
              const dropRpm = tune.shiftDropRpms[idx];
              return (
                <TouchableOpacity
                  key={`g-${idx}`}
                  activeOpacity={0.75}
                  onPress={() => onSelectGear(isGearSelected ? null : idx)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isGearSelected }}
                  style={[
                    styles.gearPill,
                    WEB_SMOOTH_TRANSITION,
                    isGearSelected && { borderColor: gearColor, backgroundColor: THEME.bgSubtle },
                  ]}
                >
                  <Text style={[styles.gearLabel, isGearSelected && { color: gearColor }]}>
                    {t('gearPrefix', { num: idx + 1 })}
                  </Text>
                  <Text style={styles.gearVal}>{ratio.toFixed(2)}</Text>
                  {speedVal != null && (
                    <Text style={styles.gearSpeed}>
                      {`${speedVal} ${speedUnit}`}
                    </Text>
                  )}
                  {idx > 0 && dropRpm > 0 && (
                    <Text style={styles.gearDrop}>
                      {`↳ ${(dropRpm / 1000).toFixed(1)}k`}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {selectedGear !== null && tune.gearRatios[selectedGear] != null && (() => {
            const gearColor = GEAR_CHART_COLORS[selectedGear % GEAR_CHART_COLORS.length];
            const ratioStr = tune.gearRatios[selectedGear].toFixed(2);
            const gearMaxSpeed = tune.gearMaxSpeeds[selectedGear];
            const dropRpm = tune.shiftDropRpms[selectedGear];
            return (
              <FadeSlideIn
                triggerKey={selectedGear}
                offsetY={-5}
                duration={150}
                initialOpacity={0.2}
              >
                <View style={[styles.gearTelemetryBanner, { borderColor: gearColor }]}>
                  <View style={styles.gearTelemetryInfo}>
                    <View style={[styles.gearTelemetryBadge, { backgroundColor: gearColor }]}>
                      <Text style={styles.gearTelemetryBadgeText}>
                        {t('gearPrefix', { num: selectedGear + 1 })}
                      </Text>
                    </View>
                    <Text style={styles.gearTelemetryRatio}>{ratioStr}</Text>
                    {gearMaxSpeed != null && (
                      <Text style={styles.gearTelemetryStat}>
                        {`${gearMaxSpeed} ${speedUnit}`}
                      </Text>
                    )}
                    {selectedGear > 0 && dropRpm > 0 && (
                      <Text style={styles.gearTelemetryStat}>
                        {`↳ ${dropRpm.toLocaleString()} RPM`}
                      </Text>
                    )}
                  </View>

                  <View style={styles.gearTelemetryActions}>
                    <TouchableOpacity
                      style={[
                        styles.gearBannerBtn,
                        copiedGear && styles.gearBannerBtnCopied,
                      ]}
                      onPress={handleCopySelectedGear}
                      accessibilityRole="button"
                      accessibilityLabel={`Copy gear ${selectedGear + 1} telemetry`}
                    >
                      {copiedGear ? (
                        <Check size={11} color={THEME.bgCanvas} strokeWidth={2.8} />
                      ) : (
                        <Copy size={11} color={THEME.accentSteel} strokeWidth={2.3} />
                      )}
                      <Text
                        style={[
                          styles.gearBannerBtnText,
                          copiedGear && styles.gearBannerBtnTextCopied,
                        ]}
                      >
                        {copiedGear ? t('copied') : t('copy')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.gearBannerClearBtn}
                      onPress={() => onSelectGear(null)}
                      accessibilityRole="button"
                      accessibilityLabel="Clear selected gear"
                    >
                      <X size={12} color={THEME.textSecondary} strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>
                </View>
              </FadeSlideIn>
            );
          })()}

          <GearingChart
            gearRatios={tune.gearRatios}
            finalDrive={parseFloat(tune.finalDrive) || 3.5}
            redlineRpm={tune.redlineRpm}
            driveCircumferenceM={tune.driveCircumferenceM}
            targetSpeed={tune.targetSpeedDisplay}
            units={inputs.units}
            estimatedTopSpeedKm={tune.estimatedTopSpeedKm}
            engineType={inputs.engineType}
            selectedGear={selectedGear}
            onSelectGear={onSelectGear}
          />
        </View>
      )}
    </View>
  );
});

TuneOutputCard.displayName = 'TuneOutputCard';

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardTitleAccent: {
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  tapCopyHint: {
    fontSize: 10.5,
    color: THEME.textMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  outputHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  outputHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  miniShareBtnCopied: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
  },
  miniShareBtnText: {
    color: THEME.accentSteel,
    fontSize: 10.5,
    fontWeight: '800',
  },
  miniShareBtnTextCopied: {
    color: THEME.bgCanvas,
  },
  miniChecklistBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  miniChecklistBtnText: {
    color: THEME.accentSuccess,
    fontSize: 10.5,
    fontWeight: '800',
  },
  outputFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  filterChevronBtn: {
    width: 26,
    height: 28,
    borderRadius: 10,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outputFilterScroll: {
    flex: 1,
    flexGrow: 1,
  },
  outputFilterContent: {
    gap: 6,
    paddingVertical: 2,
  },
  outputFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  outputFilterChipActive: {
    backgroundColor: THEME.accentBrand,
    borderColor: THEME.accentBrand,
    borderRadius: 999,
  },
  outputFilterChipText: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  outputFilterChipTextActive: {
    color: '#ffffff',
  },
  subSectionHeader: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.accentAmber,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    paddingBottom: 4,
  },
  sectionDivider: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.accentAmber,
    textTransform: 'uppercase',
    marginTop: 14,
    marginBottom: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingTop: 12,
    letterSpacing: 0.7,
  },
  gearsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 10 },
  gearTelemetryBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 4,
  },
  gearTelemetryInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  gearTelemetryBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  gearTelemetryBadgeText: {
    color: THEME.bgCanvas,
    fontSize: 10,
    fontWeight: '900',
  },
  gearTelemetryRatio: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  gearTelemetryStat: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  gearTelemetryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gearBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.bgSubtle,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  gearBannerBtnCopied: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
  },
  gearBannerBtnText: {
    color: THEME.accentSteel,
    fontSize: 10,
    fontWeight: '800',
  },
  gearBannerBtnTextCopied: {
    color: THEME.bgCanvas,
  },
  gearBannerClearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.bgSubtle,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearPill: {
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
    minWidth: 62,
  },
  gearLabel: { fontSize: 9.5, color: THEME.textSecondary, fontWeight: '700' },
  gearVal: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  gearSpeed: { fontSize: 9.5, color: THEME.textSecondary, fontWeight: '600', marginTop: 1 },
  gearDrop: { fontSize: 9, color: THEME.textMuted, fontWeight: '600' },
  aeroAdvisoryCard: {
    backgroundColor: THEME.accentAmberDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 183, 77, 0.4)',
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
    marginBottom: 6,
  },
  aeroAdvisoryTitle: {
    color: THEME.accentAmber,
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  aeroAdvisoryText: {
    color: THEME.textPrimary,
    fontSize: 11.5,
    lineHeight: 16,
  },
});
