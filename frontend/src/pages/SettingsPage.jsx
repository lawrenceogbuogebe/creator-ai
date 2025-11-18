import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/utils';
import { Settings } from 'lucide-react';

const SettingsPage = () => {
  const navigate = useNavigate();
  const user = getUser();

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold mb-2">Settings ⚙️</h1>
          <p className="text-gray-600">Manage your account and preferences</p>
        </div>

        <Card className="p-8 glass border-white/40">
          <div className="space-y-6">
            <div className="pb-6 border-b border-gray-200">
              <h3 className="font-heading font-semibold text-lg mb-2">Account Information</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Name:</span> {user.name}</p>
                <p><span className="font-medium">Email:</span> {user.email}</p>
                <p><span className="font-medium">Plan:</span> {user.subscription_tier || 'Free'}</p>
              </div>
            </div>

            <div>
              <h3 className="font-heading font-semibold text-lg mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Button 
                  data-testid="manage-subscription-btn"
                  variant="outline" 
                  className="w-full justify-start"
                >
                  Manage Subscription
                </Button>
                <Button 
                  data-testid="connected-accounts-btn"
                  variant="outline" 
                  className="w-full justify-start"
                >
                  Connected Social Accounts
                </Button>
                <Button 
                  data-testid="notification-settings-btn"
                  variant="outline" 
                  className="w-full justify-start"
                >
                  Notification Settings
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
