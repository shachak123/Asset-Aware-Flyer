import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGame } from "@/context/GameContext";
import { INFINITE_LEVEL_CONFIG, INFINITE_LEVEL_ID, LEVELS } from "@/constants/levels";
import { SHOP_ITEMS } from "@/constants/shop";
import { APP_THEME } from "@/themes";

const { width: SW } = Dimensions.get("window");
const CARD_SIZE = (SW - 48) / 3;

// ─── Star row ──────────────────────────────────────────────────────────────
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

// ─── Level card ────────────────────────────────────────────────────────────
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
  const theme = APP_THEME;
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 400,
      delay: index * 60,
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

// ─── Infinite card ─────────────────────────────────────────────────────────
function InfiniteCard({ index }: { index: number }) {
  const theme = APP_THEME;
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 500,
      delay: index * 60,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() =>
      router.push({ pathname: "/game", params: { levelId: String(INFINITE_LEVEL_ID) } })
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  return (
    <Animated.View style={[styles.infiniteWrapper, { opacity, transform: [{ scale }] }]}>
      <Pressable onPress={handlePress} style={styles.infiniteCard}>
        <LinearGradient
          colors={["#0A0530", "#1A0A50", "#0D0235"]}
          style={styles.infiniteGradient}
        >
          <Animated.View
            style={[
              styles.infiniteGlow,
              { borderColor: theme.characterColor, transform: [{ scale: pulse }] },
            ]}
          />
          <View style={styles.infiniteIconRow}>
            <Ionicons name="infinite" size={32} color={theme.characterColor} />
          </View>
          <Text style={styles.infiniteTitle}>{INFINITE_LEVEL_CONFIG.name}</Text>
          <Text style={styles.infiniteSub}>Endless · Random every run</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

// ─── Shop modal ────────────────────────────────────────────────────────────
function ShopModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { progress, purchaseItem, hasItem } = useGame();
  const theme = APP_THEME;
  const slideAnim = useRef(new Animated.Value(400)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 60,
          friction: 10,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 400,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleBuy = (itemId: string, cost: number) => {
    const ok = purchaseItem(itemId, cost);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      {/* Backdrop */}
      <Animated.View style={[styles.modalBackdrop, { opacity: backdropAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[styles.shopSheet, { transform: [{ translateY: slideAnim }] }]}
        pointerEvents="box-none"
      >
        <LinearGradient
          colors={["#0D0D35", "#020218"]}
          style={styles.shopSheetInner}
        >
          {/* Handle */}
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.shopHeader}>
            <View>
              <Text style={styles.shopTitle}>SHOP</Text>
              <Text style={styles.shopSub}>Spend your stars to unlock upgrades</Text>
            </View>
            <Pressable onPress={onClose} style={styles.shopClose}>
              <Ionicons name="close" size={20} color="rgba(255,255,255,0.6)" />
            </Pressable>
          </View>

          {/* Currency */}
          <View style={styles.shopCurrencyRow}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.shopCurrencyText}>{progress.currency} stars available</Text>
          </View>

          {/* Items */}
          {SHOP_ITEMS.map((item) => {
            const owned = hasItem(item.id);
            const canAfford = progress.currency >= item.cost;
            return (
              <View key={item.id} style={styles.shopItem}>
                <LinearGradient
                  colors={owned ? ["#1A2A1A", "#0D1A0D"] : ["#1A1040", "#0D0825"]}
                  style={styles.shopItemGradient}
                >
                  {/* Icon */}
                  <View
                    style={[
                      styles.shopItemIcon,
                      {
                        backgroundColor: owned
                          ? "rgba(80,200,80,0.15)"
                          : `${item.color}22`,
                        borderColor: owned ? "rgba(80,200,80,0.4)" : `${item.color}66`,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.icon as any}
                      size={28}
                      color={owned ? "#50C850" : item.color}
                    />
                  </View>

                  {/* Text */}
                  <View style={styles.shopItemText}>
                    <Text style={styles.shopItemName}>{item.name}</Text>
                    <Text style={styles.shopItemTagline}>{item.tagline}</Text>
                    <Text style={styles.shopItemDesc}>{item.description}</Text>
                  </View>

                  {/* Action */}
                  <View style={styles.shopItemAction}>
                    {owned ? (
                      <View style={styles.ownedBadge}>
                        <Ionicons name="checkmark-circle" size={16} color="#50C850" />
                        <Text style={styles.ownedText}>Owned</Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => handleBuy(item.id, item.cost)}
                        style={[
                          styles.buyButton,
                          !canAfford && styles.buyButtonDisabled,
                        ]}
                      >
                        <Ionicons name="star" size={13} color={canAfford ? "#0A0A1A" : "rgba(255,255,255,0.4)"} />
                        <Text
                          style={[
                            styles.buyButtonText,
                            !canAfford && styles.buyButtonTextDisabled,
                          ]}
                        >
                          {item.cost}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </LinearGradient>
              </View>
            );
          })}

          <Text style={styles.shopFootnote}>
            Stars are earned by collecting coins during flight.
          </Text>
        </LinearGradient>
      </Animated.View>
    </Modal>
  );
}

// ─── Home screen ───────────────────────────────────────────────────────────
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { progress, isLevelUnlocked } = useGame();
  const [shopOpen, setShopOpen] = useState(false);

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

  return (
    <LinearGradient colors={["#020218", "#0D0D35", "#0A0A1A"]} style={styles.container}>
      {/* Stars background decoration */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {[...Array(30)].map((_, i) => (
          <View
            key={i}
            style={[
              styles.bgStar,
              {
                top: `${(i * 37) % 90}%`,
                left: `${(i * 67) % 100}%`,
                opacity: (i % 5) * 0.12 + 0.15,
                width: (i % 3) + 1,
                height: (i % 3) + 1,
              },
            ]}
          />
        ))}
      </View>

      {/* Fixed header */}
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

        <View style={styles.headerRight}>
          {/* Shop button */}
          <Pressable
            onPress={() => {
              setShopOpen(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.shopButton}
          >
            <Ionicons name="bag" size={18} color="rgba(255,255,255,0.75)" />
          </Pressable>

          {/* Currency badge */}
          <View style={styles.currencyBadge}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.currencyText}>{progress.currency}</Text>
          </View>
        </View>
      </Animated.View>

      {/* Scrollable content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: botPad + 32 }}
      >
        {/* Section header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LEVELS</Text>
          <Text style={styles.sectionSub}>
            {Object.keys(progress.levelsCompleted).length}/{LEVELS.length} complete
          </Text>
        </View>

        {/* Level grid */}
        <View style={styles.levelGrid}>
          {LEVELS.map((level, index) => (
            <LevelCard
              key={level.id}
              level={level}
              index={index}
              unlocked={isLevelUnlocked(level.id)}
              stars={progress.levelsCompleted[level.id] ?? 0}
              onPress={() =>
                router.push({ pathname: "/game", params: { levelId: String(level.id) } })
              }
            />
          ))}
        </View>

        {/* Infinite Void section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ENDLESS</Text>
          <Text style={styles.sectionSub}>Always available</Text>
        </View>

        <InfiniteCard index={LEVELS.length + 1} />
      </ScrollView>

      {/* Shop modal */}
      <ShopModal visible={shopOpen} onClose={() => setShopOpen(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgStar: {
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
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  shopButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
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
    marginTop: 8,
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
    marginBottom: 12,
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
  infiniteWrapper: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  infiniteCard: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(123,97,255,0.3)",
  },
  infiniteGradient: {
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 8,
  },
  infiniteGlow: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    opacity: 0.3,
  },
  infiniteIconRow: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(123,97,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  infiniteTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  infiniteSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "rgba(255,255,255,0.45)",
    letterSpacing: 0.5,
  },
  // ─── Shop modal styles ───────────────────────────────────────────────────
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  shopSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  shopSheetInner: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    paddingTop: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 24,
  },
  shopHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  shopTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: "#FFFFFF",
    letterSpacing: 4,
  },
  shopSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "rgba(255,255,255,0.4)",
    marginTop: 4,
  },
  shopClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  shopCurrencyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,215,0,0.08)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.2)",
    marginBottom: 20,
  },
  shopCurrencyText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#FFD700",
  },
  shopItem: {
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  shopItemGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  shopItemIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    flexShrink: 0,
  },
  shopItemText: {
    flex: 1,
    gap: 3,
  },
  shopItemName: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  shopItemTagline: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: "rgba(255,255,255,0.55)",
  },
  shopItemDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "rgba(255,255,255,0.35)",
    lineHeight: 16,
    marginTop: 2,
  },
  shopItemAction: {
    alignItems: "center",
    flexShrink: 0,
  },
  buyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFD700",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  buyButtonDisabled: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  buyButtonText: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    color: "#0A0A1A",
  },
  buyButtonTextDisabled: {
    color: "rgba(255,255,255,0.35)",
  },
  ownedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(80,200,80,0.12)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "rgba(80,200,80,0.3)",
  },
  ownedText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#50C850",
  },
  shopFootnote: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "rgba(255,255,255,0.25)",
    textAlign: "center",
    marginTop: 8,
  },
});
