import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { getAsset } from '@/assets/catalogue';
import { goesInGround, isEpiphyte } from '@/engine/objects/attaching';
import { useDragStore } from '@/store/drag-store';
import { useEditorStore } from '@/store/editor-store';
import { SceneObjectMesh, SelectionBox } from './scene-object';
import { placeUnder, surfaceUnder, toPointer } from './surface';

/** Shows what is being dragged from the library, standing where it would land. */
export function DropGhost() {
  const ghost = useDragStore((s) => s.ghost);
  const get = useThree((s) => s.get);

  useEffect(() => {
    useDragStore.setState({
      locate: (x, y, assetId) => {
        const { gl } = get();
        const box = gl.domElement.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
        const { document, stacking } = useEditorStore.getState();
        const pointer = toPointer(gl.domElement, x, y);
        const visible = (document?.objects ?? []).filter((o) => o.visible);
        const isPlant = isEpiphyte(assetId);
        const hosts = visible.filter((o) => o.category !== 'plants').map((o) => o.id);
        const on = isPlant ? surfaceUnder(pointer, get(), hosts) : null;
        if (on) return { across: on.point[0], forward: on.point[2], on };
        const asset = getAsset(assetId);
        const climbs =
          stacking && !isPlant && !(asset && goesInGround({ assetId, category: asset.category }));
        const pieces = climbs ? visible.filter((o) => !o.attachedTo).map((o) => o.id) : [];
        const at = placeUnder(pointer, get(), pieces);
        return at && { across: at.across ?? 0, forward: at.forward ?? 0 };
      },
    });
    return () => useDragStore.setState({ locate: null });
  }, [get]);

  if (!ghost) return null;
  return (
    <>
      <SceneObjectMesh object={ghost} />
      <SelectionBox object={ghost} />
    </>
  );
}
