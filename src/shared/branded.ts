declare const brand: unique symbol;
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type Meters = Brand<number, 'Meters'>;
export type MetersPerSec = Brand<number, 'MetersPerSec'>;
export type Radians = Brand<number, 'Radians'>;
export type Ratio01 = Brand<number, 'Ratio01'>;
export type Stamina = Brand<number, 'Stamina'>;
export type Tick = Brand<number, 'Tick'>;

export type RunnerId = Brand<string, 'RunnerId'>;
export type BranchId = Brand<string, 'BranchId'>;
export type StageId = Brand<string, 'StageId'>;
export type ShoeId = Brand<string, 'ShoeId'>;
export type SkillId = Brand<string, 'SkillId'>;

export const asMeters = (n: number): Meters => n as Meters;
export const asMps = (n: number): MetersPerSec => n as MetersPerSec;
export const asRadians = (n: number): Radians => n as Radians;
export const asStamina = (n: number): Stamina => Math.max(0, n) as Stamina;
export const asTick = (n: number): Tick => Math.max(0, Math.floor(n)) as Tick;

export const clampRatio01 = (n: number): Ratio01 => {
  if (Number.isNaN(n)) return 0 as Ratio01;
  return Math.max(0, Math.min(1, n)) as Ratio01;
};

export const asRunnerId = (id: string): RunnerId => id as RunnerId;
export const asBranchId = (id: string): BranchId => id as BranchId;
export const asStageId = (id: string): StageId => id as StageId;
export const asShoeId = (id: string): ShoeId => id as ShoeId;
export const asSkillId = (id: string): SkillId => id as SkillId;

export const MAIN_BRANCH_ID: BranchId = asBranchId('main');
