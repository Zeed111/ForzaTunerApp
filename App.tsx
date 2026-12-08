import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  ScrollView,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react-native';
import {
  CarCategory,
  ConfirmDialogConfig,
  MobileTab,
  OutputTab,
  PI_CLASSES,
  TuneResult,
  VehicleInputs,
} from './src/types/tuning';
import { formatShareableTuneCard, copyOrShareText } from './src/utils/shareTuneCard';
import { configureSnappyLayout, FadeSlideIn, FAST_EASE } from './src/utils/motion';
import { useTunerState } from './src/hooks/useTunerState';
import { useGaragePresets } from './src/hooks/useGaragePresets';
import { useKeyboardInset } from './src/hooks/useKeyboardInset';
import { FormNavigationProvider, useFormNavigation } from './src/context/FormNavigationContext';
import { HeaderCommandBar } from './src/components/layout/HeaderCommandBar';
import { ActiveVehicleHero } from './src/components/layout/ActiveVehicleHero';
import { StickyMobileBar } from './src/components/layout/StickyMobileBar';
import { KeyboardAccessoryBar } from './src/components/layout/KeyboardAccessoryBar';
import { ChassisPowerCard } from './src/components/cards/ChassisPowerCard';
import { TiresKinematicsCard } from './src/components/cards/TiresKinematicsCard';
import { SuspensionLimitsCard } from './src/components/cards/SuspensionLimitsCard';
import { AeroLimitsCard } from './src/components/cards/AeroLimitsCard';
import { EngineGearingCard } from './src/components/cards/EngineGearingCard';
import { TuneOutputCard } from './src/components/cards/TuneOutputCard';
import { TuneDoctorModal } from './src/components/modals/TuneDoctorModal';
import { CompanionChecklistModal } from './src/components/modals/CompanionChecklistModal';
import { GaragePresetsModal } from './src/components/modals/GaragePresetsModal';
import { TuningGuideModal, GuideSectionTab } from './src/components/modals/TuningGuideModal';
import { ConfirmDialogModal } from './src/components/modals/ConfirmDialogModal';
import { THEME } from './src/theme';
import { t } from './src/i18n';

const WEB_FROSTED_GLASS: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(16px) saturate(160%)',
        WebkitBackdropFilter: 'blur(16px) saturate(160%)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
      } as unknown as ViewStyle)
    : undefined;

const MOBILE_TAB_ITEMS: { key: MobileTab; label: string; flexWeight: number }[] = [
  { key: 'specs', label: t('tabSpecs'), flexWeight: 1.35 },
  { key: 'limits', label: t('tabLimits'), flexWeight: 1.45 },
  { key: 'tune', label: t('tabTune'), flexWeight: 1.15 },
  { key: 'all', label: t('tabAll'), flexWeight: 0.65 },
];

interface MobileKeyboardChromeProps {
  isWideScreen: boolean;
  isKeyboardVisible: boolean;
  bottomInset: number;
  tune: TuneResult;
  mobileTab: MobileTab;
  onNavigateTab: (tab: MobileTab) => void;
  onOpenChecklist: () => void;
  checkedCount: number;
}

const MobileKeyboardChrome: React.FC<MobileKeyboardChromeProps> = React.memo(
  function MobileKeyboardChrome({
    isWideScreen,
    isKeyboardVisible,
    bottomInset,
    tune,
    mobileTab,
    onNavigateTab,
    onOpenChecklist,
    checkedCount,
  }) {
    const formNav = useFormNavigation();

    if (isWideScreen) {
      return null;
    }

    if (isKeyboardVisible) {
      if (formNav?.activeFieldId) {
        const activeId = formNav.activeFieldId;
        return (
          <KeyboardAccessoryBar
            label={formNav.activeFieldLabel}
            canGoPrev={formNav.canGoPrev}
            canGoNext={formNav.canGoNext}
            onPrev={() => formNav.focusPrev(activeId)}
            onNext={() => formNav.focusNext(activeId)}
            onDone={formNav.dismissKeyboard}
          />
        );
      }
      return null;
    }

    return (
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingBottomBarWrap,
          { paddingBottom: Math.max(10, bottomInset + 6) },
        ]}
      >
        <StickyMobileBar
          tune={tune}
          mobileTab={mobileTab}
          onNavigateTab={onNavigateTab}
          onOpenChecklist={onOpenChecklist}
          checkedCount={checkedCount}
        />
      </View>
    );
  }
);

