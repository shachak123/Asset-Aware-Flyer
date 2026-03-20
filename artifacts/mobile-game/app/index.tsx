import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGame } from "@/context/GameContext";
import { LEVELS } from "@/constants/levels";
import { themes } from "@/themes";

const { width: SW } = Dimensions.get("window");

const LOCK_COST = 150;

function StarRow({ count }: { count: number }) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3].map((i) => (
        <Ionicons
          key={i}
          name={i <= count ? "star" : "star-outline"}
          size={12}
          color={i <= count ? "#FFD700" : "rgba(255,255,255,0.3)"}
        />
      ))}
    </View>
  );
}

function LevelCard({
  level,
  index,
  unlocked,
  stars,
  onPress,
}: {
  level: (typeof LEVELS)[0];
  index: number;
  unlocked: boolean;
  stars: number;
  onPress: () => void;
}) {
  const theme = themes[level.themeId];
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 400,
      delay: index * 100,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePress = () => {
    if (!unlocked) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() => onPress());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <Pressable onPress={handlePress} style={styles.levelCard}>
        <LinearGradient
          colors={[theme.skyTop, theme.skyBottom]}
          style={styles.levelCardGradient}
        >
          <View style={styles.levelCardHeader}>
            <View
              style={[
                styles.levelNumberBadge,
                { backgroundColor: unlocked ? theme.characterColor : "rgba(255,255,255,0.1)" },
              ]}
            >
              <Text style={styles.levelNumberText}>{level.id}</Text>
            </View>
            {!unlocked && (
              <View style={styles.lockBadge}>
                <Ionicons name="lock-closed" size={14} color="rgba(255,255,255,0.7)" />
              </View>
            )}
          </View>

          <View style={styles.levelCardCenter}>
            <View
              style={[
                styles.characterCircle,
                {
                  backgroundColor: theme.characterGlow,
                  borderColor: unlocked ? theme.characterColor : "rgba(255,255,255,0.2)",
                },
              ]}
            >
              <Ionicons
                name={theme.characterIcon as any}
                size={28}
                color={unlocked ? theme.characterColor : "rgba(255,255,255,0.3)"}
              />
            </View>
          </View>

          <View style={styles.levelCardFooter}>
            <Text style={[styles.levelName, { opacity: unlocked ? 1 : 0.4 }]}>
              {level.name}
            </Text>
            <StarRow count={stars} />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { progress, isLevelUnlocked } = useGame();

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslate = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(headerTranslate, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const totalCurrency = progress.currency;

  return (
    <LinearGradient colors={["#020218", "#0D0D35", "#0A0A1A"]} style={styles.container}>
      {/* Stars background decoration */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {[...Array(30)].map((_, i) => (
          <View
            key={i}
            style={[
              styles.star,
              {
                top: `${Math.random() * 60}%`,
                left: `${Math.random() * 100}%`,
                opacity: Math.random() * 0.6 + 0.2,
                width: Math.random() * 2 + 1,
                height: Math.random() * 2 + 1,
              },
            ]}
          />
        ))}
      </View>

      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          {
            paddingTop: topPad + 16,
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslate }],
          },
        ]}
      >
        <View>
          <Text style={styles.gameTitle}>LAUNCH</Text>
          <Text style={styles.gameSubtitle}>& FLY</Text>
        </View>
        <View style={styles.currencyBadge}>
          <Ionicons name="star" size={16} color="#FFD700" />
          <Text style={styles.currencyText}>{totalCurrency}</Text>
        </View>
      </Animated.View>

      {/* Level grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>LEVELS</Text>
        <Text style={styles.sectionSub}>{Object.keys(progress.levelsCompleted).length}/{LEVELS.length} complete</Text>
      </View>

      <View style={[styles.levelGrid, { paddingBottom: botPad + 24 }]}>
        {LEVELS.map((level, index) => (
          <LevelCard
            key={level.id}
            level={level}
            index={index}
            unlocked={isLevelUnlocked(level.id)}
            stars={progress.levelsCompleted[level.id] ?? 0}
            onPress={() => router.push({ pathname: "/game", params: { levelId: String(level.id) } })}
          />
        ))}
      </View>
    </LinearGradient>
  );
}

const CARD_SIZE = (SW - 48) / 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  star: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    borderRadius: 99,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  gameTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    color: "#FFFFFF",
    letterSpacing: 6,
    lineHeight: 38,
  },
  gameSubtitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    color: "#7B61FF",
    letterSpacing: 6,
    lineHeight: 38,
  },
  currencyBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,215,0,0.15)",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.3)",
  },
  currencyText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFD700",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 3,
  },
  sectionSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.35)",
  },
  levelGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 12,
    justifyContent: "center",
  },
  levelCard: {
    width: CARD_SIZE,
    height: CARD_SIZE * 1.3,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  levelCardGradient: {
    flex: 1,
    padding: 10,
    justifyContent: "space-between",
  },
  levelCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  levelNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  levelNumberText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    color: "#0A0A1A",
  },
  lockBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  levelCardCenter: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  characterCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
  },
  levelCardFooter: {
    alignItems: "center",
    gap: 4,
  },
  levelName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: "#FFFFFF",
    textAlign: "center",
  },
  starRow: {
    flexDirection: "row",
    gap: 2,
  },
});
