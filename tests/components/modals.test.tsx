import { render, screen } from '@testing-library/react-native';

import { SuitPickerModal } from '@/components/game/SuitPickerModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

describe('modals (Phase 8 fix: Android backdrop covers the status bar)', () => {
  it.each([
    [
      'suit-picker-modal',
      <SuitPickerModal key="s" visible onChoose={() => {}} onCancel={() => {}} />,
    ],
    [
      'confirm-modal',
      <ConfirmDialog
        key="c"
        visible
        title="t"
        message="m"
        confirmLabel="ok"
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    ],
  ])('%s is transparent, status-bar translucent and closes on Android back', async (testID, el) => {
    await render(el);
    const modal = screen.getByTestId(testID as string);
    expect(modal.props).toMatchObject({ transparent: true, statusBarTranslucent: true });
    expect(typeof modal.props.onRequestClose).toBe('function');
  });
});
