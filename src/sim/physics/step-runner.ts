import { floorContact, floorSurface } from '../ground';
import { FORK_FRACTION, treadPoint } from '../tread';
import { BONK_TICKS, SLINGSHOT_TICKS, ZONE_TICKS, ZONE_PUSH_TICK } from '@shared/index';
import type { PassingLine } from './passing-line';
import { footPath } from './passing-path';
import { metreStrike, placement, planTread } from './foot-placement';
import { strideLoad } from './stride-load';
import { metreAdvance } from './metre-lane';
import { fieldStride, footprint, isolStride, push, stepHeading, treadForward } from '../isol-stride';
import { stepDraft } from './drafting';
import { zoneStatus } from './zone';
import {
  asBranchId,
  asMeters,
  asMps,
  asRadians,
  asStamina,
  asTick,
  clampRatio01,
  MAIN_BRANCH_ID,
} from '@shared/branded';
import type {
  DomainEvent,
  InputFrame,
  LocomotionMode,
  SkillSpec,
  Tick,
} from '@shared/index';
import {
  SIM_DT,
  SURFACE_BASE_DRAG,
  SURFACE_STAMINA_MULT,
} from '../constants';
import type { RunnerState } from '../state';
import {
  effectiveMainS,
  interpolateSampleAtS,
  evalBlendedSurfaceFactor,
  headingYawFromForward,
  sampleTrackAt,
  trackToWorldPos,
  type CompiledTrack,
  type SplineSample,
} from '../track-math';

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const lerpAngle = (a: number, b: number, t: number): number => {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
};

const checkSkillTrigger = (
  skill: SkillSpec,
  sample: SplineSample,
  progress01: number,
  justExitedCornerLean: boolean,
  justTriggeredSlingshot: boolean,
): boolean => {
  switch (skill.trigger.tag) {
    case 'uphill':
      return sample.slope > 0.035;
    case 'downhill':
      return sample.slope < -0.035;
    case 'surface':
      return sample.surface === skill.trigger.surface;
    case 'final_stretch':
      return progress01 >= (skill.trigger.progressMin as number);
    case 'corner_exit':
      return justExitedCornerLean;
    case 'drafting_burst':
      return justTriggeredSlingshot;
  }
};

export interface StepRunnerContext {
  readonly tick: Tick;
  readonly track: CompiledTrack;
  readonly allRunners: readonly RunnerState[];
  readonly lane?: PassingLine;
  readonly groundHeightOverride?: number;
}

export interface StepRunnerOutcome {
  readonly runner: RunnerState;
  readonly events: DomainEvent[];
}

