import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renders its label with button role and fires onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Play" onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Play' });
    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled and exposes disabled state', async () => {
    const onPress = jest.fn();
    await render(<Button label="Start" onPress={onPress} disabled />);
    const btn = screen.getByRole('button', { name: 'Start' });
    await fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
    expect(btn).toBeDisabled();
  });
});
