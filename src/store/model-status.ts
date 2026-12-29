import { create } from 'zustand';

/** Which models could not be downloaded, so the viewport can say so and offer to try again. */
export const useModelStatus = create<{ failed: string[]; attempt: number }>(() => ({
  failed: [],
  attempt: 0,
}));

export const reportFailedModel = (assetId: string) =>
  useModelStatus.setState(({ failed }) =>
    failed.includes(assetId) ? {} : { failed: [...failed, assetId] },
  );