export const stepRunner = (
  runner: RunnerState,
  rawInput: InputFrame,
  ctx: StepRunnerContext,
): StepRunnerOutcome => {
  const events: DomainEvent[] = [];
  const { track, tick } = ctx;
  const { metric } = track;
  const measured = metric.kind === 'metre';
  const totalCourseLen = (track.totalLength as number) * track.laps;

  if (runner.finishTick !== null) {
    // Cooldown into an easy victory jog (never freezes upright on the finish line)
    const nextSpeed = Math.max(3.2, (runner.speed as number) - metric.deceleration * SIM_DT);
    const sample = sampleTrackAt(track, runner.branchId, runner.s);
    const strideMeta = runner.isPlayer
      ? isolStride(nextSpeed, runner.stats.style.tag, runner.strideLoad, metric)
      : fieldStride(nextSpeed, runner.stats.style.tag, metric);
    return {
      runner: {
        ...runner,
        speed: asMps(nextSpeed),
        locomotion: { tag: 'cruising' },
        aero: { tag: 'clean_air' },
        stridePhase: asRadians(
          (runner.stridePhase as number) + strideMeta.cyclesPerSec * Math.PI * 2 * SIM_DT,
        ),
        worldPos: trackToWorldPos(sample, runner.avoidance?.d ?? runner.d),
        groundHeight: asMeters(sample.position.y),
      },
      events,
    };
  }

  const steerTarget = clamp(rawInput.steer, -1, 1);
  const throttle = clamp(rawInput.throttle, 0, 1);
  const brake = clamp(rawInput.brake, 0, 1);

  const sample = sampleTrackAt(track, runner.branchId, runner.s);
  // Smooth physical surface transitions over pre-baked ±10m blend weights (O(1) hot path!)
  const surfaceDrag = evalBlendedSurfaceFactor(sample, SURFACE_BASE_DRAG);
  const shoeGrip = evalBlendedSurfaceFactor(sample, runner.stats.surfaceGrip);
  const surfaceStaminaMult = evalBlendedSurfaceFactor(sample, SURFACE_STAMINA_MULT);
  const combinedGrip = surfaceDrag * shoeGrip;

  // Inertial racing-style steering (prevents foot sliding / instant snapping)
  const steerResponse = 5.2 * (0.8 + 0.25 * runner.stats.cornerGrip);
  const steerSmoothed = lerp(
    runner.steerSmoothed,
    steerTarget,
    clamp(steerResponse * SIM_DT, 0, 1),
  );

  // Track-relative progress (0..1 across all laps)
  const currMainS =
    (runner.lap - 1) * (track.totalLength as number) +
    effectiveMainS(track, runner.branchId, runner.s);
  const progress01 = clamp(currMainS / Math.max(1, totalCourseLen), 0, 1);

  const draft = stepDraft(runner, ctx.allRunners, rawInput, steerSmoothed, sample.width, tick, metric);
  const { aero, cooldown: draftCooldownTicks } = draft;
  if (draft.event) events.push(draft.event);
  const justTriggeredSlingshot = draft.event?.tag === 'slingshot_triggered';

  // Orthogonal LocomotionMode transition
  let locomotion: LocomotionMode = runner.locomotion;
  let stamina = runner.stamina as number;
  const staminaMax = runner.stats.staminaMax as number;
  let zoneCharge = runner.zoneCharge as number;
  let cornerLeanHeldTicks = runner.cornerLeanHeldTicks;
  let cornerExitBoostTicks = Math.max(0, runner.cornerExitBoostTicks - 1);
  let justExitedCornerLean = false;

  const isInCorner = Math.abs(sample.curvature) > (measured ? 0.009 : 0.004) || Math.abs(steerSmoothed) > 0.25;
  const wantsLean = rawInput.leanOrDraft && isInCorner && aero.tag === 'clean_air' && draft.event?.tag !== 'draft_lost';

  if (locomotion.tag === 'bonk') {
    const rem = (locomotion.recoveryTicks as number) - 1;
    stamina = Math.min(staminaMax, stamina + 14.0 * SIM_DT);
    if (rem <= 0 && stamina >= staminaMax * 0.24) {
      locomotion = { tag: 'cruising' };
    } else {
      locomotion = { tag: 'bonk', recoveryTicks: asTick(Math.max(1, rem)) };
    }
    cornerLeanHeldTicks = 0;
  } else if (locomotion.tag === 'zone') {
    const rem = (locomotion.remainingTicks as number) - 1;
    zoneCharge = Math.max(0, zoneCharge - 0.34 * SIM_DT);
    if (rem <= 0) {
      locomotion = { tag: 'cruising' };
    } else {
      locomotion = { tag: 'zone', remainingTicks: asTick(rem) };
    }
    cornerLeanHeldTicks = 0;
  } else {
    if (rawInput.spurt && zoneStatus(runner) === 'ready') {
      locomotion = { tag: 'zone', remainingTicks: asTick(ZONE_TICKS) };
      zoneCharge = 0.2;
      events.push({ tag: 'zone_activated', runnerId: runner.id, tick });
      cornerLeanHeldTicks = 0;
    } else if (rawInput.spurt && stamina > 4) {
      const intensity = clampRatio01(0.5 + 0.5 * (stamina / staminaMax));
      locomotion = { tag: 'last_spurt', intensity };
      cornerLeanHeldTicks = 0;
    } else if (wantsLean) {
      const side: -1 | 1 =
        Math.abs(steerSmoothed) > 0.12
          ? steerSmoothed > 0
            ? 1
            : -1
          : sample.curvature >= 0
            ? 1
            : -1;
      const bankAssist = clampRatio01(Math.abs(sample.bank as number) / 0.28);
      locomotion = { tag: 'corner_lean', side, bankAssist };
      cornerLeanHeldTicks += 1;
    } else {
      if (locomotion.tag === 'corner_lean' && cornerLeanHeldTicks >= 18) {
        cornerExitBoostTicks = Math.max(cornerExitBoostTicks, 55);
        justExitedCornerLean = true;
        events.push({
          tag: 'corner_exit_boost',
          runnerId: runner.id,
          intensity: clampRatio01(cornerLeanHeldTicks / 90),
          tick,
        });
      }
      cornerLeanHeldTicks = 0;
      locomotion = { tag: 'cruising' };
    }
  }

  // Conditional Skill Activation
  let activeSkillTicks = Math.max(0, (runner.activeSkillTicks as number) - 1);
  let activeSkillSpeedBonus = activeSkillTicks > 0 ? runner.activeSkillSpeedBonus : 0;
  let activeSkillStaminaSave = activeSkillTicks > 0 ? runner.activeSkillStaminaSave : 0;
  let activeSkillLabel = activeSkillTicks > 0 ? runner.activeSkillLabel : null;
  let usedSkillIds = runner.usedSkillIds;

  if (activeSkillTicks === 0) {
    for (const skill of runner.stats.skills) {
      if (usedSkillIds.includes(skill.id)) continue;
      if (
        checkSkillTrigger(
          skill,
          sample,
          progress01,
          justExitedCornerLean,
          justTriggeredSlingshot,
        )
      ) {
        activeSkillTicks = skill.durationTicks;
        activeSkillSpeedBonus = skill.speedBonus;
        activeSkillStaminaSave = skill.staminaSave;
        activeSkillLabel = skill.nameKo;
        usedSkillIds = [...usedSkillIds, skill.id];
        events.push({
          tag: 'skill_activated',
          runnerId: runner.id,
          skillId: skill.id,
          tick,
        });
        break;
      }
    }
  }

  // Speed & Target Velocity
  // The original equipment table is a relative tuning index here. The
  // balanced kit cruises near 9.1 m/s, leaving room for a finishing kick.
  const baseTop = runner.stats.baseTopSpeed * runner.raceTimeBias * metric.equipmentSpeed;
  let targetSpeed = baseTop * (0.28 + 0.72 * throttle) * combinedGrip;
  targetSpeed -= brake * (measured ? 4.2 : 9.5);

  // Slope physics: uphill drains speed, downhill builds momentum & recovers stamina
  if (sample.slope > 0.01) {
    targetSpeed -= sample.slope * (measured ? 10.4 : 26.0) * (runner.stats.style.tag === 'pitch' ? 0.8 : 1.0);
  } else if (sample.slope < -0.01) {
    targetSpeed += Math.abs(sample.slope) * (measured ? 8.5 : 24.0) * runner.stats.downhillBonus;
  }

  // Cornering drag reduced significantly when leaning into the corner
  const cornerLoad = Math.abs(sample.curvature) * Math.max(0, (runner.speed as number) - 8);
  const effectiveGrip =
    runner.stats.cornerGrip * (locomotion.tag === 'corner_lean' ? 1.48 : 1.0);
  const cornerPenalty = measured
    ? 0.34 * Math.max(0, Math.abs(sample.curvature) * runner.speed ** 2 - 1.45 * effectiveGrip)
    : Math.max(0, cornerLoad * 2.15 - effectiveGrip * 0.55);
  targetSpeed -= Math.min(6.0, cornerPenalty);

  // Mode bonuses
  switch (locomotion.tag) {
    case 'cruising':
      break;
    case 'corner_lean':
      targetSpeed += measured
        ? 0.19 + locomotion.bankAssist * 0.35
        : 0.9 + (locomotion.bankAssist as number) * 1.1;
      break;
    case 'last_spurt':
      targetSpeed += measured ? 1.65 : 4.35;
      break;
    case 'zone':
      targetSpeed += measured ? 2.35 : 6.15;
      break;
    case 'bonk':
      targetSpeed = Math.min(targetSpeed, (measured ? 4.4 : 10.6) * combinedGrip);
      break;
  }

  if (cornerExitBoostTicks > 0) {
    targetSpeed += measured ? 0.71 : 1.95;
  }
  if (aero.tag === 'slingshot_burst') {
    targetSpeed += measured ? 1.34 : 3.6;
  } else if (aero.tag === 'drafting') {
    targetSpeed += measured ? 0.34 : 1.05;
  }
  if (activeSkillTicks > 0) {
    targetSpeed += activeSkillSpeedBonus * (measured ? 0.4 : 1);
  }

  targetSpeed = Math.max(0, targetSpeed);
  const tourAccel =
    targetSpeed > (runner.speed as number)
      ? runner.stats.accel * (locomotion.tag === 'zone' ? 1.55 : locomotion.tag === 'last_spurt' ? 1.3 : 1.0)
      : 11.5;
  // The first push uses the rig's launch acceleration. Successive steps
  // add less speed as the runner becomes upright, even in a burst.
  const drive = runner.stats.accel * 0.97 * clamp((11 - runner.speed) / 7, 0.16, 1);
  const accelRate = measured ? (targetSpeed > runner.speed ? drive : 5.2) : tourAccel;
  const speed = clamp(
    (runner.speed as number) +
      clamp(targetSpeed - (runner.speed as number), -accelRate * SIM_DT, accelRate * SIM_DT),
    0,
    measured ? metric.effortSpeed : 33.0,
  );

  // Stamina economics ("actively earned & spent")
  let staminaDelta = 0;
  if (locomotion.tag !== 'bonk') {
    const baseBurn = (measured ? 1.87 : 1.95) * (speed / Math.max(measured ? 4 : 10, baseTop)) * surfaceStaminaMult;
    const uphillBurn = sample.slope > 0.01 ? sample.slope * 28.0 : 0;
    const spurtBurn =
      locomotion.tag === 'last_spurt'
        ? 11.8
        : locomotion.tag === 'zone'
          ? 6.2
          : 0;
    const leanSave = locomotion.tag === 'corner_lean' ? 0.85 : 0;
    const draftSave = aero.tag === 'drafting' ? 2.8 : 0;
    const downhillRecover = sample.slope < -0.015 ? Math.abs(sample.slope) * 44.0 : 0;
    const coastRecover = throttle < 0.7 ? (1 - throttle) * 5.2 : 0;

    const totalBurn = (baseBurn + uphillBurn + spurtBurn) * (1 - activeSkillStaminaSave);
    const scaledBurn = totalBurn / Math.max(0.75, runner.stats.staminaEfficiency);
    staminaDelta = downhillRecover + coastRecover + draftSave + leanSave - scaledBurn;
    stamina = clamp(stamina + staminaDelta * SIM_DT, 0, staminaMax);

    // Zone charge builds from smart racing: drafting, leaning corners, downhill glide
    const chargeGain =
      (aero.tag === 'drafting' ? 0.14 : 0) +
      (locomotion.tag === 'corner_lean' ? 0.095 : 0) +
      (sample.slope < -0.025 ? 0.08 : 0) +
      (speed > baseTop * 0.85 ? 0.025 : 0);
    if (locomotion.tag !== 'zone') {
      zoneCharge = clamp(zoneCharge + chargeGain * SIM_DT, 0, 1);
    }

    if (stamina <= 0.05) {
      locomotion = { tag: 'bonk', recoveryTicks: asTick(BONK_TICKS) };
      events.push({ tag: 'bonk_triggered', runnerId: runner.id, tick });
    }
  }

  // Lateral physics & centrifugal drift
  const lateralControl = 14.5 * (0.85 + 0.2 * runner.stats.cornerGrip);
  const targetLatVel = steerSmoothed * metric.turnSpeed;
  const centrifugal = -sample.curvature * speed * speed * 0.11;
  const bankAssistForce = Math.sin(sample.bank as number) * speed * 0.42;
  const netLateralForce =
    (targetLatVel - runner.lateralVel) * lateralControl + centrifugal + bankAssistForce;
  const lateralVel = clamp(runner.lateralVel + netLateralForce * SIM_DT * 0.3, -9.5, 9.5);

  let nextD = (runner.d as number) + lateralVel * SIM_DT;
  const halfTrack = Math.max(2.0, (sample.width as number) * 0.5 - 0.65);
  let clampedLatVel = lateralVel;
  if (nextD > halfTrack) {
    nextD = halfTrack;
    clampedLatVel = Math.min(0, lateralVel);
  } else if (nextD < -halfTrack) {
    nextD = -halfTrack;
    clampedLatVel = Math.max(0, lateralVel);
  }

  if (ctx.lane?.tag === 'blocked') {
    const { side, end } = ctx.lane;
    if (side * (nextD - end) > 0) {
      nextD = end;
      clampedLatVel = clamp((nextD - runner.d) / SIM_DT, -9.5, 9.5);
    }
  }

  // Advance track coordinate (s, branchId, lap)
  let nextBranchId = runner.branchId;
  let nextS = (runner.s as number) + speed * SIM_DT;
  let nextLap = runner.lap;
  let finishTick: Tick | null = null;

  const activeBranch = track.branches.get(nextBranchId);
  const movement = measured
    ? metreAdvance(track, runner, speed, nextD + (ctx.lane?.tag === 'yield' ? ctx.lane.correction : 0))
    : undefined;
  if (movement) {
    nextBranchId = movement.branch;
    nextS = movement.s;
    nextD = movement.d;
    clampedLatVel = (nextD - runner.d) / SIM_DT;
    if (runner.branchId !== nextBranchId && nextBranchId !== MAIN_BRANCH_ID) {
      events.push({ tag: 'shortcut_entered', runnerId: runner.id, branchId: nextBranchId, tick });
    }
    if (nextBranchId === MAIN_BRANCH_ID && nextS >= track.totalLength) finishTick = tick;
  } else if (activeBranch) {
    if (nextS >= (activeBranch.length as number)) {
      const overshoot = nextS - (activeBranch.length as number);
      const mergeEnd = sampleTrackAt(track, activeBranch.id, activeBranch.length);
      const mergeMain = sampleTrackAt(track, MAIN_BRANCH_ID, (activeBranch.mergeS as number) + overshoot);
      const prevWorld = trackToWorldPos(mergeEnd, nextD);
      const relX = prevWorld.x - mergeMain.position.x;
      const relZ = prevWorld.z - mergeMain.position.z;
      const mainHalf = Math.max(2.0, (mergeMain.width as number) * 0.5 - 0.65);
      nextBranchId = MAIN_BRANCH_ID;
      nextS = (activeBranch.mergeS as number) + overshoot;
      // Preserve lateral world position seamlessly when rejoining main track!
      nextD = clamp(relX * mergeMain.right.x + relZ * mergeMain.right.z, -mainHalf, mainHalf);
    }
  } else {
    // Exact fork crossing check (prevents early -2m warp on shortcut entry)
    for (const branch of track.branchList) {
      const prevS = runner.s as number;
      const forkS = branch.forkS as number;
      if (prevS < forkS && nextS >= forkS) {
        const enteredOnSide = nextD * branch.side > sample.width * FORK_FRACTION;
        if (enteredOnSide) {
          const branchStart = sampleTrackAt(track, branch.id, 0);
          const mainFork = sampleTrackAt(track, MAIN_BRANCH_ID, forkS);
          const prevWorld = trackToWorldPos(mainFork, nextD);
          const relX = prevWorld.x - branchStart.position.x;
          const relZ = prevWorld.z - branchStart.position.z;
          const branchHalf = Math.max(1.5, (branchStart.width as number) * 0.5 - 0.65);
          nextBranchId = branch.id;
          nextS = Math.max(0, nextS - forkS);
          // With C1 tangent- & width-matched branches, relative lateral position is exact (0.00m jump)
          nextD = clamp(
            relX * branchStart.right.x + relZ * branchStart.right.z,
            -branchHalf,
            branchHalf,
          );
          events.push({
            tag: 'shortcut_entered',
            runnerId: runner.id,
            branchId: asBranchId(branch.id),
            tick,
          });
          break;
        }
      }
    }

    if (nextBranchId === MAIN_BRANCH_ID && nextS >= (track.totalLength as number)) {
      if (nextLap >= track.laps) {
        nextS = track.totalLength as number;
        finishTick = tick;
      } else {
        nextS -= track.totalLength as number;
        nextLap += 1;
      }
    }
  }

  const avoidance = !measured && ctx.lane?.tag === 'yield' ? ctx.lane.line : undefined;
  const placed = nextS + (avoidance?.offset ?? 0);
  const { lane: bodyLane, target: nextSample } = footPath(track, nextBranchId, placed);
  const occupied = avoidance?.d ?? nextD;
  const worldPos = trackToWorldPos(nextSample, occupied);

  // Body lean visually matches steering + corner lean mode + banking
  const targetLean =
    locomotion.tag === 'corner_lean'
      ? locomotion.side * 0.34 + steerSmoothed * 0.12
      : steerSmoothed * 0.22 + sample.curvature * speed * 0.04;
  const leanAngle = lerp(runner.leanAngle as number, clamp(targetLean, -0.48, 0.48), 0.16);

  // Derive footfalls from the completed physics tick. Never feed the
  // presentation distance back into race s, gap, steering or finish ticks.
  const load = runner.isPlayer ? strideLoad(runner, speed, aero, locomotion, ctx.allRunners, metric) : undefined;
  const gait = load ? isolStride(speed, runner.stats.style.tag, load, metric) : undefined;
  const strideMeta = gait ?? fieldStride(speed, runner.stats.style.tag, metric);
  const launch = tick === 1 && speed > 0;
  const rising = gait && runner.stridePhase < Math.PI &&
    (launch ? runner.speed < 0.25 : runner.lastContact?.pushOff === 'start' &&
      runner.lastContact.stance === push.stance);
  const cycles = rising ? (speed * metric.scale) / (2 * push.metres) : strideMeta.cyclesPerSec;
  const phaseDelta = movement
    ? movement.travelled / (rising ? 2 * push.metres : strideMeta.strideLen) * (2 * Math.PI)
    : cycles * Math.PI * 2 * SIM_DT;
  const stridePhase = runner.stridePhase + phaseDelta;
  const footstepHalfCycle = Math.floor(stridePhase / Math.PI);
  const turn = gait ? stepHeading(speed, clampedLatVel, stridePhase, metric) : undefined;
  const treadGoal = planTread(
    track, nextBranchId, placed, stridePhase, strideMeta.strideLen, runner.treadGoal,
    gait && turn ? gait.lead * turn.cos / metric.scale : undefined,
  );
  let lastContact = runner.lastContact;
  // Phase zero is the leading foot pushing against the starting line.
  if (launch || (speed > 2.5 && footstepHalfCycle > runner.lastFootstepHalfCycle)) {
    // Distance already covered since the half-cycle boundary within this tick.
    const foot = footstepHalfCycle % 2 === 0 ? 'left' : 'right';
    const phase = (stridePhase % Math.PI) / (2 * Math.PI);
    const braceStart = rising && launch;
    const stance = braceStart ? push.stance
      : gait && turn ? gait.stance * (measured ? 1 : turn.cos) : Math.min(0.16, 0.84 / strideMeta.strideLen);
    const reach = braceStart
      ? push.lead - phase * 2 * push.metres
      : gait ? gait.lead
      : (stance * 0.5 - phase) * strideMeta.strideLen + 0.11;
    const side = foot === 'left' ? -1 : 1;
    const braces = locomotion.tag === 'corner_lean' && locomotion.side !== side;
    const width = (braceStart ? 0.11 : gait?.width ?? 0.11) + (braces ? Math.abs(leanAngle) * 0.12 : 0);
    // At a junction the incoming and outgoing stations have different origins.
    const strike = measured && load && !braceStart && phaseDelta > 0 && runner.branchId === nextBranchId
      ? metreStrike(runner, metric, {
          s: placed, d: occupied, speed, lateralVel: clampedLatVel, phase: stridePhase,
          load, lean: leanAngle, brace: braces, side,
        })
      : undefined;
    const mark = turn
      ? footprint(reach, side * width, turn, braceStart ? 0 : phase * strideMeta.strideLen)
      : { advance: reach, across: side * width };
    const station = strike?.s ?? placed + mark.advance;
    const across = strike?.d ?? occupied + mark.across;
    const impact = strike?.turn ?? turn;
    // The leading foot can cross before the timing point at the runner's hips.
    const beyond = station - track.totalLength;
    const onRunOut = nextBranchId === MAIN_BRANCH_ID && track.laps === 1 &&
      track.serviceRoad.length > 0 && beyond > 0;
    const { lane, landing, branch } = onRunOut
      ? { branch: null, lane: track.serviceRoad, landing: interpolateSampleAtS(track.serviceRoad, beyond) }
      : placement(track, nextBranchId, station, treadGoal);
    const rail = landing.width / 2 - 0.045;
    const lateral = turn ? clamp(across, -rail, rail) : across;
    const toe = landing.surface === 'stairs'
      ? treadPoint(lane, landing, lateral)
      : trackToWorldPos(landing, lateral);
    const ground = floorContact(track.floor, toe);
    const surface = ground?.surface ?? landing.surface;
    const previous = runner.lastContact?.tick ?? -1;
    const age = locomotion.tag === 'zone' ? ZONE_TICKS - locomotion.remainingTicks : -1;
    const zonePush = age >= ZONE_PUSH_TICK && previous < tick - age + ZONE_PUSH_TICK;
    const burstPush = aero.tag === 'slingshot_burst' &&
      previous < tick - (SLINGSHOT_TICKS - aero.remainingTicks);
    const activeSkill = activeSkillTicks > 0 ? usedSkillIds[usedSkillIds.length - 1] : null;
    lastContact = {
      tag: 'footstep',
      surfaceBoost: (surface === 'shallow_water' && activeSkill === 'water_cleave')
        || (surface === 'stairs' && activeSkill === 'shrine_rhythm'),
      pushOff: launch ? 'start' : zonePush ? 'zone' : burstPush ? 'slingshot' : null,
      stance,
      shoeId: runner.stats.shoe.id,
      cycle: Math.floor(footstepHalfCycle / 2),
      foot,
      up: landing.up,
      forward: impact ? treadForward(landing, impact) : landing.forward,
      contact: ground ? { ...toe, y: ground.height } : toe,
      landing: { branch, s: landing.s, d: lateral },
      runnerId: runner.id,
      surface,
      intensity: clampRatio01(speed / metric.effortSpeed),
      tick,
    };
    events.push(lastContact);
  }

  // Keep breathing phase continuous through repeated effort changes and replay seeks.
  const recovery = clampRatio01(
    runner.locomotion.tag === 'bonk' && locomotion.tag !== 'bonk'
      ? 1
      : runner.recovery - SIM_DT / 2.6,
  );
  const breathRate = locomotion.tag === 'bonk'
    ? 1.61 + Math.sin(runner.breathCount * 3.8) * 0.26
    : locomotion.tag === 'last_spurt' || locomotion.tag === 'zone'
      ? 1.24
      : 0.49 + (1 - stamina / staminaMax) * 0.43 + recovery * 0.32;
  const targetYaw = headingYawFromForward(nextSample.forward) as number;
  const smoothedYaw = lerpAngle(runner.headingYaw as number, targetYaw, clamp(16 * SIM_DT, 0, 1));

  const groundHeight =
    ctx.groundHeightOverride ?? (nextSample.surface === 'stairs'
      ? treadPoint(bodyLane, nextSample, occupied).y
      : worldPos.y);

  return {
    runner: {
      ...runner,
      s: asMeters(nextS),
      d: asMeters(nextD),
      avoidance,
      treadGoal,
      branchId: nextBranchId,
      lap: nextLap,
      speed: asMps(speed),
      lateralVel: clampedLatVel,
      steerSmoothed,
      leanAngle: asRadians(leanAngle),
      headingYaw: asRadians(smoothedYaw),
      worldPos,
      forward: nextSample.forward,
      up: nextSample.up,
      right: nextSample.right,
      bankAngle: nextSample.bank,
      slope: nextSample.slope,
      surface: floorSurface(track.floor, worldPos, nextSample.surface),
      stamina: asStamina(stamina),
      spurtHeld: rawInput.spurt,
      zoneCharge: clampRatio01(zoneCharge),
      locomotion,
      aero,
      finishTick,
      finishEntry: finishTick === null ? undefined : { pace: asMps(speed), stridePhase: asRadians(stridePhase) },
      stridePhase: asRadians(stridePhase),
      breathCount: runner.breathCount + breathRate * SIM_DT,
      recovery,
      strideLoad: load,
      activeSkillTicks: asTick(activeSkillTicks),
      activeSkillSpeedBonus,
      activeSkillStaminaSave,
      activeSkillLabel,
      usedSkillIds,
      cornerExitBoostTicks,
      cornerExitStep: justExitedCornerLean
        ? runner.lastFootstepHalfCycle + 1
        : cornerExitBoostTicks > 0 ? runner.cornerExitStep : null,
      cornerLeanHeldTicks,
      draftCooldownTicks,
      lastFootstepHalfCycle: footstepHalfCycle,
      lastContact,
      groundHeight: asMeters(groundHeight),
    },
    events,
  };
};
