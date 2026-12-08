import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  UIManager,
  ViewStyle,
} from 'react-native';

export const USE_NATIVE_DRIVER = Platform.OS !== 'web';
export const FAST_EASE = Easing.out(Easing.cubic);
export const FAST_MS = 170;

export const WEB_SMOOTH_TRANSITION: ViewStyle | undefined =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'background-color, border-color, transform, opacity',
        transitionDuration: '140ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      } as unknown as ViewStyle)
    : undefined;

let androidLayoutAnimationInitialized = false;

export function configureSnappyLayout(): void {
  if (Platform.OS === 'web') return;
  if (
    Platform.OS === 'android' &&
    !androidLayoutAnimationInitialized &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
    androidLayoutAnimationInitialized = true;
  }
  LayoutAnimation.configureNext({
    duration: 180,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}

interface AnimatedModalCardProps {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const AnimatedModalCard: React.FC<AnimatedModalCardProps> = React.memo(
  function AnimatedModalCard({ style, children }) {
    const opacity = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(0.95)).current;
    const translateY = useRef(new Animated.Value(14)).current;

    useEffect(() => {
      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 150,
          easing: FAST_EASE,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 300,
          friction: 24,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 170,
          easing: FAST_EASE,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      anim.start();
      return () => {
        anim.stop();
      };
    }, [opacity, scale, translateY]);

    return React.createElement(
      Animated.View,
      {
        style: [
          style,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ],
      },
      children
    );
  }
);

AnimatedModalCard.displayName = 'AnimatedModalCard';

interface FadeSlideInProps {
  triggerKey?: string | number;
  duration?: number;
  offsetY?: number;
  initialOpacity?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const FadeSlideIn: React.FC<FadeSlideInProps> = React.memo(function FadeSlideIn({
  triggerKey,
  duration = 155,
  offsetY = 6,
  initialOpacity = 0.25,
  style,
  children,
}) {
  const opacity = useRef(new Animated.Value(initialOpacity)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;

  useEffect(() => {
    opacity.setValue(initialOpacity);
    translateY.setValue(offsetY);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: FAST_EASE,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        easing: FAST_EASE,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [triggerKey, duration, offsetY, initialOpacity, opacity, translateY]);

  return React.createElement(
    Animated.View,
    {
      style: [
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ],
    },
    children
  );
});

FadeSlideIn.displayName = 'FadeSlideIn';

interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const ScalePressable: React.FC<ScalePressableProps> = React.memo(function ScalePressable({
  scaleTo = 0.96,
  style,
  containerStyle,
  onPressIn,
  onPressOut,
  children,
  ...rest
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn: NonNullable<PressableProps['onPressIn']> = e => {
    Animated.spring(scale, {
      toValue: scaleTo,
      tension: 360,
      friction: 22,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut: NonNullable<PressableProps['onPressOut']> = e => {
    Animated.spring(scale, {
      toValue: 1,
      tension: 320,
      friction: 20,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    onPressOut?.(e);
  };

  return React.createElement(
    Animated.View,
    { style: [containerStyle, { transform: [{ scale }] }] },
    React.createElement(
      Pressable,
      {
        ...rest,
        style,
        onPressIn: handlePressIn,
        onPressOut: handlePressOut,
      },
      children
    )
  );
});

ScalePressable.displayName = 'ScalePressable';
