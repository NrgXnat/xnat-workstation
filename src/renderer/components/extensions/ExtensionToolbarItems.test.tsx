import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import ExtensionToolbarItems from './ExtensionToolbarItems';
import { useExtensionUiStore } from '../../lib/extensions/uiRegistry';

const item = (icon?: string) => ({
  extId: 'org.test.ext', extName: 'Test ext', key: 'k1',
  spec: { id: 'count', label: '3 notes', title: 'Notes', icon, command: 'c' },
});

/** The item's markup with the title stripped: the tooltip may change, the content may not. */
const content = (container: HTMLElement) => container.innerHTML.replace(/ title="[^"]*"/g, '');

describe('ExtensionToolbarItems', () => {
  afterEach(() => useExtensionUiStore.setState({ toolbarItems: [] }));

  // useToolbarCollapse measures every collapse level by toggling the toolbar's CSS attributes,
  // and re-measures whenever the toolbar's content changes. An item whose content changed with
  // the level would re-trigger that measurement with a different toolbar, and at some widths the
  // toolbar flips between two levels on every frame.
  it('renders the same content whether or not the toolbar collapses text: CSS hides the label', () => {
    useExtensionUiStore.setState({ toolbarItems: [item('📝')] as never });
    const wide = render(<ExtensionToolbarItems textCollapsed={false} />);
    const wideHtml = content(wide.container);
    wide.unmount();
    const narrow = render(<ExtensionToolbarItems textCollapsed />);
    expect(content(narrow.container)).toBe(wideHtml);
    const label = narrow.getByText('3 notes');
    expect(label.classList.contains('tb-label')).toBe(true);
  });

  it('an item without an icon keeps its label at every level (it would otherwise be blank)', () => {
    useExtensionUiStore.setState({ toolbarItems: [item()] as never });
    const { getByText } = render(<ExtensionToolbarItems textCollapsed />);
    expect(getByText('3 notes').classList.contains('tb-label')).toBe(false);
  });

  it('collapsed, the label moves into the tooltip', () => {
    useExtensionUiStore.setState({ toolbarItems: [item('📝')] as never });
    const { getByRole } = render(<ExtensionToolbarItems textCollapsed />);
    expect(getByRole('button').getAttribute('title')).toBe('3 notes · Notes · Test ext');
  });
});
