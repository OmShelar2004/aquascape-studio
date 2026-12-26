import type { Vec3 } from '@/types/design';

/** Design documents use centimetres; the renderer uses metres. Convert only at that boundary. */
export const CM = 0.01;
export const cmToM = (value: number) => value * CM;
export const mToCm = (value: number) => value / CM;
export const cmVecToM = (v: Vec3): Vec3 => [cmToM(v[0]), cmToM(v[1]), cmToM(v[2])];
export const mVecToCm = (v: Vec3): Vec3 => [mToCm(v[0]), mToCm(v[1]), mToCm(v[2])];

const DEG = Math.PI / 180;
export const degVecToRad = (v: Vec3): Vec3 => [v[0] * DEG, v[1] * DEG, v[2] * DEG];
export const radVecToDeg = (v: Vec3): Vec3 => [v[0] / DEG, v[1] / DEG, v[2] / DEG];

/** Rounds for display, without trailing zeros or "-0". */
export const round = (value: number, digits = 1) => Number(value.toFixed(digits)) || 0;
