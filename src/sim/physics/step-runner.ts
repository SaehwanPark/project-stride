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
  AeroState,
  DomainEvent,
  InputFrame,
  LocomotionMode,
  SkillSpec,
  Tick,
} from '@shared/index';
import {
  computeBlendedStrideMeta,
  SIM_DT,
  SURFACE_BASE_DRAG,
  SURFACE_STAMINA_MULT,
} from '../constants';
import type { RunnerState } from '../state';
import {
  effectiveMainS,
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
  const totalCourseLen = (track.totalLength as number) * track.laps;

  if (runner.finishTick !== null) {
    // Cooldown into an easy victory jog (never freezes upright on the finish line)
    const nextSpeed = Math.max(3.2, (runner.speed as number) - 7.5 * SIM_DT);
    const sample = sampleTrackAt(track, runner.branchId, runner.s);
    const strideMeta = computeBlendedStrideMeta(nextSpeed, runner.stats.style.tag);
    return {
      runner: {
        ...runner,
        speed: asMps(nextSpeed),
        locomotion: { tag: 'cruising' },
        aero: { tag: 'clean_air' },
        stridePhase: asRadians(
          (runner.stridePhase as number) + strideMeta.cyclesPerSec * Math.PI * 2 * SIM_DT,
        ),
        worldPos: trackToWorldPos(sample, runner.d),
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

  // Slipstream detection (find closest runner ahead in same corridor)
  let draftTarget: RunnerState | null = null;
  let draftDist = Infinity;
  if (runner.draftCooldownTicks <= 0) {
    for (const other of ctx.allRunners) {
      if (other.id === runner.id || other.finishTick !== null) continue;
      if (other.branchId !== runner.branchId) continue;
      const otherMainS =
        (other.lap - 1) * (track.totalLength as number) +
        effectiveMainS(track, other.branchId, other.s);
      const ds = otherMainS - currMainS;
      const dd = Math.abs((other.d as number) - (runner.d as number));
      if (ds > 2.0 && ds < 16.5 && dd < 2.6 && ds < draftDist) {
        draftDist = ds;
        draftTarget = other;
      }
    }
  }

  // Orthogonal AeroState transition
  let aero: AeroState = runner.aero;
  let draftCooldownTicks = Math.max(0, runner.draftCooldownTicks - 1);
  let justTriggeredSlingshot = false;

  if (aero.tag === 'slingshot_burst') {
    const rem = (aero.remainingTicks as number) - 1;
    aero =
      rem > 0 ? { tag: 'slingshot_burst', remainingTicks: asTick(rem) } : { tag: 'clean_air' };
  } else if (draftTarget !== null) {
    const prevCharge =
      aero.tag === 'drafting' && aero.targetId === draftTarget.id
        ? (aero.charge as number)
        : 0;
    const chargeRate = rawInput.leanOrDraft ? 0.62 : 0.42;
    const nextCharge = clamp(prevCharge + chargeRate * SIM_DT, 0, 1);

    if (aero.tag !== 'drafting' || aero.targetId !== draftTarget.id) {
      events.push({
        tag: 'slipstream_locked',
        runnerId: runner.id,
        targetId: draftTarget.id,
        tick,
      });
    }

    // Pull out sideways with full charge to trigger Slingshot Burst!
    const lateralPull = Math.abs(steerSmoothed) > 0.32;
    if (nextCharge >= 0.72 && lateralPull) {
      aero = { tag: 'slingshot_burst', remainingTicks: asTick(105) };
      draftCooldownTicks = 150;
      justTriggeredSlingshot = true;
      events.push({
        tag: 'slingshot_triggered',
        runnerId: runner.id,
        targetId: draftTarget.id,
        tick,
      });
    } else {
      aero = {
        tag: 'drafting',
        targetId: draftTarget.id,
        charge: clampRatio01(nextCharge),
      };
    }
  } else if (aero.tag === 'drafting') {
    if ((aero.charge as number) >= 0.68) {
      const targetId = aero.targetId;
      aero = { tag: 'slingshot_burst', remainingTicks: asTick(105) };
      draftCooldownTicks = 150;
      justTriggeredSlingshot = true;
      events.push({
        tag: 'slingshot_triggered',
        runnerId: runner.id,
        targetId,
        tick,
      });
    } else {
      aero = { tag: 'clean_air' };
    }
  }

  // Orthogonal LocomotionMode transition
  let locomotion: LocomotionMode = runner.locomotion;
  let stamina = runner.stamina as number;
  const staminaMax = runner.stats.staminaMax as number;
  let zoneCharge = runner.zoneCharge as number;
  let cornerLeanHeldTicks = runner.cornerLeanHeldTicks;
  let cornerExitBoostTicks = Math.max(0, runner.cornerExitBoostTicks - 1);
  let justExitedCornerLean = false;

  const isInCorner = Math.abs(sample.curvature) > 0.004 || Math.abs(steerSmoothed) > 0.25;
  const wantsLean = rawInput.leanOrDraft && isInCorner && !draftTarget;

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
    // Can trigger Zone when pressing spurt with full charge and healthy stamina
    if (rawInput.spurt && zoneCharge >= 0.99 && stamina > 18) {
      locomotion = { tag: 'zone', remainingTicks: asTick(190) };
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
  const baseTop = (runner.stats.baseTopSpeed as number) * runner.raceTimeBias;
  let targetSpeed = baseTop * (0.28 + 0.72 * throttle) * combinedGrip;
  targetSpeed -= brake * 9.5;

  // Slope physics: uphill drains speed, downhill builds momentum & recovers stamina
  if (sample.slope > 0.01) {
    targetSpeed -= sample.slope * 26.0 * (runner.stats.style.tag === 'pitch' ? 0.8 : 1.0);
  } else if (sample.slope < -0.01) {
    targetSpeed += Math.abs(sample.slope) * 24.0 * runner.stats.downhillBonus;
  }

  // Cornering drag reduced significantly when leaning into the corner
  const cornerLoad = Math.abs(sample.curvature) * Math.max(0, (runner.speed as number) - 8);
  const effectiveGrip =
    runner.stats.cornerGrip * (locomotion.tag === 'corner_lean' ? 1.48 : 1.0);
  const cornerPenalty = Math.max(0, cornerLoad * 2.15 - effectiveGrip * 0.55);
  targetSpeed -= Math.min(6.0, cornerPenalty);

  // Mode bonuses
  switch (locomotion.tag) {
    case 'cruising':
      break;
    case 'corner_lean':
      targetSpeed += 0.9 + (locomotion.bankAssist as number) * 1.1;
      break;
    case 'last_spurt':
      targetSpeed += 4.35;
      break;
    case 'zone':
      targetSpeed += 6.15;
      break;
    case 'bonk':
      targetSpeed = Math.min(targetSpeed, 10.6 * combinedGrip);
      break;
  }

  if (cornerExitBoostTicks > 0) {
    targetSpeed += 1.95;
  }
  if (aero.tag === 'slingshot_burst') {
    targetSpeed += 3.6;
  } else if (aero.tag === 'drafting') {
    targetSpeed += 1.05;
  }
  if (activeSkillTicks > 0) {
    targetSpeed += activeSkillSpeedBonus;
  }

  targetSpeed = Math.max(0, targetSpeed);
  const accelRate =
    targetSpeed > (runner.speed as number)
      ? runner.stats.accel * (locomotion.tag === 'zone' ? 1.55 : locomotion.tag === 'last_spurt' ? 1.3 : 1.0)
      : 11.5;
  const speed = clamp(
    (runner.speed as number) +
      clamp(targetSpeed - (runner.speed as number), -accelRate * SIM_DT, accelRate * SIM_DT),
    0,
    33.0,
  );

  // Stamina economics ("actively earned & spent")
  let staminaDelta = 0;
  if (locomotion.tag !== 'bonk') {
    const baseBurn = 1.95 * (speed / Math.max(10, baseTop)) * surfaceStaminaMult;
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
      locomotion = { tag: 'bonk', recoveryTicks: asTick(150) };
      events.push({ tag: 'bonk_triggered', runnerId: runner.id, tick });
    }
  }

  // Lateral physics & centrifugal drift
  const lateralControl = 14.5 * (0.85 + 0.2 * runner.stats.cornerGrip);
  const targetLatVel = steerSmoothed * 7.8;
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

  // Advance track coordinate (s, branchId, lap)
  let nextBranchId = runner.branchId;
  let nextS = (runner.s as number) + speed * SIM_DT;
  let nextLap = runner.lap;
  let finishTick: Tick | null = null;

  const activeBranch = track.branches.get(nextBranchId);
  if (activeBranch) {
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
        const enteredOnSide =
          branch.side > 0
            ? nextD > (sample.width as number) * 0.16
            : nextD < -(sample.width as number) * 0.16;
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

  const nextSample = sampleTrackAt(track, nextBranchId, nextS);
  const worldPos = trackToWorldPos(nextSample, nextD);

  // Body lean visually matches steering + corner lean mode + banking
  const targetLean =
    locomotion.tag === 'corner_lean'
      ? locomotion.side * 0.34 + steerSmoothed * 0.12
      : steerSmoothed * 0.22 + sample.curvature * speed * 0.04;
  const leanAngle = lerp(runner.leanAngle as number, clamp(targetLean, -0.48, 0.48), 0.16);

  // Stride phase tied 1:1 to GAIT_STRIDE_TABLE so stance foot matches ground speed accurately.
  const strideMeta = computeBlendedStrideMeta(speed, runner.stats.style.tag);
  const stridePhase =
    (runner.stridePhase as number) + strideMeta.cyclesPerSec * Math.PI * 2 * SIM_DT;
  const footstepHalfCycle = Math.floor(stridePhase / Math.PI);
  let lastContact = runner.lastContact;
  if (speed > 2.5 && footstepHalfCycle > runner.lastFootstepHalfCycle) {
    // Distance already covered since the half-cycle boundary within this tick.
    const foot = footstepHalfCycle % 2 === 0 ? 'left' : 'right';
    const phase = (stridePhase % Math.PI) / (2 * Math.PI);
    const stance = Math.min(0.16, 0.84 / strideMeta.strideLen);
    const reach = (stance * 0.5 - phase) * strideMeta.strideLen + 0.11;
    const side = foot === 'left' ? -1 : 1;
    const braces = locomotion.tag === 'corner_lean' && locomotion.side !== side;
    const width = braces ? 0.11 + Math.abs(leanAngle) * 0.12 : 0.11;
    const toe = trackToWorldPos(nextSample, nextD + side * width);
    const forward = nextSample.forward;
    lastContact = {
      tag: 'footstep',
      stance,
      shoeId: runner.stats.shoe.id,
      cycle: Math.floor(footstepHalfCycle / 2),
      foot,
      up: nextSample.up,
      forward,
      contact: {
        x: toe.x + forward.x * reach,
        y: toe.y + forward.y * reach,
        z: toe.z + forward.z * reach,
      },
      runnerId: runner.id,
      surface: nextSample.surface,
      intensity: clampRatio01(speed / 24),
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
    ctx.groundHeightOverride !== undefined ? ctx.groundHeightOverride : nextSample.position.y;

  return {
    runner: {
      ...runner,
      s: asMeters(nextS),
      d: asMeters(nextD),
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
      surface: nextSample.surface,
      stamina: asStamina(stamina),
      zoneCharge: clampRatio01(zoneCharge),
      locomotion,
      aero,
      finishTick,
      stridePhase: asRadians(stridePhase),
      breathCount: runner.breathCount + breathRate * SIM_DT,
      recovery,
      activeSkillTicks: asTick(activeSkillTicks),
      activeSkillSpeedBonus,
      activeSkillStaminaSave,
      activeSkillLabel,
      usedSkillIds,
      cornerExitBoostTicks,
      cornerLeanHeldTicks,
      draftCooldownTicks,
      lastFootstepHalfCycle: footstepHalfCycle,
      lastContact,
      groundHeight: asMeters(groundHeight),
    },
    events,
  };
};
