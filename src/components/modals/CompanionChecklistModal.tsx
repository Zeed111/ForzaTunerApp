import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Animated,
  Modal,
  View,
  ViewStyle,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Copy, Eye, EyeOff, Share2, X } from 'lucide-react-native';
import { TuneResult, VehicleInputs } from '../../types/tuning';
import { copyOrShareText, formatShareableTuneCard } from '../../utils/shareTuneCard';
import { useHorizontalDragScroll } from '../../hooks/useHorizontalDragScroll';
import { t } from '../../i18n';
import { THEME } from '../../theme';
import { AnimatedModalCard, FAST_EASE } from '../../utils/motion';

const WEB_OVERLAY_BLUR: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      } as unknown as ViewStyle)
    : undefined;

export interface CompanionChecklistModalProps {
  visible: boolean;
  onClose: () => void;
  tune: TuneResult;
  inputs: VehicleInputs;
  checkedIds?: Set<string>;
  onToggleCheck?: (id: string) => void;
  onCheckAll?: (allIds: string[]) => void;
  onResetChecks?: () => void;
}

interface ChecklistItem {
  id: string;
  category: string;
  label: string;
  value: string;
  subValue?: string;
}

const CompanionChecklistModalContent: React.FC<CompanionChecklistModalProps> = ({
  visible,
  onClose,
  tune,
  inputs,
  checkedIds: controlledCheckedIds,
  onToggleCheck,
  onCheckAll,
  onResetChecks,
}) => {
  const [internalCheckedIds, setInternalCheckedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);
  const [hideApplied, setHideApplied] = useState(false);
  const [selectedJumpCat, setSelectedJumpCat] = useState<string | null>(null);

  const insets = useSafeAreaInsets();
  const scrollAreaRef = useRef<ScrollView>(null);
  const sectionYRef = useRef<Map<string, number>>(new Map());
  const copiedIdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedCardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const {
    scrollRef: jumpScrollRef,
    hasMovedRef: jumpHasMovedRef,
    handleScroll: handleJumpScroll,
    handleLayout: handleJumpLayout,
    handleContentSizeChange: handleJumpContentSizeChange,
  } = useHorizontalDragScroll(visible);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copiedIdTimerRef.current) clearTimeout(copiedIdTimerRef.current);
      if (copiedCardTimerRef.current) clearTimeout(copiedCardTimerRef.current);
    };
  }, []);

  const activeCheckedIds = controlledCheckedIds ?? internalCheckedIds;

  const catTires = t('catTires');
  const catGearing = t('catGearing');
  const catAlignment = t('catAlignment');
  const catArbs = t('catArbs');
  const catSprings = t('catSprings');
  const catDamping = t('catDamping');
  const catAero = t('catAero');
  const catBrakes = t('catBrakes');
  const catDiff = t('catDiff');

  const jumpLabels = useMemo(
    () =>
      new Map<string, string>([
        [catTires, '1. Tires'],
        [catGearing, '2. Gearing'],
        [catAlignment, '3. Alignment'],
        [catArbs, '4. ARBs'],
        [catSprings, '5. Springs'],
        [catDamping, '6. Damping'],
        [catAero, '7. Aero'],
        [catBrakes, '8. Brakes'],
        [catDiff, '9. Diff'],
      ]),
    [
      catTires,
      catGearing,
      catAlignment,
      catArbs,
      catSprings,
      catDamping,
      catAero,
      catBrakes,
      catDiff,
    ]
  );

  // Build the items in the exact Forza garage sequence
  const items: ChecklistItem[] = [
    // 1. TIRES
    {
      id: 'tire_f',
      category: catTires,
      label: 'Front Tire Pressure (Cold)',
      value: tune.tireFrontCold,
      subValue: `Hot Target: ${tune.tireFrontHot}`,
    },
    {
      id: 'tire_r',
      category: catTires,
      label: 'Rear Tire Pressure (Cold)',
      value: tune.tireRearCold,
      subValue: `Hot Target: ${tune.tireRearHot}`,
    },

    // 2. GEARING
    {
      id: 'gear_fd',
      category: catGearing,
      label: 'Final Drive',
      value: tune.finalDrive,
      subValue: `Aero Top Speed: ${tune.estimatedTopSpeed}`,
    },
    ...tune.gearRatios.map((r, i) => ({
      id: `gear_${i + 1}`,
      category: catGearing,
      label: `Gear ${i + 1}`,
      value: r.toFixed(2),
      subValue:
        tune.gearMaxSpeeds[i] != null
          ? `Max: ${tune.gearMaxSpeeds[i]} ${inputs.units === 'imperial' ? 'mph' : 'km/h'}`
          : undefined,
    })),

    // 3. ALIGNMENT
    {
      id: 'align_cf',
      category: catAlignment,
      label: 'Front Camber',
      value: tune.camberFront,
    },
    {
      id: 'align_cr',
      category: catAlignment,
      label: 'Rear Camber',
      value: tune.camberRear,
    },
    {
      id: 'align_tf',
      category: catAlignment,
      label: 'Front Toe',
      value: tune.toeFront,
    },
    {
      id: 'align_tr',
      category: catAlignment,
      label: 'Rear Toe',
      value: tune.toeRear,
    },
    {
      id: 'align_caster',
      category: catAlignment,
      label: 'Front Caster Angle',
      value: tune.caster,
    },

    // 4. ANTI-ROLL BARS
    {
      id: 'arb_f',
      category: catArbs,
      label: 'Front Anti-Roll Bar',
      value: tune.arbFront,
    },
    {
      id: 'arb_r',
      category: catArbs,
      label: 'Rear Anti-Roll Bar',
      value: tune.arbRear,
      subValue: tune.handlingBiasNote,
    },

    // 5. SPRINGS & RIDE HEIGHT
    {
      id: 'sp_f',
      category: catSprings,
      label: 'Front Springs',
      value: tune.springFront,
    },
    {
      id: 'sp_r',
      category: catSprings,
      label: 'Rear Springs',
      value: tune.springRear,
    },
    {
      id: 'rh_f',
      category: catSprings,
      label: 'Front Ride Height',
      value: tune.heightFront,
    },
    {
      id: 'rh_r',
      category: catSprings,
      label: 'Rear Ride Height',
      value: tune.heightRear,
    },

    // 6. DAMPING
    {
      id: 'damp_reb_f',
      category: catDamping,
      label: 'Front Rebound Stiffness',
      value: tune.rebFront,
    },
    {
      id: 'damp_reb_r',
      category: catDamping,
      label: 'Rear Rebound Stiffness',
      value: tune.rebRear,
    },
    {
      id: 'damp_bmp_f',
      category: catDamping,
      label: 'Front Bump Stiffness',
      value: tune.bmpFront,
    },
    {
      id: 'damp_bmp_r',
      category: catDamping,
      label: 'Rear Bump Stiffness',
      value: tune.bmpRear,
    },

    // 7. AERO DOWNFORCE
    {
      id: 'aero_f',
      category: catAero,
      label: 'Front Downforce',
      value: tune.aeroFront,
    },
    {
      id: 'aero_r',
      category: catAero,
      label: 'Rear Downforce',
      value: tune.aeroRear,
    },

    // 8. BRAKES
    {
      id: 'brake_bal',
      category: catBrakes,
      label: 'Braking Balance',
      value: tune.brakeBalance,
      subValue: tune.brakeBalanceNote,
    },
    {
      id: 'brake_pres',
      category: catBrakes,
      label: 'Braking Pressure',
      value: tune.brakePressure,
    },

    // 9. DIFFERENTIAL
    ...(tune.diffFront
      ? [
          {
            id: 'diff_f',
            category: catDiff,
            label: 'Front Differential (Acc / Dec)',
            value: tune.diffFront,
          },
        ]
      : []),
    ...(tune.diffRear
      ? [
          {
            id: 'diff_r',
            category: catDiff,
            label: 'Rear Differential (Acc / Dec)',
            value: tune.diffRear,
          },
        ]
      : []),
    ...(tune.diffCenter
      ? [
          {
            id: 'diff_c',
            category: catDiff,
            label: 'Center Differential Bias',
            value: tune.diffCenter,
          },
        ]
      : []),
  ];

  const totalCount = items.length;
  const checkedCount = items.filter(i => activeCheckedIds.has(i.id)).length;
  const pct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  const progressAnim = useRef(new Animated.Value(pct)).current;
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: pct,
      duration: 180,
      easing: FAST_EASE,
      useNativeDriver: false,
    }).start();
  }, [pct, progressAnim]);

  const toggleCheck = (id: string) => {
    if (onToggleCheck) {
      onToggleCheck(id);
      return;
    }
    setInternalCheckedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyOrShareText(text);
    if (!ok || !isMountedRef.current) return;
    if (copiedIdTimerRef.current) clearTimeout(copiedIdTimerRef.current);
    setCopiedId(id);
    copiedIdTimerRef.current = setTimeout(() => {
      setCopiedId(null);
      copiedIdTimerRef.current = null;
    }, 1500);
  };

  const handleCopyTuneCard = async () => {
    const cardText = formatShareableTuneCard(inputs, tune);
    const ok = await copyOrShareText(cardText);
    if (!ok || !isMountedRef.current) return;
    if (copiedCardTimerRef.current) clearTimeout(copiedCardTimerRef.current);
    setCopiedCard(true);
    copiedCardTimerRef.current = setTimeout(() => {
      setCopiedCard(false);
      copiedCardTimerRef.current = null;
    }, 1800);
  };

  const handleCheckAll = () => {
    const allIds = items.map(i => i.id);
    if (onCheckAll) {
      onCheckAll(allIds);
    } else {
      setInternalCheckedIds(new Set(allIds));
    }
  };

  const handleReset = () => {
    if (onResetChecks) {
      onResetChecks();
    } else {
      setInternalCheckedIds(new Set());
    }
  };

  const visibleItems = hideApplied
    ? items.filter(i => !activeCheckedIds.has(i.id))
    : items;
  const visibleCategories = Array.from(new Set(visibleItems.map(i => i.category)));

  const handleJumpToCategory = (cat: string) => {
    if (jumpHasMovedRef.current) return;
    setSelectedJumpCat(cat);
    const y = sectionYRef.current.get(cat);
    if (y !== undefined) {
      scrollAreaRef.current?.scrollTo({ y, animated: true });
    }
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
              <Text style={styles.modalTitle}>{t('inGameTuneCompanion')}</Text>
              <Text style={styles.modalSubtitle}>
                {t('appliedProgress', { checked: checkedCount, total: totalCount, pct })}
              </Text>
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

          {/* Progress Bar */}
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
          </View>

          {/* Quick Actions */}
          <View style={styles.toolbarRow}>
            <TouchableOpacity
              style={[styles.copyCardBtn, copiedCard && styles.copyCardBtnCopied]}
              onPress={handleCopyTuneCard}
              accessibilityRole="button"
              accessibilityLabel={copiedCard ? t('tuneCardCopied') : t('copyTuneCard')}
            >
              {copiedCard ? (
                <Check size={12} color={THEME.bgCanvas} strokeWidth={2.8} />
              ) : Platform.OS === 'web' ? (
                <Copy size={12} color={THEME.accentSteel} strokeWidth={2.4} />
              ) : (
                <Share2 size={12} color={THEME.accentSteel} strokeWidth={2.4} />
              )}
              <Text style={[styles.copyCardBtnText, copiedCard && styles.copyCardBtnTextCopied]}>
                {copiedCard ? t('tuneCardCopied') : t('copyTuneCard')}
              </Text>
            </TouchableOpacity>

            <View style={styles.toolbarRight}>
              <TouchableOpacity
                style={[styles.toolBtn, hideApplied && styles.toolBtnActive]}
                onPress={() => setHideApplied(prev => !prev)}
                accessibilityRole="button"
                accessibilityState={{ selected: hideApplied }}
                accessibilityLabel={hideApplied ? t('showAllItems') : t('hideApplied')}
              >
                <View style={styles.toolBtnInner}>
                  {hideApplied ? (
                    <Eye size={12} color={THEME.accentBrand} strokeWidth={2.4} />
                  ) : (
                    <EyeOff size={12} color={THEME.textSecondary} strokeWidth={2.2} />
                  )}
                  <Text style={[styles.toolBtnText, hideApplied && styles.toolBtnTextActive]}>
                    {hideApplied ? t('showAllItems') : t('hideApplied')}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toolBtn}
                onPress={handleCheckAll}
                accessibilityRole="button"
                accessibilityLabel={t('checkAll')}
              >
                <Text style={styles.toolBtnText}>{t('checkAll')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toolBtn}
                onPress={handleReset}
                accessibilityRole="button"
                accessibilityLabel={t('reset')}
              >
                <Text style={styles.toolBtnText}>{t('reset')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Horizontal Category Jump Bar */}
          {visibleCategories.length > 0 ? (
            <ScrollView
              ref={jumpScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.jumpBarScroll}
              contentContainerStyle={styles.jumpBarContent}
              onLayout={handleJumpLayout}
              onContentSizeChange={handleJumpContentSizeChange}
              onScroll={handleJumpScroll}
              scrollEventThrottle={16}
            >
              {visibleCategories.map(cat => {
                const isSelected = selectedJumpCat === cat;
                const jumpLabel = jumpLabels.get(cat) || cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.jumpPill, isSelected && styles.jumpPillActive]}
                    onPress={() => handleJumpToCategory(cat)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={jumpLabel}
                  >
                    <Text style={[styles.jumpPillText, isSelected && styles.jumpPillTextActive]}>
                      {jumpLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Checklist Items Scroll */}
          <ScrollView
            ref={scrollAreaRef}
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
          >
            {visibleCategories.length === 0 ? (
              <View style={styles.emptyFilterState}>
                <View style={styles.emptyFilterIcon}>
                  <Check size={20} color={THEME.accentSuccess} strokeWidth={2.8} />
                </View>
                <Text style={styles.emptyFilterTitle}>
                  {t('appliedProgress', { checked: checkedCount, total: totalCount, pct })}
                </Text>
                <TouchableOpacity
                  style={styles.emptyFilterBtn}
                  onPress={() => setHideApplied(false)}
                  accessibilityRole="button"
                  accessibilityLabel={t('showAllItems')}
                >
                  <Text style={styles.emptyFilterBtnText}>{t('showAllItems')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              visibleCategories.map(cat => {
                const catItems = visibleItems.filter(i => i.category === cat);
                return (
                  <View
                    key={cat}
                    style={styles.categorySection}
                    onLayout={e => {
                      sectionYRef.current.set(cat, e.nativeEvent.layout.y);
                    }}
                  >
                    <Text style={styles.categoryHeader}>{cat}</Text>
                    {catItems.map(item => {
                      const isChecked = activeCheckedIds.has(item.id);
                      const isCopied = copiedId === item.id;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          activeOpacity={0.7}
                          style={[styles.itemRow, isChecked && styles.itemRowChecked]}
                          onPress={() => toggleCheck(item.id)}
                        >
                          {/* Checkbox box */}
                          <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                            {isChecked && <Check size={12} color={THEME.bgCanvas} strokeWidth={3} />}
                          </View>

                          {/* Labels & Values */}
                          <View style={styles.itemInfo}>
                            <Text
                              style={[
                                styles.itemLabel,
                                isChecked && styles.itemLabelChecked,
                              ]}
                            >
                              {item.label}
                            </Text>
                            {item.subValue ? (
                              <Text style={styles.itemSubValue}>{item.subValue}</Text>
                            ) : null}
                          </View>

                          <Text
                            style={[
                              styles.itemValue,
                              isChecked && styles.itemValueChecked,
                            ]}
                          >
                            {item.value}
                          </Text>

                          {/* Copy Button */}
                          <TouchableOpacity
                            style={[styles.copyBtn, isCopied && styles.copyBtnCopied]}
                            onPress={e => {
                              e.stopPropagation?.();
                              handleCopy(item.id, item.value);
                            }}
                          >
                            <Text
                              style={[
                                styles.copyBtnText,
                                isCopied && styles.copyBtnTextCopied,
                              ]}
                            >
                              {isCopied ? t('copied') : t('copy')}
                            </Text>
                          </TouchableOpacity>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Close button */}
          <TouchableOpacity style={styles.bottomCloseBtn} onPress={onClose}>
            <Text style={styles.bottomCloseBtnText}>{t('doneTuning')}</Text>
          </TouchableOpacity>
        </AnimatedModalCard>
      </View>
    </Modal>
  );
};

export const CompanionChecklistModal: React.FC<CompanionChecklistModalProps> = React.memo(
  function CompanionChecklistModal(props) {
    if (!props.visible) return null;
    return <CompanionChecklistModalContent {...props} />;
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
    fontSize: 17,
    fontWeight: '900',
    color: THEME.textPrimary,
    letterSpacing: 0.4,
  },
  modalSubtitle: {
    fontSize: 11.5,
    color: THEME.accentAmber,
    fontWeight: '700',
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
  progressTrack: {
    height: 8,
    backgroundColor: THEME.bgElevated,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  progressBar: {
    height: '100%',
    backgroundColor: THEME.accentBrand,
    borderRadius: 999,
  },
  toolbarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  toolbarRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  copyCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 999,
  },
  copyCardBtnCopied: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
  },
  copyCardBtnText: {
    color: THEME.accentSteel,
    fontSize: 11.5,
    fontWeight: '800',
  },
  copyCardBtnTextCopied: {
    color: THEME.bgCanvas,
  },
  toolBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 999,
  },
  toolBtnActive: {
    backgroundColor: THEME.accentBrandDim,
    borderColor: THEME.accentBrand,
  },
  toolBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  toolBtnText: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  toolBtnTextActive: {
    color: THEME.accentBrand,
    fontWeight: '800',
  },
  jumpBarScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 10,
  },
  jumpBarContent: {
    gap: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  jumpPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  jumpPillActive: {
    backgroundColor: THEME.accentAmberDim,
    borderColor: THEME.accentAmber,
  },
  jumpPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  jumpPillTextActive: {
    color: THEME.accentAmber,
    fontWeight: '800',
  },
  scrollArea: {
    flexShrink: 1,
    marginBottom: 12,
  },
  emptyFilterState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyFilterIcon: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: THEME.accentSuccessDim,
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFilterTitle: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyFilterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  emptyFilterBtnText: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  categorySection: {
    marginBottom: 14,
  },
  categoryHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.accentAmber,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    paddingBottom: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.bgElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 6,
    gap: 10,
  },
  itemRowChecked: {
    backgroundColor: THEME.bgCanvas,
    borderColor: 'rgba(74, 222, 128, 0.35)',
    opacity: 0.72,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: THEME.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.bgCard,
  },
  checkboxChecked: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
    borderRadius: 999,
  },
  itemInfo: {
    flex: 1,
  },
  itemLabel: {
    color: THEME.textPrimary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  itemLabelChecked: {
    color: THEME.textMuted,
    textDecorationLine: 'line-through',
  },
  itemSubValue: {
    color: THEME.accentSteel,
    fontSize: 10.5,
    fontStyle: 'italic',
    marginTop: 1,
  },
  itemValue: {
    color: THEME.textPrimary,
    fontSize: 12.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginRight: 6,
  },
  itemValueChecked: {
    color: THEME.textMuted,
  },
  copyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: THEME.bgCard,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    borderRadius: 999,
  },
  copyBtnCopied: {
    backgroundColor: THEME.accentSuccess,
    borderColor: THEME.accentSuccess,
  },
  copyBtnText: {
    color: THEME.textSecondary,
    fontSize: 10.5,
    fontWeight: '700',
  },
  copyBtnTextCopied: {
    color: THEME.bgCanvas,
  },
  bottomCloseBtn: {
    backgroundColor: THEME.accentBrand,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  bottomCloseBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
