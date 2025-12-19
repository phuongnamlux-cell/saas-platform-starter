import { render, screen } from '@testing-library/react';
import { UpgradeBanner } from '../upgrade-banner';

// Mock the usage provider
const mockUseUsage = jest.fn();
jest.mock('@/providers/usage-provider', () => ({
  useUsage: () => mockUseUsage(),
}));

describe('UpgradeBanner', () => {
  beforeEach(() => {
    mockUseUsage.mockReset();
  });

  it('renders nothing when loading', () => {
    mockUseUsage.mockReturnValue({
      isLoading: true,
      isNearLimit: () => false,
      isAtLimit: () => false,
      usage: [],
    });

    const { container } = render(<UpgradeBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when no metrics are near limit', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: () => false,
      isAtLimit: () => false,
      usage: [
        { metric: 'members', current: 2, limit: 10, percentage: 20 },
      ],
    });

    const { container } = render(<UpgradeBanner threshold={80} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows warning banner when approaching limit', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: (metric: string) => metric === 'members',
      isAtLimit: () => false,
      usage: [
        { metric: 'members', current: 9, limit: 10, percentage: 90 },
      ],
    });

    render(<UpgradeBanner threshold={80} />);

    expect(screen.getByText(/approaching/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /upgrade/i })).toBeInTheDocument();
  });

  it('shows error banner when at limit', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: () => true,
      isAtLimit: (metric: string) => metric === 'members',
      usage: [
        { metric: 'members', current: 10, limit: 10, percentage: 100 },
      ],
    });

    render(<UpgradeBanner threshold={80} />);

    expect(screen.getByText(/limit reached/i)).toBeInTheDocument();
  });

  it('uses custom threshold', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: jest.fn().mockImplementation((_, threshold) => threshold === 50),
      isAtLimit: () => false,
      usage: [
        { metric: 'members', current: 6, limit: 10, percentage: 60 },
      ],
    });

    render(<UpgradeBanner threshold={50} />);

    expect(mockUseUsage().isNearLimit).toHaveBeenCalledWith('members', 50);
  });

  it('displays all metrics that are near limit', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: () => true,
      isAtLimit: () => false,
      usage: [
        { metric: 'members', current: 9, limit: 10, percentage: 90 },
        { metric: 'storage', current: 8, limit: 10, percentage: 80 },
      ],
    });

    render(<UpgradeBanner threshold={80} />);

    // Banner should be visible
    expect(screen.getByRole('link', { name: /upgrade/i })).toBeInTheDocument();
  });

  it('links to billing page', () => {
    mockUseUsage.mockReturnValue({
      isLoading: false,
      isNearLimit: () => true,
      isAtLimit: () => false,
      usage: [
        { metric: 'members', current: 9, limit: 10, percentage: 90 },
      ],
    });

    render(<UpgradeBanner />);

    expect(screen.getByRole('link', { name: /upgrade/i })).toHaveAttribute('href', '/billing');
  });
});
