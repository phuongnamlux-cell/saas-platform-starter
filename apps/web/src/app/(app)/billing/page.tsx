'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useOrg, useUsage } from '@/providers';
import { getApiClient } from '@/lib/api';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui';
import { UpgradeBanner, UsageOverview } from '@/components/billing';

interface Subscription {
  id: string;
  status: string;
  planId: string;
  planName: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  interval: string;
  features: string[];
  current?: boolean;
}

const plans: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    description: 'Perfect for small teams',
    price: 0,
    interval: 'month',
    features: ['Up to 5 team members', '1 GB storage', 'Basic support', '1,000 API calls/month'],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'For growing businesses',
    price: 29,
    interval: 'month',
    features: [
      'Up to 20 team members',
      '10 GB storage',
      'Priority support',
      '10,000 API calls/month',
      'Advanced analytics',
      'Custom integrations',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'For large organizations',
    price: 99,
    interval: 'month',
    features: [
      'Unlimited team members',
      '100 GB storage',
      '24/7 dedicated support',
      'Unlimited API calls',
      'Advanced security',
      'Custom contracts',
      'SLA guarantee',
    ],
  },
];

export default function BillingPage() {
  const { currentOrg } = useOrg();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpgrading, setIsUpgrading] = useState<string | null>(null);

  useEffect(() => {
    if (currentOrg) {
      fetchSubscription();
    }
  }, [currentOrg]);

  const fetchSubscription = async () => {
    if (!currentOrg) return;

    setIsLoading(true);
    try {
      const api = getApiClient();
      const response = await api.billing.getSubscription(currentOrg.id);
      setSubscription(response.data as Subscription);
    } catch {
      // No subscription yet
      setSubscription(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (!currentOrg) return;

    setIsUpgrading(planId);
    try {
      const api = getApiClient();
      const response = await api.billing.createCheckout(currentOrg.id, { priceId: planId });
      const data = response.data as { url: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      toast.error('Failed to start checkout');
    } finally {
      setIsUpgrading(null);
    }
  };

  const handleManageBilling = async () => {
    if (!currentOrg) return;

    try {
      const api = getApiClient();
      const response = await api.billing.createPortal(currentOrg.id);
      const data = response.data as { url: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      toast.error('Failed to open billing portal');
    }
  };

  if (!currentOrg) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Please select an organization</p>
      </div>
    );
  }

  const currentPlan = subscription?.planId || 'basic';

  return (
    <div className="space-y-6">
      {/* Upgrade Banner */}
      <UpgradeBanner threshold={80} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your subscription and billing settings
          </p>
        </div>
        {subscription && (
          <Button variant="outline" onClick={handleManageBilling}>
            Manage Billing
          </Button>
        )}
      </div>

      {/* Current Subscription */}
      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle>Current Subscription</CardTitle>
            <CardDescription>Your active plan and billing details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">{subscription.planName || 'Pro'} Plan</p>
                <p className="text-sm text-gray-500">
                  {subscription.cancelAtPeriodEnd
                    ? `Cancels on ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                    : `Renews on ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`}
                </p>
              </div>
              <span
                className={`px-3 py-1 text-sm font-medium rounded-full ${
                  subscription.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : subscription.status === 'trialing'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {subscription.status}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Plans */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            return (
              <Card
                key={plan.id}
                className={isCurrent ? 'ring-2 ring-blue-600' : ''}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{plan.name}</CardTitle>
                    {isCurrent && (
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                        Current
                      </span>
                    )}
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <span className="text-4xl font-bold">${plan.price}</span>
                    <span className="text-gray-500">/{plan.interval}</span>
                  </div>
                  <ul className="space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <svg
                          className="w-4 h-4 text-green-500 flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {isCurrent ? (
                    <Button variant="outline" className="w-full" disabled>
                      Current Plan
                    </Button>
                  ) : plan.price === 0 ? (
                    <Button variant="outline" className="w-full" disabled>
                      Free
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      isLoading={isUpgrading === plan.id}
                      onClick={() => handleUpgrade(plan.id)}
                    >
                      {plan.price > (plans.find((p) => p.id === currentPlan)?.price || 0)
                        ? 'Upgrade'
                        : 'Downgrade'}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Usage */}
      <Card>
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>Your current usage this billing period</CardDescription>
        </CardHeader>
        <CardContent>
          <UsageOverview />
        </CardContent>
      </Card>
    </div>
  );
}
