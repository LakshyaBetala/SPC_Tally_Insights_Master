const React = require('react');
const { render, screen, fireEvent, act } = require('@testing-library/react');
require('./tweaks-panel.jsx');
const { TweaksPanel, TweakSection, TweakToggle, TweakRadio, useTweaks } = window;

// Setup globals for custom hooks or contexts if needed
window.uS = React.useState;
window.uE = React.useEffect;
window.uC = React.useCallback;
window.Icon = ({ name }) => <span>Icon_{name}</span>;
global.React = React;
window.React = React;

describe('TweaksPanel Components', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('TweaksPanel renders title and children', () => {
    render(
      <TweaksPanel title="Test Panel">
        <div data-testid="tweak-child">Child</div>
      </TweaksPanel>
    );
    // Simulate activate message
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        data: { type: '__activate_edit_mode' }
      }));
    });
    
    expect(screen.getByText('Test Panel')).toBeTruthy();
    expect(screen.getByTestId('tweak-child')).toBeTruthy();
  });

  test('TweakSection renders label and children', () => {
    render(
      <TweakSection label="Appearance">
        <div data-testid="section-child">Option</div>
      </TweakSection>
    );
    expect(screen.getByText('Appearance')).toBeTruthy();
    expect(screen.getByTestId('section-child')).toBeTruthy();
  });

  test('TweakToggle renders correctly and responds to clicks', () => {
    const handleChange = jest.fn();
    render(
      <TweakToggle label="Enable Feature" value={false} onChange={handleChange} />
    );
    expect(screen.getByText('Enable Feature')).toBeTruthy();
    
    // The toggle itself is a switch role
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  test('TweakRadio renders options and triggers change', () => {
    const handleChange = jest.fn();
    render(
      <TweakRadio label="Theme" value="dark" options={['light', 'dark', 'system']} onChange={handleChange} />
    );
    
    expect(screen.getByText('Theme')).toBeTruthy();
    const lightBtn = screen.getByText('light');
    expect(lightBtn).toBeTruthy();
    
    Element.prototype.getBoundingClientRect = jest.fn(() => ({
      left: 0, width: 300
    }));

    // Find the segmented track, it's the parent of the button
    const track = lightBtn.parentElement;
    
    // JSDOM pointerDown doesn't always set clientX properly when passed as options,
    // so let's mock the event property or create a custom event
    const event = new Event('pointerdown', { bubbles: true });
    event.clientX = 0;
    
    act(() => {
      fireEvent(track, event);
    });
    expect(handleChange).toHaveBeenCalledWith('light');
  });

  // Since useTweaks is a React Hook, we can test it using a test component
  const TestHookComponent = () => {
    const [t, setT] = useTweaks({ theme: 'light', showCharts: true });
    return (
      <div>
        <span data-testid="theme-val">{t.theme}</span>
        <button data-testid="change-btn" onClick={() => setT('theme', 'dark')}>Change Theme</button>
      </div>
    );
  };

  test('useTweaks hook returns defaults and calls postMessage', () => {
    window.parent.postMessage = jest.fn();
    render(<TestHookComponent />);
    expect(screen.getByTestId('theme-val').textContent).toBe('light');
    
    fireEvent.click(screen.getByTestId('change-btn'));
    expect(screen.getByTestId('theme-val').textContent).toBe('dark');
    expect(window.parent.postMessage).toHaveBeenCalledWith(
      { type: '__edit_mode_set_keys', edits: { theme: 'dark' } },
      '*'
    );
  });
});
