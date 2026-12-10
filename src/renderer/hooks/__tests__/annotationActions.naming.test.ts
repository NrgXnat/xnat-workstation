/**
 * Default names of panel-created Measurement containers are numbered per type, like the
 * other two kinds: "Measurement 1", "Measurement 2" — not a bare "Measurement" for every
 * one, and not a number taken from a counter the other kinds share.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/cornerstone/segmentationService', () => ({ segmentationService: {} }));
vi.mock('../../lib/cornerstone/unifiedToolService', () => ({ unifiedToolService: { isToolSupported: () => false } }));
vi.mock('../../lib/cornerstone/annotationService', () => ({ annotationService: {} }));
vi.mock('../../lib/cornerstone/unifiedSegService', () => ({ recordContainerSpatialFromViewport: vi.fn() }));
vi.mock('../../lib/segmentation/segmentationManagerSingleton', () => ({ segmentationManager: {} }));
vi.mock('../../lib/annotations/currentContainers', () => ({ currentContainers: () => [] }));
vi.mock('../../components/annotations/toolCatalog', () => ({ TOOLNAME_TO_CATALOG: {}, toolsForKind: () => [] }));

import { createContainer } from '../annotationActions';
import { useAnnotationStore } from '../../stores/annotationStore';

const labels = () => useAnnotationStore.getState().srContainers.map((c) => c.label);

beforeEach(() => {
  useAnnotationStore.setState({ srContainers: [], srAffiliation: {}, activeSrContainerId: null } as never);
});

describe('createContainer(SR) default name', () => {
  it('numbers Measurement containers on their own: Measurement 1, Measurement 2', async () => {
    await createContainer('SR', 'panel_0', []);
    await createContainer('SR', 'panel_0', []);
    expect(labels()).toEqual(['Measurement 1', 'Measurement 2']);
  });

  it('an imported "Measurements" set does not take a number', async () => {
    useAnnotationStore.getState().createSrContainer('Measurements', undefined, '3005');
    await createContainer('SR', 'panel_0', []);
    expect(labels()).toEqual(['Measurements', 'Measurement 1']);
  });
});
