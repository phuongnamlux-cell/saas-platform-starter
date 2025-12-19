import { render, screen, fireEvent } from '@testing-library/react';
import { FeatureGate, FeatureButton } from '../feature-gate';

// Mock the usage provider
const mockUseUsage = jest.fn();
jest.mock('@/providers/usage-provider', () => ({
  useUsage: () => mockUseUsage(),
}));

describe('FeatureGate', () => {
  beforeEach(() => {
    mockUseUsage.mockReset();
  });

  it('renders children when not at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => false,
    });

    render(
      <FeatureGate metric="members">
        <div data-testid="content">Protected Content</div>
      </FeatureGate>
    );

    expect(screen.getByTestId('content')).toBeInTheDocument();
    expect(screen.queryByText(/upgrade/i)).not.toBeInTheDocument();
  });

  it('shows upgrade overlay when at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => true,
    });

    render(
      <FeatureGate metric="members">
        <div data-testid="content">Protected Content</div>
      </FeatureGate>
    );

    expect(screen.getByTestId('content')).toBeInTheDocument();
    expect(screen.getByText(/upgrade/i)).toBeInTheDocument();
  });

  it('renders children with blur effect when at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => true,
    });

    render(
      <FeatureGate metric="members">
        <div data-testid="content">Protected Content</div>
      </FeatureGate>
    );

    // Content should be blurred/dimmed
    const content = screen.getByTestId('content').parentElement;
    expect(content).toHaveClass('blur-sm');
  });

  it('checks correct metric for limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: jest.fn().mockReturnValue(false),
    });

    render(
      <FeatureGate metric="storage">
        <div>Content</div>
      </FeatureGate>
    );

    expect(mockUseUsage().isAtLimit).toHaveBeenCalledWith('storage');
  });
});

describe('FeatureButton', () => {
  beforeEach(() => {
    mockUseUsage.mockReset();
  });

  it('renders as normal button when not at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => false,
    });

    render(
      <FeatureButton metric="members" onClick={() => {}}>
        Add Member
      </FeatureButton>
    );

    const button = screen.getByRole('button', { name: /add member/i });
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();
  });

  it('shows upgrade text when at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => true,
    });

    render(
      <FeatureButton metric="members" onClick={() => {}}>
        Add Member
      </FeatureButton>
    );

    expect(screen.getByText(/upgrade to continue/i)).toBeInTheDocument();
  });

  it('calls onClick when not at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => false,
    });

    const handleClick = jest.fn();
    render(
      <FeatureButton metric="members" onClick={handleClick}>
        Add Member
      </FeatureButton>
    );

    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });

  it('does not call onClick when at limit', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => true,
    });

    const handleClick = jest.fn();
    render(
      <FeatureButton metric="members" onClick={handleClick}>
        Add Member
      </FeatureButton>
    );

    fireEvent.click(screen.getByRole('button'));
    // Original onClick should not be called
    // Instead, navigation to billing should happen (handled by Link)
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('accepts custom className', () => {
    mockUseUsage.mockReturnValue({
      isAtLimit: () => false,
    });

    render(
      <FeatureButton metric="members" onClick={() => {}} className="custom-class">
        Add Member
      </FeatureButton>
    );

    expect(screen.getByRole('button')).toHaveClass('custom-class');
  });
});
