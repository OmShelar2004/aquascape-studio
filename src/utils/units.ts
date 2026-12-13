import type { Vec3 } from '@/types/design';
/** The design document uses centimetres; the renderer exclusively uses metres. */
export const cmToM = (value: number) => value / 100;
export const mToCm = (value: number) => value * 100;
export const cmVecToM = ([x, y, z]: Vec3): Vec3 => [cmToM(x), cmToM(y), cmToM(z)];
export const mVecToCm = ([x, y, z]: Vec3): Vec3 => [mToCm(x), mToCm(y), mToCm(z)];
export const round = (value: number, digits = 1) => Number(value.toFixed(digits));