function AppContent() {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWideScreen = windowWidth >= 920;
  const isNarrowMobile = windowWidth < 520;

  const scrollRef = useRef<ScrollView>(null);
  const keyboardFrameRef = useRef<View>(null);
  const scrollViewportRef = useRef<View>(null);
  const scrollOffsetRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const shareCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presetCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabLayoutsRef = useRef<Partial<Record<MobileTab, { x: number; width: number }>>>({});
  const tabIndicatorX = useRef(new Animated.Value(0)).current;
  const tabIndicatorW = useRef(new Animated.Value(0)).current;
  const tabIndicatorInitializedRef = useRef(false);
  const [hasMeasuredTabs, setHasMeasuredTabs] = useState(false);

  const { keyboardInset, isKeyboardVisible } = useKeyboardInset({
    containerRef: keyboardFrameRef,
    subtractSafeAreaBottomOnIOS: true,
  });

  const [mobileTab, setMobileTab] = useState<MobileTab>('specs');
  const [outputTab, setOutputTab] = useState<OutputTab>('all');
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const [doctorModalVisible, setDoctorModalVisible] = useState(false);
  const [checklistModalVisible, setChecklistModalVisible] = useState(false);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [guideModalVisible, setGuideModalVisible] = useState(false);
  const [guideInitialTab, setGuideInitialTab] = useState<GuideSectionTab>('all');
  const [copiedShareCard, setCopiedShareCard] = useState(false);
  const [copiedPresetId, setCopiedPresetId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogConfig | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (shareCopyTimerRef.current) {
        clearTimeout(shareCopyTimerRef.current);
        shareCopyTimerRef.current = null;
      }
      if (presetCopyTimerRef.current) {
        clearTimeout(presetCopyTimerRef.current);
        presetCopyTimerRef.current = null;
      }
    };
  }, []);

  const openGuideModal = useCallback((tab: GuideSectionTab = 'all') => {
    setGuideInitialTab(tab);
    setGuideModalVisible(true);
  }, []);

  const {
    inputs,
    setInputs,
    tune,
    powerUnit,
    setPowerUnit,
    selectedGear,
    setSelectedGear,
    checklistCheckedIds,
    setChecklistCheckedIds,
    updateNumeric,
    toggleUnits,
    handleAutoScaleLimits,
    handleReset,
  } = useTunerState({ onRequestConfirm: setConfirmDialog });

  const handlePresetLoaded = useCallback(() => {
    setChecklistCheckedIds(new Set());
    setPresetModalVisible(false);
  }, [setChecklistCheckedIds]);

  const {
    savedPresets,
    presetNameInput,
    setPresetNameInput,
    presetError,
    clearPresetError,
    presetSavedBanner,
    isPresetModified,
    handleSavePreset,
    handleUpdateActivePreset,
    handleLoadPreset,
    handleDeletePreset,
  } = useGaragePresets({
    inputs,
    setInputs,
    onPresetLoaded: handlePresetLoaded,
    onRequestConfirm: setConfirmDialog,
  });

  const handleCopyShareCard = useCallback(
    async (
      targetInputs: VehicleInputs = inputs,
      targetTune: TuneResult = tune,
      presetId?: string
    ) => {
      const ok = await copyOrShareText(formatShareableTuneCard(targetInputs, targetTune));
      if (!ok || !isMountedRef.current) return;
      if (presetId) {
        if (presetCopyTimerRef.current) {
          clearTimeout(presetCopyTimerRef.current);
        }
        setCopiedPresetId(presetId);
        presetCopyTimerRef.current = setTimeout(() => {
          presetCopyTimerRef.current = null;
          setCopiedPresetId(prev => (prev === presetId ? null : prev));
        }, 1800);
      } else {
        if (shareCopyTimerRef.current) {
          clearTimeout(shareCopyTimerRef.current);
        }
        setCopiedShareCard(true);
        shareCopyTimerRef.current = setTimeout(() => {
          shareCopyTimerRef.current = null;
          setCopiedShareCard(false);
        }, 1800);
      }
    },
    [inputs, tune]
  );

  const handleCopyCurrentShareCard = useCallback(() => {
    void handleCopyShareCard();
  }, [handleCopyShareCard]);

  const toggleSection = useCallback((key: string) => {
    configureSnappyLayout();
    setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleToggleChassis = useCallback(() => toggleSection('chassis'), [toggleSection]);
  const handleToggleTires = useCallback(() => toggleSection('tires'), [toggleSection]);
  const handleToggleLimits = useCallback(() => toggleSection('limits'), [toggleSection]);
  const handleToggleAero = useCallback(() => toggleSection('aero'), [toggleSection]);
  const handleToggleEngine = useCallback(() => toggleSection('engine'), [toggleSection]);

  const handleCyclePiClass = useCallback(() => {
    setInputs(prev => {
      const currentIdx = PI_CLASSES.indexOf(
        (prev.piClass?.toUpperCase() || 'A') as (typeof PI_CLASSES)[number]
      );
      const nextPi = PI_CLASSES[(currentIdx + 1) % PI_CLASSES.length];
      return { ...prev, piClass: nextPi };
    });
  }, [setInputs]);

  const handleNavigateMobileTab = useCallback((tab: MobileTab) => {
    setMobileTab(tab);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  const handleNavigateSection = useCallback((direction: 'next' | 'prev') => {
    if (direction === 'next') {
      setCollapsedSections(prev => (prev.limits ? { ...prev, limits: false } : prev));
      setMobileTab('limits');
    } else {
      setCollapsedSections(prev => (prev.tires ? { ...prev, tires: false } : prev));
      setMobileTab('specs');
    }
  }, []);

  const visibleSectionKeys = useMemo(() => {
    if (isWideScreen || mobileTab === 'all') {
      return ['chassis', 'tires', 'limits', 'aero', 'engine'];
    }
    if (mobileTab === 'specs') return ['chassis', 'tires'];
    if (mobileTab === 'limits') return ['limits', 'aero', 'engine'];
    return [];
  }, [isWideScreen, mobileTab]);

  const areAllVisibleCollapsed =
    visibleSectionKeys.length > 0 &&
    visibleSectionKeys.every(k => Boolean(collapsedSections[k]));

  const handleToggleAllSections = useCallback(() => {
    configureSnappyLayout();
    setCollapsedSections(prev => {
      const shouldExpand = visibleSectionKeys.every(k => Boolean(prev[k]));
      const next = { ...prev };
      for (const key of visibleSectionKeys) {
        next[key] = !shouldExpand;
      }
      return next;
    });
  }, [visibleSectionKeys]);

  const syncTabIndicator = useCallback(
    (tab: MobileTab, animate: boolean) => {
      const layout = tabLayoutsRef.current[tab];
      if (!layout || layout.width <= 0) return;
      if (!tabIndicatorInitializedRef.current || !animate) {
        tabIndicatorX.setValue(layout.x);
        tabIndicatorW.setValue(layout.width);
        tabIndicatorInitializedRef.current = true;
        setHasMeasuredTabs(true);
        return;
      }
      Animated.parallel([
        Animated.timing(tabIndicatorX, {
          toValue: layout.x,
          duration: 180,
          easing: FAST_EASE,
          useNativeDriver: false,
        }),
        Animated.timing(tabIndicatorW, {
          toValue: layout.width,
          duration: 180,
          easing: FAST_EASE,
          useNativeDriver: false,
        }),
      ]).start();
    },
    [tabIndicatorW, tabIndicatorX]
  );

  useEffect(() => {
    if (!isWideScreen) {
      syncTabIndicator(mobileTab, tabIndicatorInitializedRef.current);
    }
  }, [isWideScreen, mobileTab, windowWidth, syncTabIndicator]);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const openGuideAll = useCallback(() => openGuideModal('all'), [openGuideModal]);
  const openGuideCategory = useCallback(() => openGuideModal('category'), [openGuideModal]);
  const openGuideBias = useCallback(() => openGuideModal('bias'), [openGuideModal]);
  const handleCloseGuide = useCallback(() => setGuideModalVisible(false), []);

  const handleOpenDoctor = useCallback(() => setDoctorModalVisible(true), []);
  const handleCloseDoctor = useCallback(() => setDoctorModalVisible(false), []);
  const handleOpenChecklist = useCallback(() => setChecklistModalVisible(true), []);
  const handleCloseChecklist = useCallback(() => setChecklistModalVisible(false), []);
  const handleOpenGarage = useCallback(() => {
    clearPresetError();
    setPresetModalVisible(true);
  }, [clearPresetError]);
  const handleCloseGarage = useCallback(() => {
    clearPresetError();
    setPresetModalVisible(false);
  }, [clearPresetError]);

  const handleApplyDoctorFix = useCallback(
    (newInputs: VehicleInputs) => setInputs(newInputs),
    [setInputs]
  );

  const handleToggleChecklistId = useCallback(
    (id: string) => {
      setChecklistCheckedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    },
    [setChecklistCheckedIds]
  );

  const handleCheckAllChecklist = useCallback(
    (allIds: string[]) => setChecklistCheckedIds(new Set(allIds)),
    [setChecklistCheckedIds]
  );

  const handleResetChecklist = useCallback(
    () => setChecklistCheckedIds(new Set()),
    [setChecklistCheckedIds]
  );

  const handleSelectGuideCategory = useCallback(
    (cat: CarCategory) => setInputs(prev => ({ ...prev, category: cat })),
    [setInputs]
  );

  const handleSelectGuideBias = useCallback(
    (bias: number) => setInputs(prev => ({ ...prev, handlingBias: bias })),
    [setInputs]
  );

  const handleDismissConfirmDialog = useCallback(() => setConfirmDialog(null), []);

  const weightKg = inputs.units === 'imperial' ? inputs.weight / 2.20462 : inputs.weight;
  const ptwVal = Math.round((inputs.hp / Math.max(100, weightKg)) * 1000);

  const showSpecsCards = isWideScreen || mobileTab === 'specs' || mobileTab === 'all';
  const showLimitsCards = isWideScreen || mobileTab === 'limits' || mobileTab === 'all';
  const showTuneCard = isWideScreen || mobileTab === 'tune' || mobileTab === 'all';

  const baseHorizontalPad = isWideScreen ? 14 : isNarrowMobile ? 12 : 14;
  const scrollPaddingBottom = isWideScreen
    ? 48 + insets.bottom
    : isKeyboardVisible
    ? 56
    : 104 + insets.bottom;

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <View
        ref={keyboardFrameRef}
        collapsable={false}
        style={[styles.keyboardFrame, { paddingBottom: keyboardInset }]}
      >
        <FormNavigationProvider
          scrollRef={scrollRef}
          scrollViewportRef={scrollViewportRef}
          scrollOffsetRef={scrollOffsetRef}
          keyboardInset={keyboardInset}
          isKeyboardVisible={isKeyboardVisible}
          canNavigateNextSection={!isWideScreen && mobileTab === 'specs'}
          canNavigatePrevSection={!isWideScreen && mobileTab === 'limits'}
          onNavigateSection={!isWideScreen ? handleNavigateSection : undefined}
        >
          <View ref={scrollViewportRef} collapsable={false} style={styles.scrollViewport}>
            <ScrollView
              ref={scrollRef}
              style={styles.scrollView}
              contentContainerStyle={[
                styles.container,
                isWideScreen
                  ? styles.containerWide
                  : [
                      styles.containerMobile,
                      isNarrowMobile && styles.containerNarrowMobile,
                    ],
                {
                  paddingTop: baseHorizontalPad + insets.top,
                  paddingLeft: baseHorizontalPad + insets.left,
                  paddingRight: baseHorizontalPad + insets.right,
                  paddingBottom: scrollPaddingBottom,
                },
              ]}
              stickyHeaderIndices={!isWideScreen ? [2] : undefined}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              scrollEventThrottle={16}
              onScroll={handleScroll}
            >
              <HeaderCommandBar
                isWideScreen={isWideScreen}
                units={inputs.units}
                onToggleUnits={toggleUnits}
                onReset={handleReset}
                onOpenGuide={openGuideAll}
                onOpenDoctor={handleOpenDoctor}
                onOpenChecklist={handleOpenChecklist}
                onOpenGarage={handleOpenGarage}
              />

              <ActiveVehicleHero
                inputs={inputs}
                ptwVal={ptwVal}
                powerUnit={powerUnit}
                isPresetModified={isPresetModified}
                onOpenGarage={handleOpenGarage}
                onOpenDoctor={handleOpenDoctor}
                onCyclePiClass={handleCyclePiClass}
              />

              {!isWideScreen && (
                <View
                  pointerEvents="box-none"
                  style={[
                    styles.stickyMobileNavWrapper,
                    { paddingTop: Math.max(6, insets.top + 4) },
                  ]}
                >
                  <View style={[styles.mobileTabBar, WEB_FROSTED_GLASS]}>
                    {hasMeasuredTabs ? (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.mobileTabIndicator,
                          {
                            width: tabIndicatorW,
                            transform: [{ translateX: tabIndicatorX }],
                          },
                        ]}
                      />
                    ) : null}
                    {MOBILE_TAB_ITEMS.map(tab => {
                      const isActive = mobileTab === tab.key;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          onLayout={e => {
                            const { x, width } = e.nativeEvent.layout;
                            tabLayoutsRef.current[tab.key] = { x, width };
                            if (tab.key === mobileTab) {
                              syncTabIndicator(mobileTab, false);
                            }
                          }}
                          style={[
                            styles.mobileTabPill,
                            { flex: tab.flexWeight },
                            isActive && !hasMeasuredTabs && styles.mobileTabPillActive,
                          ]}
                          onPress={() => setMobileTab(tab.key)}
                          accessibilityRole="button"
                          accessibilityLabel={tab.label}
                          accessibilityState={{ selected: isActive }}
                          hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                        >
                          <Text
                            numberOfLines={1}
                            style={[styles.mobileTabText, isActive && styles.mobileTabTextActive]}
                          >
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {mobileTab !== 'tune' && (
                    <View pointerEvents="box-none" style={styles.mobileSectionToolsRow}>
                      <TouchableOpacity
                        style={[styles.expandToggleBtn, WEB_FROSTED_GLASS]}
                        onPress={handleToggleAllSections}
                        accessibilityRole="button"
                        accessibilityLabel={
                          areAllVisibleCollapsed ? t('expandAll') : t('collapseAll')
                        }
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        {areAllVisibleCollapsed ? (
                          <ChevronsUpDown size={12} color={THEME.textSecondary} strokeWidth={2.4} />
                        ) : (
                          <ChevronsDownUp size={12} color={THEME.textSecondary} strokeWidth={2.4} />
                        )}
                        <Text style={styles.expandToggleText}>
                          {areAllVisibleCollapsed ? t('expandAll') : t('collapseAll')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              <FadeSlideIn
                triggerKey={isWideScreen ? 'wide' : mobileTab}
                offsetY={5}
                duration={150}
                initialOpacity={0.35}
                style={isWideScreen ? styles.mainGridWide : styles.mainGridNarrow}
              >
                {(showSpecsCards || showLimitsCards) && (
                  <View style={isWideScreen ? styles.leftColumnWide : styles.columnFull}>
                    {showSpecsCards && (
                      <>
                        <ChassisPowerCard
                          inputs={inputs}
                          powerUnit={powerUnit}
                          onChangePowerUnit={setPowerUnit}
                          onUpdateInputs={setInputs}
                          onUpdateNumeric={updateNumeric}
                          onOpenCategoryGuide={openGuideCategory}
                          collapsed={!!collapsedSections.chassis}
                          onToggleCollapse={handleToggleChassis}
                        />
                        <TiresKinematicsCard
                          inputs={inputs}
                          onUpdateInputs={setInputs}
                          onUpdateNumeric={updateNumeric}
                          collapsed={!!collapsedSections.tires}
                          onToggleCollapse={handleToggleTires}
                        />
                      </>
                    )}

                    {showLimitsCards && (
                      <>
                        <SuspensionLimitsCard
                          inputs={inputs}
                          onUpdateInputs={setInputs}
                          onUpdateNumeric={updateNumeric}
                          onAutoScaleLimits={handleAutoScaleLimits}
                          onOpenBiasGuide={openGuideBias}
                          collapsed={!!collapsedSections.limits}
                          onToggleCollapse={handleToggleLimits}
                        />
                        <AeroLimitsCard
                          inputs={inputs}
                          onUpdateInputs={setInputs}
                          onUpdateNumeric={updateNumeric}
                          collapsed={!!collapsedSections.aero}
                          onToggleCollapse={handleToggleAero}
                        />
                        <EngineGearingCard
                          inputs={inputs}
                          onUpdateInputs={setInputs}
                          onUpdateNumeric={updateNumeric}
                          collapsed={!!collapsedSections.engine}
                          onToggleCollapse={handleToggleEngine}
                        />
                      </>
                    )}
                  </View>
                )}

                {showTuneCard && (
                  <View style={isWideScreen ? styles.rightColumnWide : styles.columnFull}>
                    <TuneOutputCard
                      inputs={inputs}
                      tune={tune}
                      outputTab={outputTab}
                      onChangeOutputTab={setOutputTab}
                      selectedGear={selectedGear}
                      onSelectGear={setSelectedGear}
                      copiedShareCard={copiedShareCard}
                      onCopyShareCard={handleCopyCurrentShareCard}
                      onOpenChecklist={handleOpenChecklist}
                    />
                  </View>
                )}
              </FadeSlideIn>
            </ScrollView>
          </View>

          <MobileKeyboardChrome
            isWideScreen={isWideScreen}
            isKeyboardVisible={isKeyboardVisible}
            bottomInset={insets.bottom}
            tune={tune}
            mobileTab={mobileTab}
            onNavigateTab={handleNavigateMobileTab}
            onOpenChecklist={handleOpenChecklist}
            checkedCount={checklistCheckedIds.size}
          />
        </FormNavigationProvider>
      </View>

      <TuneDoctorModal
        visible={doctorModalVisible}
        onClose={handleCloseDoctor}
        inputs={inputs}
        onApplyFix={handleApplyDoctorFix}
      />

      <CompanionChecklistModal
        visible={checklistModalVisible}
        onClose={handleCloseChecklist}
        tune={tune}
        inputs={inputs}
        checkedIds={checklistCheckedIds}
        onToggleCheck={handleToggleChecklistId}
        onCheckAll={handleCheckAllChecklist}
        onResetChecks={handleResetChecklist}
      />

      <GaragePresetsModal
        visible={presetModalVisible}
        onClose={handleCloseGarage}
        presetNameInput={presetNameInput}
        onChangePresetName={setPresetNameInput}
        savedPresets={savedPresets}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
        copiedPresetId={copiedPresetId}
        onCopyPresetCard={handleCopyShareCard}
        activePresetName={inputs.activePresetName}
        isPresetModified={isPresetModified}
        presetError={presetError}
        presetSavedBanner={presetSavedBanner}
        onUpdateActivePreset={handleUpdateActivePreset}
        powerUnit={powerUnit}
      />

      <TuningGuideModal
        visible={guideModalVisible}
        initialTab={guideInitialTab}
        onClose={handleCloseGuide}
        inputs={inputs}
        onSelectCategory={handleSelectGuideCategory}
        onSelectBias={handleSelectGuideBias}
      />

      <ConfirmDialogModal
        config={confirmDialog}
        onDismiss={handleDismissConfirmDialog}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider style={styles.provider}>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  provider: {
    flex: 1,
    backgroundColor: THEME.bgCanvas,
  },
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bgCanvas,
  },
  keyboardFrame: {
    flex: 1,
  },
  scrollViewport: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  floatingBottomBarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  container: {
    padding: 14,
    width: '100%',
    alignSelf: 'center',
  },
  containerMobile: {
    maxWidth: 640,
  },
  containerNarrowMobile: {
    padding: 12,
  },
  containerWide: {
    maxWidth: 1220,
  },
  stickyMobileNavWrapper: {
    backgroundColor: 'transparent',
    paddingBottom: 6,
    marginBottom: 8,
  },
  mobileTabBar: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: 'rgba(23, 26, 33, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 999,
    padding: 4,
    gap: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  mobileTabIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    borderRadius: 999,
    backgroundColor: THEME.accentBrand,
  },
  mobileTabPill: {
    zIndex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  mobileTabPillActive: {
    backgroundColor: THEME.accentBrand,
  },
  mobileTabText: {
    color: THEME.textSecondary,
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  mobileTabTextActive: {
    color: '#ffffff',
  },
  mobileSectionToolsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  expandToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(23, 26, 33, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    minHeight: 30,
  },
  expandToggleText: {
    color: THEME.textSecondary,
    fontSize: 10.5,
    fontWeight: '700',
  },
  mainGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  mainGridNarrow: {
    flexDirection: 'column',
  },
  leftColumnWide: {
    flex: 1.05,
    minWidth: 0,
  },
  rightColumnWide: {
    flex: 0.95,
    minWidth: 0,
  },
  columnFull: {
    width: '100%',
  },
});
