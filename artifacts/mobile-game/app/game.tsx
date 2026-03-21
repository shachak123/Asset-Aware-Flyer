import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useGame } from "@/context/GameContext";
import {
  BOOSTER_SIZE,
  CHAR_SIZE,
  COIN_SIZE,
  GROUND_OFFSET,
  GROUND_Y,
  INFINITE_LEVEL_CONFIG,
  INFINITE_LEVEL_ID,
  LAUNCH_PAD_X,
  LEVELS,
  LevelConfig,
  LevelObject,
  WORLD_WIDTH,
  generateInfiniteObjects,
} from "@/constants/levels";
import { APP_THEME } from "@/themes";

const { width: SW, height: SH } = Dimensions.get("window");

type GamePhase = "intro" | "aiming" | "flying" | "landed";

interface CharState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
}

interface GameState {
  phase: GamePhase;
  char: CharState;
  objects: LevelObject[];
  cameraX: number;
  power: number;
  powerDir: number;
  score: number;
  coinsCollected: number;
  distancePx: number;
}

const POWER_SPEED = 0.6;
const BOOSTER_IMPULSE = 380;
const TRAIL_LENGTH = 12;

function buildInitialState(level: LevelConfig): GameState {
  const rawObjects = level.infinite ? generateInfiniteObjects() : level.objects;
  return {
    phase: "intro",
    char: {
      x: LAUNCH_PAD_X,
      y: GROUND_Y - CHAR_SIZE,
      vx: 0,
      vy: 0,
      angle: 0,
    },
    objects: rawObjects.map((o) => ({ ...o, collected: false })),
    cameraX: 0,
    power: 0,
    powerDir: 1,
    score: 0,
    coinsCollected: 0,
    distancePx: 0,
  };
}

function getStars(level: LevelConfig, score: number): number {
  if (score >= level.starThresholds[2]) return 3;
  if (score >= level.starThresholds[1]) return 2;
  if (score >= level.starThresholds[0]) return 1;
  return 0;
}

