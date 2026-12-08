import React, { useState, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  ViewStyle,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, RotateCcw, Check, X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { VehicleInputs } from '../../types/tuning';
import { calculateTune } from '../../engine';
import { SYMPTOMS, computeTuneDoctorDiff } from '../../engine/tuneDoctorRules';
import { useHorizontalDragScroll } from '../../hooks/useHorizontalDragScroll';
import { t } from '../../i18n';
import { THEME } from '../../theme';
import { AnimatedModalCard } from '../../utils/motion';

const WEB_OVERLAY_BLUR: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      } as unknown as ViewStyle)
    : undefined;

export interface TuneDoctorModalProps {
  visible: boolean;
  onClose: () => void;
  inputs: VehicleInputs;
  onApplyFix: (newInputs: VehicleInputs, explanation: string) => void;
}

const TuneDoctorModalContent: React.FC<TuneDoctorModalProps> = ({
  visible,
  onClose,
  inputs,
  onApplyFix,
}) => {
  const [selectedId, setSelectedId] = useState<string>(SYMPTOMS[0].id);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const pillLayoutsRef = useRef<Map<string, { x: number; width: number }>>(new Map());
  const scrollViewportWidthRef = useRef(0);

  const {
    scrollRef,
    hasMovedRef,
    canScrollLeft,
    canScrollRight,
    handleScroll,
    handleLayout,
    handleContentSizeChange,
    scrollBy,
    scrollToTarget,
  } = useHorizontalDragScroll(visible);

  const selectedIndex = SYMPTOMS.findIndex(s => s.id === selectedId);
  const currentSymptom = SYMPTOMS[selectedIndex >= 0 ? selectedIndex : 0];

  const hasActiveDoctorTweaks = useMemo(() => {
    const off = inputs.doctorOffsets;
    const hasOffset =
      off != null && Object.values(off).some(val => typeof val === 'number' && val !== 0);
    return hasOffset || (inputs.handlingBias || 0) !== 0;
  }, [inputs.doctorOffsets, inputs.handlingBias]);

  const diffRows = useMemo(
    () => computeTuneDoctorDiff(inputs, currentSymptom, calculateTune),
    [inputs, currentSymptom]
  );

  const handleSelectSymptom = (id: string, index: number) => {
    if (hasMovedRef.current) return;
    setSelectedId(id);
    setFeedbackMsg(null);
    const pillLayout = pillLayoutsRef.current.get(id);
    const viewportWidth = scrollViewportWidthRef.current;
    if (pillLayout && viewportWidth > 0) {
      const centeredX = Math.max(0, pillLayout.x + pillLayout.width / 2 - viewportWidth / 2);
      scrollToTarget(centeredX);
    } else {
      scrollToTarget(Math.max(0, index * 175 - 40));
    }
  };

  const handlePillScrollLayout = (event: LayoutChangeEvent) => {
    scrollViewportWidthRef.current = event.nativeEvent.layout.width;
    handleLayout(event);
  };

  const handleApply = () => {
    const { updated, msg } = currentSymptom.apply(inputs);
    onApplyFix(updated, msg);
    setFeedbackMsg(msg);
  };

  const handleResetTweaks = () => {
    const resetInputs: VehicleInputs = {
      ...inputs,
      handlingBias: 0,
      doctorOffsets: undefined,
    };
    const msg = t('doctorTweaksResetMsg');
    onApplyFix(resetInputs, msg);
    setFeedbackMsg(msg);
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalOverlay,
          WEB_OVERLAY_BLUR,
          {
            paddingTop: Math.max(16, insets.top + 8),
            paddingBottom: Math.max(16, insets.bottom + 8),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Dismiss modal"
        />
        <AnimatedModalCard style={styles.modalContent}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={styles.modalTitle}>{t('tuneDoctor')}</Text>
                {hasActiveDoctorTweaks && (
                  <View style={styles.activeTweaksBadge}>
                    <Text style={styles.activeTweaksBadgeText}>{t('doctorFixesActive')}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.modalSubtitle}>{t('doctorSubtitle')}</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtnSmall}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('close')}
            >
              <X size={14} color={THEME.textSecondary} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          {/* Symptom Selection Horizontal Navigation Row with Chevrons */}
          <View style={styles.pillsWrapper}>
            <TouchableOpacity
              style={[styles.arrowBtn, !canScrollLeft && styles.arrowBtnDisabled]}
              disabled={!canScrollLeft}
              onPress={() => scrollBy(-180)}
              accessibilityRole="button"
              accessibilityLabel="Scroll options left"
            >
              <ChevronLeft size={16} color={canScrollLeft ? THEME.accentBrand : THEME.textMuted} strokeWidth={2.5} />
            </TouchableOpacity>

            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.pillScroll}
              contentContainerStyle={styles.pillScrollContent}
              onLayout={handlePillScrollLayout}
              onContentSizeChange={handleContentSizeChange}
              onScroll={handleScroll}
              scrollEventThrottle={16}
            >
              {SYMPTOMS.map((s, idx) => {
                const isSelected = s.id === selectedId;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.symptomPill,
                      isSelected && [styles.symptomPillSelected, { borderColor: s.badgeColor }],
                    ]}
                    onLayout={e => {
                      const { x, width } = e.nativeEvent.layout;
                      pillLayoutsRef.current.set(s.id, { x, width });
                    }}
                    onPress={() => handleSelectSymptom(s.id, idx)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={t(s.titleKey)}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <View style={[styles.badge, { backgroundColor: s.badgeColor }]}>
                      <Text style={styles.badgeText}>{s.badge}</Text>
                    </View>
                    <Text style={[styles.symptomPillText, isSelected && { color: THEME.textPrimary }]}>
                      {t(s.titleKey)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={[styles.arrowBtn, !canScrollRight && styles.arrowBtnDisabled]}
              disabled={!canScrollRight}
              onPress={() => scrollBy(180)}
              accessibilityRole="button"
              accessibilityLabel="Scroll options right"
            >
              <ChevronRight size={16} color={canScrollRight ? THEME.accentBrand : THEME.textMuted} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          {/* Dots & Counter Indicator */}
          <View style={styles.indicatorRow}>
            <View style={styles.dotsContainer}>
              {SYMPTOMS.map((s, idx) => {
                const isSelected = s.id === selectedId;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={styles.dotTouchTarget}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    onPress={() => handleSelectSymptom(s.id, idx)}
                    accessibilityRole="button"
                    accessibilityLabel={t(s.titleKey)}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <View
                      style={[
                        styles.dot,
                        isSelected && [styles.dotActive, { backgroundColor: s.badgeColor }],
                      ]}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.counterText}>
              {selectedIndex + 1} / {SYMPTOMS.length}
            </Text>
          </View>

          {/* Detailed Diagnosis Card + Live Before -> After Diff Preview */}
          <ScrollView
            style={styles.detailScroll}
            contentContainerStyle={styles.detailScrollContent}
            showsVerticalScrollIndicator={true}
          >
            <View style={styles.diagnosisCard}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <View style={[styles.badge, { backgroundColor: currentSymptom.badgeColor }]}>
                    <Text style={styles.badgeText}>{currentSymptom.badge}</Text>
                  </View>
                  <Text style={styles.cardHeaderTitle}>{t(currentSymptom.titleKey)}</Text>
                </View>
                <Text style={styles.cardHeaderDesc}>{t(currentSymptom.descKey)}</Text>
              </View>

              <View style={styles.divider} />

              <Text style={styles.sectionHeading}>{t('diagnosis')}</Text>
              <Text style={styles.bodyText}>{t(currentSymptom.diagnosisKey)}</Text>

              <Text style={[styles.sectionHeading, { marginTop: 12 }]}>{t('prescription')}</Text>
              {currentSymptom.prescriptions.map((rx, idx) => (
                <View key={idx} style={styles.rxRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.rxText}>{rx}</Text>
                </View>
              ))}

              <View style={styles.divider} />

              <Text style={styles.diffHeading}>{t('liveTelemetryImpact')}</Text>
              {diffRows.length === 0 ? (
                <Text style={styles.noDiffText}>{t('noDirectChangesNeeded')}</Text>
              ) : (
                <View style={styles.diffList}>
                  {diffRows.map(row => (
                    <View key={row.label} style={styles.diffRow}>
                      <Text style={styles.diffLabel}>{row.label}</Text>
                      <View style={styles.diffValuesRow}>
                        <Text style={styles.diffBefore}>{row.before}</Text>
                        <ArrowRight size={11} color={THEME.textMuted} />
                        <Text style={styles.diffAfter}>{row.after}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Inline Confirmation Banner */}
          {feedbackMsg ? (
            <View style={styles.feedbackBanner}>
              <Check size={14} color={THEME.accentSuccess} strokeWidth={2.5} />
              <Text style={styles.feedbackText}>{feedbackMsg}</Text>
            </View>
          ) : null}

          {/* Action Footer */}
          <View style={styles.footerRow}>
            {hasActiveDoctorTweaks && (
              <TouchableOpacity style={styles.resetTweaksBtn} onPress={handleResetTweaks}>
                <RotateCcw size={12} color={THEME.accentSteel} strokeWidth={2.4} />
                <Text style={styles.resetTweaksText}>{t('resetDoctorTweaks')}</Text>
              </TouchableOpacity>
            )}
            <View style={styles.footerRight}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>{t('close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
                <Text style={styles.applyBtnText}>{t('applyFix')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
};

export const TuneDoctorModal: React.FC<TuneDoctorModalProps> = React.memo(
  function TuneDoctorModal(props) {
    if (!props.visible) return null;
    return <TuneDoctorModalContent {...props} />;
  }
);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 16, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    flexShrink: 1,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 28,
    padding: 18,
    flexDirection: 'column',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.4,
  },
  activeTweaksBadge: {
    backgroundColor: THEME.accentAmberDim,
    borderWidth: 1,
    borderColor: 'rgba(255, 183, 77, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activeTweaksBadgeText: {
    color: THEME.accentAmber,
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  modalSubtitle: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  closeBtnSmall: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  arrowBtn: {
    width: 32,
    height: 36,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtnDisabled: {
    opacity: 0.28,
    borderColor: THEME.border,
  },
  pillScroll: {
    flex: 1,
    maxHeight: 46,
    marginHorizontal: 6,
  },
  pillScrollContent: {
    gap: 8,
    paddingVertical: 2,
    alignItems: 'center',
  },
  symptomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 11,
    gap: 6,
  },
  symptomPillSelected: {
    backgroundColor: THEME.bgSubtle,
    borderRadius: 999,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    color: THEME.bgCanvas,
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  symptomPillText: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  indicatorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'center',
  },
  dotTouchTarget: {
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: THEME.borderStrong,
  },
  dotActive: {
    width: 18,
    borderRadius: 999,
  },
  counterText: {
    fontSize: 10,
    color: THEME.textMuted,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  detailScroll: {
    flexShrink: 1,
    marginBottom: 10,
  },
  detailScrollContent: {
    paddingBottom: 6,
  },
  diagnosisCard: {
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 20,
    padding: 16,
  },
  cardHeader: {
    marginBottom: 4,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardHeaderTitle: {
    color: THEME.textPrimary,
    fontSize: 15.5,
    fontWeight: '800',
  },
  cardHeaderDesc: {
    color: THEME.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.border,
    marginVertical: 12,
  },
  sectionHeading: {
    color: THEME.accentSteel,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  bodyText: {
    color: THEME.textPrimary,
    fontSize: 12.5,
    lineHeight: 19,
  },
  rxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
    gap: 8,
  },
  bullet: {
    color: THEME.accentBrand,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: 'bold',
  },
  rxText: {
    flex: 1,
    color: THEME.textPrimary,
    fontSize: 12.5,
    lineHeight: 19,
    fontWeight: '500',
  },
  diffHeading: {
    color: THEME.accentAmber,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  noDiffText: {
    color: THEME.textMuted,
    fontSize: 11.5,
    fontStyle: 'italic',
  },
  diffList: {
    gap: 6,
  },
  diffRow: {
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  diffLabel: {
    color: THEME.textSecondary,
    fontSize: 10.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  diffValuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  diffBefore: {
    color: THEME.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  diffAfter: {
    color: THEME.accentSuccess,
    fontSize: 11.5,
    fontWeight: '800',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.accentSuccessDim,
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.4)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  feedbackText: {
    flex: 1,
    color: '#BBF7D0',
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 16,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  footerRight: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 'auto',
  },
  resetTweaksBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  resetTweaksText: {
    color: THEME.accentSteel,
    fontSize: 11.5,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  applyBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: THEME.accentBrand,
    borderWidth: 1,
    borderColor: THEME.accentBrand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
