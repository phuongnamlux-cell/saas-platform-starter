'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth, useOrg } from '@/providers';
import { getApiClient } from '@/lib/api';
import { Button, Input, Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui';

export default function SettingsPage() {
  const { user, refetch: refetchUser } = useAuth();
  const { currentOrg, refetch: refetchOrg } = useOrg();

  // User settings
  const [userName, setUserName] = useState('');
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);

  // Org settings
  const [orgName, setOrgName] = useState('');
  const [isUpdatingOrg, setIsUpdatingOrg] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setUserName(user.name || '');
    }
  }, [user]);

  useEffect(() => {
    if (currentOrg) {
      setOrgName(currentOrg.name);
    }
  }, [currentOrg]);

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsUpdatingUser(true);
    try {
      const api = getApiClient();
      await api.auth.updateProfile({ name: userName });
      await refetchUser();
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const handleUpdateOrg = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentOrg) return;

    setIsUpdatingOrg(true);
    try {
      const api = getApiClient();
      await api.orgs.update(currentOrg.id, { name: orgName });
      await refetchOrg();
      toast.success('Organization updated');
    } catch {
      toast.error('Failed to update organization');
    } finally {
      setIsUpdatingOrg(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setIsChangingPassword(true);
    try {
      const api = getApiClient();
      await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed successfully');
    } catch {
      toast.error('Failed to change password. Check your current password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your account and organization settings
        </p>
      </div>

      {/* Profile Settings */}
      <Card>
        <form onSubmit={handleUpdateUser}>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Update your personal information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Email"
              type="email"
              value={user?.email || ''}
              disabled
            />
            <Input
              label="Name"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Your name"
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" isLoading={isUpdatingUser}>
              Save Changes
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* Organization Settings */}
      {currentOrg && currentOrg.role === 'owner' && (
        <Card>
          <form onSubmit={handleUpdateOrg}>
            <CardHeader>
              <CardTitle>Organization</CardTitle>
              <CardDescription>Update your organization settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Organization Name"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organization name"
              />
              <Input
                label="Slug"
                type="text"
                value={currentOrg.slug}
                disabled
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" isLoading={isUpdatingOrg}>
                Save Changes
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      {/* Change Password */}
      <Card>
        <form onSubmit={handleChangePassword}>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Update your password</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" isLoading={isChangingPassword}>
              Change Password
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">Delete Account</p>
              <p className="text-sm text-gray-500">
                Permanently delete your account and all associated data
              </p>
            </div>
            <Button variant="danger" size="sm">
              Delete Account
            </Button>
          </div>
          {currentOrg && currentOrg.role === 'owner' && (
            <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">Delete Organization</p>
                <p className="text-sm text-gray-500">
                  Permanently delete this organization and all its data
                </p>
              </div>
              <Button variant="danger" size="sm">
                Delete Organization
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