function rectOverlap(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export default function GameScreen() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const { addCurrency, completeLevel, hasItem } = useGame();
  const insets = useSafeAreaInsets();

  const parsedId = parseInt(levelId ?? "1");
  const level: LevelConfig =
    parsedId === INFINITE_LEVEL_ID
      ? INFINITE_LEVEL_CONFIG
      : LEVELS[parsedId - 1] ?? LEVELS[0];
  const theme = APP_THEME;

  const gameRef = useRef<GameState>(buildInitialState(level));
  const [frame, setFrame] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("intro");
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const trailRef = useRef<{ x: number; y: number }[]>([]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const groundY = SH - GROUND_OFFSET - botPad;

  // Intro animation
  const introScale = useRef(new Animated.Value(0.6)).current;
  const introOpacity = useRef(new Animated.Value(0)).current;
  const promptOpacity = useRef(new Animated.Value(0)).current;
  const promptAnim = useRef<Animated.CompositeAnimation | null>(null);
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const zoomRef = useRef(1.0);

  // Afterburner
  const [afterburnerReady, setAfterburnerReady] = useState(false);
  const afterburnerBtnAnim = useRef(new Animated.Value(1)).current;
  const afterburnerBtnLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  // Character dynamics
  const thrustAnim = useRef(new Animated.Value(0)).current;
  const thrustLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const boostFlash = useRef(new Animated.Value(1)).current;
  const displayAngleRef = useRef(0); // smoothed flight angle for rendering

  useEffect(() => {
    zoomAnim.setValue(1);
    zoomRef.current = 1.0;
    gameRef.current = buildInitialState(level);
    gameRef.current.char.y = groundY - CHAR_SIZE;
    setFrame(0);
    setPhase("intro");

    Animated.parallel([
      Animated.spring(introScale, { toValue: 1, useNativeDriver: true, tension: 40, friction: 7 }),
      Animated.timing(introOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start(() => {
      setTimeout(() => {
        promptAnim.current = Animated.loop(
          Animated.sequence([
            Animated.timing(promptOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.timing(promptOpacity, { toValue: 0.3, duration: 500, useNativeDriver: true }),
          ])
        );
        promptAnim.current.start();
        setPhase("aiming");
        gameRef.current.phase = "aiming";
        startAimingLoop();
      }, 600);
    });

    return () => {
      cancelAnimationFrame(rafRef.current);
      promptAnim.current?.stop();
    };
  }, [level.id]);

  const startAimingLoop = useCallback(() => {
    lastTimeRef.current = 0;
    const loop = (ts: number) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = ts;
      const dt = Math.min((ts - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = ts;

      const g = gameRef.current;
      if (g.phase !== "aiming") return;

      g.power += POWER_SPEED * g.powerDir * dt;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }

      setFrame((f) => f + 1);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const startFlyingLoop = useCallback(() => {
    lastTimeRef.current = 0;
    const loop = (ts: number) => {
      if (lastTimeRef.current === 0) lastTimeRef.current = ts;
      const dt = Math.min((ts - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = ts;

      const g = gameRef.current;
      if (g.phase !== "flying") return;

      // Physics
      g.char.vy += level.gravity * dt;
      g.char.x += g.char.vx * dt;
      g.char.y += g.char.vy * dt;
      // Rocket icon points UP by default → add 90° so it faces the velocity vector
      const rawAngle = Math.atan2(g.char.vy, g.char.vx) * (180 / Math.PI) + 90;
      g.char.angle = rawAngle;
      // Lerp displayAngle with wrap-around so it never swings the long way round
      let angleDelta = rawAngle - displayAngleRef.current;
      if (angleDelta > 180) angleDelta -= 360;
      if (angleDelta < -180) angleDelta += 360;
      displayAngleRef.current += angleDelta * Math.min(1, 14 * dt);

      // Trail
      trailRef.current.unshift({ x: g.char.x, y: g.char.y });
      if (trailRef.current.length > TRAIL_LENGTH) trailRef.current.pop();

      // Ground collision (use > not >= to avoid false trigger on first frame when dt=0)
      if (g.char.y > groundY - CHAR_SIZE) {
        g.char.y = groundY - CHAR_SIZE;
        g.char.vx = 0;
        g.char.vy = 0;
        g.distancePx = g.char.x - LAUNCH_PAD_X;
        const stars = getStars(level, g.score);
        g.phase = "landed";
        setPhase("landed");
        // Stop thrust throb and fade out engine flame
        thrustLoopRef.current?.stop();
        Animated.timing(thrustAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
        Animated.spring(zoomAnim, {
          toValue: 1,
          tension: 28,
          friction: 7,
          useNativeDriver: false,
        }).start();
        completeLevel(level.id, g.score, stars);
        addCurrency(g.score);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setFrame((f) => f + 1);
        return;
      }

      // World bounds
      if (g.char.x > WORLD_WIDTH - CHAR_SIZE) {
        g.char.x = WORLD_WIDTH - CHAR_SIZE;
        g.char.vx = 0;
      }

      // Camera
      g.cameraX = Math.max(0, Math.min(g.char.x - SW * 0.3, WORLD_WIDTH - SW));

      // Zoom — scale out as character gains height, scale in as it descends
      const heightAboveGround = Math.max(0, groundY - CHAR_SIZE - g.char.y);
      const targetZoom = 1.0 - Math.min(1, heightAboveGround / 440) * 0.40;
      const zoomLerp = targetZoom < zoomRef.current
        ? Math.min(1, 9 * dt)   // fast zoom-out while ascending
        : Math.min(1, 4 * dt);  // gentler zoom-in while descending
      zoomRef.current += (targetZoom - zoomRef.current) * zoomLerp;
      zoomAnim.setValue(zoomRef.current);

      // Object collisions
      g.objects = g.objects.map((obj) => {
        if (obj.collected) return obj;
        const objSize = obj.type === "coin" ? COIN_SIZE : BOOSTER_SIZE;
        const hit = rectOverlap(
          g.char.x, g.char.y, CHAR_SIZE, CHAR_SIZE,
          obj.x, obj.y, objSize, objSize
        );
        if (hit) {
          if (obj.type === "coin") {
            g.score += obj.value;
            g.coinsCollected += 1;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          } else {
            g.char.vy = Math.min(g.char.vy, -BOOSTER_IMPULSE);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            // Pop the character on booster hit
            boostFlash.setValue(1.45);
            Animated.spring(boostFlash, {
              toValue: 1,
              tension: 220,
              friction: 6,
              useNativeDriver: true,
            }).start();
          }
          return { ...obj, collected: true };
        }
        return obj;
      });

      setFrame((f) => f + 1);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [level, groundY]);

  const handleTap = useCallback(() => {
    const g = gameRef.current;
    if (g.phase === "aiming") {
      cancelAnimationFrame(rafRef.current);
      promptAnim.current?.stop();

      const angle = Math.PI / 4 + (1 - g.power) * (Math.PI / 8);
      const speed = g.power * 0.6 + 0.4;
      g.char.vx = level.maxVX * speed * Math.cos(angle) * 0.9;
      g.char.vy = -(level.maxVY * speed * Math.sin(angle));
      g.phase = "flying";
      setPhase("flying");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      // Initialise display angle to launch direction so it doesn't sweep from 0°
      displayAngleRef.current = Math.atan2(g.char.vy, g.char.vx) * (180 / Math.PI) + 90;
      // Arm afterburner if the player owns it
      const hasAfterburner = hasItem("afterburner");
      setAfterburnerReady(hasAfterburner);
      if (hasAfterburner) {
        afterburnerBtnLoopRef.current?.stop();
        afterburnerBtnLoopRef.current = Animated.loop(
          Animated.sequence([
            Animated.timing(afterburnerBtnAnim, { toValue: 1.12, duration: 600, useNativeDriver: true }),
            Animated.timing(afterburnerBtnAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
          ])
        );
        afterburnerBtnLoopRef.current.start();
      }
      // Start looping engine throb
      thrustLoopRef.current?.stop();
      thrustAnim.setValue(0.6);
      thrustLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(thrustAnim, { toValue: 1, duration: 130, useNativeDriver: true }),
          Animated.timing(thrustAnim, { toValue: 0.55, duration: 210, useNativeDriver: true }),
        ])
      );
      thrustLoopRef.current.start();
      startFlyingLoop();
    }
  }, [level, startFlyingLoop]);

  const handleRestart = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    trailRef.current = [];
    introScale.setValue(0.6);
    introOpacity.setValue(0);
    promptOpacity.setValue(0);
    zoomAnim.setValue(1);
    zoomRef.current = 1.0;
    thrustLoopRef.current?.stop();
    thrustAnim.setValue(0);
    boostFlash.setValue(1);
    displayAngleRef.current = 0;
    afterburnerBtnLoopRef.current?.stop();
    afterburnerBtnAnim.setValue(1);
    setAfterburnerReady(false);

    gameRef.current = buildInitialState(level);
    gameRef.current.char.y = groundY - CHAR_SIZE;
    setFrame(0);
    setPhase("intro");

    Animated.parallel([
      Animated.spring(introScale, { toValue: 1, useNativeDriver: true, tension: 40, friction: 7 }),
      Animated.timing(introOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start(() => {
      setTimeout(() => {
        promptAnim.current = Animated.loop(
          Animated.sequence([
            Animated.timing(promptOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.timing(promptOpacity, { toValue: 0.3, duration: 500, useNativeDriver: true }),
          ])
        );
        promptAnim.current.start();
        setPhase("aiming");
        gameRef.current.phase = "aiming";
        startAimingLoop();
      }, 600);
    });
  }, [level, groundY, startAimingLoop]);

  const handleAfterburner = useCallback(() => {
    const g = gameRef.current;
    if (g.phase !== "flying") return;
    // Apply maximum-eject upward velocity
    g.char.vy = -level.maxVY;
    // Stop the pulsing button loop and hide button
    afterburnerBtnLoopRef.current?.stop();
    setAfterburnerReady(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    // Visual flash on the character
    boostFlash.setValue(1.6);
    Animated.spring(boostFlash, {
      toValue: 1,
      tension: 200,
      friction: 5,
      useNativeDriver: true,
    }).start();
  }, [level.maxVY]);

  const g = gameRef.current;
  const camX = g.cameraX;

  // Objects in view
  const visibleObjects = g.objects.filter((o) => {
    const size = o.type === "coin" ? COIN_SIZE : BOOSTER_SIZE;
    const screenX = o.x - camX;
    return screenX > -size && screenX < SW + size && !o.collected;
  });

  // Stars
  const stars = phase === "landed" ? getStars(level, g.score) : 0;
  const distanceM = Math.round(g.distancePx / 10);

  return (
    <TouchableWithoutFeedback onPress={phase === "aiming" ? handleTap : undefined}>
      <View style={styles.container}>
        {/* Sky background */}
        <LinearGradient
          colors={[theme.skyTop, theme.skyBottom]}
          style={StyleSheet.absoluteFill}
        />

        {/* Decorative stars */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {[...Array(20)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.bgStar,
                {
                  top: `${(i * 17) % 70}%`,
                  left: `${(i * 31) % 100}%`,
                  opacity: theme.id === "space" ? 0.6 : 0.3,
                  width: i % 3 === 0 ? 2 : 1,
                  height: i % 3 === 0 ? 2 : 1,
                  backgroundColor: theme.starColor,
                },
              ]}
            />
          ))}
        </View>

        {/* HUD - Top */}
        <View style={[styles.hud, { paddingTop: topPad + 12 }]}>
          <Pressable onPress={() => { cancelAnimationFrame(rafRef.current); router.back(); }} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color="rgba(255,255,255,0.9)" />
          </Pressable>
          <View style={styles.hudCenter}>
            <Text style={styles.levelLabel}>{level.name}</Text>
          </View>
          <View style={styles.scoreBadge}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.scoreText}>{g.score}</Text>
          </View>
        </View>

        {/* Game world — scales around screen centre as character gains height */}
        <Animated.View style={[styles.worldContainer, { transform: [{ scale: zoomAnim }] }]}>
          {/* Trail */}
          {trailRef.current.map((pt, i) => {
            const screenX = pt.x - camX + CHAR_SIZE / 2;
            const sz = Math.max(2, (CHAR_SIZE / 3) * (1 - i / TRAIL_LENGTH));
            const op = 1 - i / TRAIL_LENGTH;
            return (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: screenX - sz / 2,
                  top: pt.y + CHAR_SIZE / 2 - sz / 2,
                  width: sz,
                  height: sz,
                  borderRadius: sz / 2,
                  backgroundColor: theme.trailColor,
                  opacity: op * 0.7,
                }}
              />
            );
          })}

          {/* Game objects */}
          {visibleObjects.map((obj) => {
            const screenX = obj.x - camX;
            const isCoin = obj.type === "coin";
            const size = isCoin ? COIN_SIZE : BOOSTER_SIZE;
            return (
              <View
                key={obj.id}
                style={[
                  styles.gameObject,
                  {
                    left: screenX,
                    top: obj.y,
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: isCoin
                      ? "rgba(255,215,0,0.15)"
                      : `${theme.boosterColor}22`,
                    borderColor: isCoin ? theme.coinColor : theme.boosterColor,
                  },
                ]}
              >
                <Ionicons
                  name={(isCoin ? theme.coinIcon : theme.boosterIcon) as any}
                  size={isCoin ? 14 : 18}
                  color={isCoin ? theme.coinColor : theme.boosterColor}
                />
              </View>
            );
          })}

          {/* Character */}
          <Animated.View
            style={[
              styles.character,
              {
                left: g.char.x - camX,
                top: g.char.y,
                width: CHAR_SIZE,
                height: CHAR_SIZE,
                backgroundColor: `${theme.characterColor}22`,
                borderColor: theme.characterColor,
                opacity: introOpacity,
                transform: [
                  { scale: introScale },
                  { rotate: phase === "flying" || phase === "landed"
                      ? `${displayAngleRef.current}deg`
                      : "0deg" },
                ],
              },
            ]}
          >
            {/* Engine flame — positioned at tail (bottom of container = rocket exhaust) */}
            <Animated.View
              style={[
                styles.engineFlame,
                {
                  opacity: thrustAnim,
                  transform: [{ scaleY: thrustAnim }],
                },
              ]}
            >
              <Ionicons
                name={theme.boosterIcon as any}
                size={13}
                color={theme.boosterColor}
              />
            </Animated.View>

            {/* Icon with boost-hit pop scale */}
            <Animated.View style={{ transform: [{ scale: boostFlash }] }}>
              <Ionicons
                name={theme.characterIcon as any}
                size={22}
                color={theme.characterColor}
              />
            </Animated.View>

            {/* Pulsing glow — opacity rides the thrust throb */}
            <Animated.View
              style={[
                styles.characterGlow,
                {
                  backgroundColor: theme.characterGlow,
                  opacity: thrustAnim,
                },
              ]}
            />
          </Animated.View>

          {/* Ground */}
          <View
            style={[
              styles.ground,
              {
                top: groundY,
                backgroundColor: theme.groundColor,
                borderTopColor: theme.groundLineColor,
              },
            ]}
          />

          {/* Launch pad */}
          <View
            style={[
              styles.launchPad,
              {
                left: LAUNCH_PAD_X - camX - 20,
                top: groundY - 8,
                backgroundColor: theme.launchPadColor,
                borderColor: theme.characterColor,
              },
            ]}
          />
        </Animated.View>

        {/* Power meter (aiming phase) */}
        {(phase === "aiming" || phase === "intro") && (
          <View style={[styles.powerMeterContainer, { bottom: botPad + GROUND_OFFSET + 20 }]}>
            <View style={styles.powerMeterTrack}>
              <View
                style={[
                  styles.powerMeterFill,
                  {
                    width: `${g.power * 100}%`,
                    backgroundColor: theme.characterColor,
                    shadowColor: theme.characterColor,
                  },
                ]}
              />
            </View>
            <Animated.Text style={[styles.tapPrompt, { opacity: promptOpacity }]}>
              TAP TO LAUNCH
            </Animated.Text>
          </View>
        )}

        {/* Distance indicator (flying) */}
        {phase === "flying" && (
          <View style={[styles.distanceIndicator, { bottom: botPad + GROUND_OFFSET + 12 }]}>
            <Text style={styles.distanceText}>{Math.round((g.char.x - LAUNCH_PAD_X) / 10)}m</Text>
          </View>
        )}

        {/* Results overlay (landed) */}
        {phase === "landed" && (
          <View style={StyleSheet.absoluteFill}>
            <LinearGradient
              colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.85)"]}
              style={styles.resultsOverlay}
            >
              <View style={[styles.resultsCard, { paddingBottom: botPad + 20 }]}>
                {/* Stars */}
                <View style={styles.starsRow}>
                  {[1, 2, 3].map((i) => (
                    <Ionicons
                      key={i}
                      name={i <= stars ? "star" : "star-outline"}
                      size={36}
                      color={i <= stars ? "#FFD700" : "rgba(255,255,255,0.2)"}
                      style={{ marginHorizontal: 4 }}
                    />
                  ))}
                </View>

                <Text style={styles.resultsTitle}>
                  {stars === 3 ? "PERFECT!" : stars >= 1 ? "NICE FLIGHT!" : "KEEP GOING!"}
                </Text>

                {/* Stats */}
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{distanceM}m</Text>
                    <Text style={styles.statLabel}>DISTANCE</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: "#FFD700" }]}>{g.score}</Text>
                    <Text style={styles.statLabel}>POINTS</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{g.coinsCollected}</Text>
                    <Text style={styles.statLabel}>COINS</Text>
                  </View>
                </View>

                {/* Buttons */}
                <View style={styles.resultsBtns}>
                  <Pressable onPress={handleRestart} style={styles.resultsBtn}>
                    <Ionicons name="refresh" size={20} color="rgba(255,255,255,0.8)" />
                  </Pressable>
                  <Pressable
                    onPress={() => { cancelAnimationFrame(rafRef.current); router.back(); }}
                    style={[styles.resultsBtn, styles.resultsBtnPrimary, { backgroundColor: theme.characterColor }]}
                  >
                    <Ionicons name="home" size={20} color="#FFF" />
                  </Pressable>
                  {level.infinite ? (
                    <Pressable
                      onPress={() => {
                        cancelAnimationFrame(rafRef.current);
                        router.replace({ pathname: "/game", params: { levelId: String(INFINITE_LEVEL_ID) } });
                      }}
                      style={styles.resultsBtn}
                    >
                      <Ionicons name="infinite" size={20} color="rgba(255,255,255,0.8)" />
                    </Pressable>
                  ) : parsedId < LEVELS.length && (
                    <Pressable
                      onPress={() => {
                        cancelAnimationFrame(rafRef.current);
                        router.replace({ pathname: "/game", params: { levelId: String(level.id + 1) } });
                      }}
                      style={styles.resultsBtn}
                    >
                      <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.8)" />
                    </Pressable>
                  )}
                </View>
              </View>
            </LinearGradient>
          </View>
        )}

        {/* Afterburner button — shown during flight when player owns the upgrade */}
        {afterburnerReady && phase === "flying" && (
          <Animated.View
            style={[
              styles.afterburnerBtn,
              {
                bottom: botPad + 32,
                transform: [{ scale: afterburnerBtnAnim }],
                pointerEvents: "box-none",
              },
            ]}
          >
            <Pressable
              onPress={handleAfterburner}
              style={[
                styles.afterburnerPressable,
                { borderColor: theme.boosterColor, shadowColor: theme.boosterColor },
              ]}
            >
              <Ionicons name="flame" size={28} color={theme.boosterColor} />
              <Text style={[styles.afterburnerLabel, { color: theme.boosterColor }]}>
                BOOST
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  bgStar: {
    position: "absolute",
    borderRadius: 99,
  },
  hud: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  hudCenter: {
    flex: 1,
    alignItems: "center",
  },
  levelLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    letterSpacing: 2,
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,215,0,0.15)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.25)",
  },
  scoreText: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    color: "#FFD700",
  },
  worldContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  bgStar2: {
    position: "absolute",
    borderRadius: 99,
  },
  gameObject: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
  },
  character: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: CHAR_SIZE / 2,
    borderWidth: 2,
    overflow: "visible",
  },
  characterGlow: {
    position: "absolute",
    width: CHAR_SIZE * 1.8,
    height: CHAR_SIZE * 1.8,
    borderRadius: CHAR_SIZE,
    opacity: 0.15,
  },
  engineFlame: {
    position: "absolute",
    bottom: -2,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  afterburnerBtn: {
    position: "absolute",
    alignSelf: "center",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 20,
  },
  afterburnerPressable: {
    alignItems: "center",
    justifyContent: "center",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: 2,
    gap: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 8,
  },
  afterburnerLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 1,
  },
  ground: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 200,
    borderTopWidth: 2,
  },
  launchPad: {
    position: "absolute",
    width: 60,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
  powerMeterContainer: {
    position: "absolute",
    left: 24,
    right: 24,
    alignItems: "center",
    gap: 10,
  },
  powerMeterTrack: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 3,
    overflow: "hidden",
  },
  powerMeterFill: {
    height: "100%",
    borderRadius: 3,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 3,
  },
  tapPrompt: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    color: "rgba(255,255,255,0.6)",
    letterSpacing: 3,
  },
  distanceIndicator: {
    position: "absolute",
    alignSelf: "center",
  },
  distanceText: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 2,
  },
  resultsOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  resultsCard: {
    paddingHorizontal: 24,
    paddingTop: 32,
    alignItems: "center",
    gap: 20,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resultsTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: "#FFFFFF",
    letterSpacing: 3,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    width: "100%",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: "#FFFFFF",
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 9,
    color: "rgba(255,255,255,0.4)",
    letterSpacing: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  resultsBtns: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
  },
  resultsBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  resultsBtnPrimary: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 0,
  },
});
