import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, ExternalLink } from 'lucide-react';

const PopupPermissionDialog = ({ platform, onProceed, onCancel, show }) => {
  if (!show) return null;

  const platformMessages = {
    instagram: {
      title: 'Connect Instagram',
      message: 'Instagram uses Facebook login. You\'ll sign in with Facebook to connect your Instagram Business account.',
      steps: [
        'Allow popups when prompted',
        'Sign in to Facebook',
        'Select your Facebook Page',
        'Grant Instagram permissions',
      ]
    },
    facebook: {
      title: 'Connect Facebook',
      message: 'Connect your Facebook Page to publish content directly.',
      steps: [
        'Allow popups when prompted',
        'Sign in to Facebook',
        'Select the Page you want to connect',
        'Grant posting permissions',
      ]
    },
    x: {
      title: 'Connect X (Twitter)',
      message: 'Connect your X account to post tweets and threads.',
      steps: [
        'Allow popups when prompted',
        'Sign in to your X account',
        'Authorize CreatorzAi',
        'Grant posting permissions',
      ]
    },
    youtube: {
      title: 'Connect YouTube',
      message: 'Connect your YouTube channel to upload videos.',
      steps: [
        'Allow popups when prompted',
        'Sign in with your Google account',
        'Select your YouTube channel',
        'Grant video upload permissions',
      ]
    },
    tiktok: {
      title: 'Connect TikTok',
      message: 'Connect your TikTok account to upload videos.',
      steps: [
        'Allow popups when prompted',
        'Sign in to your TikTok account',
        'Authorize CreatorzAi',
        'Grant video upload permissions',
      ]
    },
    whatsapp: {
      title: 'Connect WhatsApp',
      message: 'Connect your WhatsApp Business account to share status updates.',
      steps: [
        'WhatsApp Business API is configured',
        'Your account will be connected instantly',
        'No additional authorization needed',
      ]
    }
  };

  const config = platformMessages[platform] || {
    title: `Connect ${platform}`,
    message: 'A popup window will open for authentication.',
    steps: ['Allow popups when prompted', 'Sign in to your account', 'Grant permissions']
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center flex-shrink-0">
            <ExternalLink className="w-6 h-6 text-white" />
          </div>
          <div className="ml-4">
            <h3 className="text-xl font-heading font-bold text-gray-900">{config.title}</h3>
            <p className="text-sm text-gray-600 mt-1">{config.message}</p>
          </div>
        </div>

        {/* Important Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <div className="flex items-start">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="ml-2">
              <p className="text-sm font-medium text-yellow-900">Allow Popups Required</p>
              <p className="text-xs text-yellow-700 mt-1">
                Please allow popups for this site when your browser asks. The login window will open in a popup.
              </p>
            </div>
          </div>
        </div>

        {/* Steps */}
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-700 mb-2">What happens next:</p>
          <ol className="space-y-2">
            {config.steps.map((step, index) => (
              <li key={index} className="flex items-start text-sm text-gray-600">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#6365F1]/10 text-[#6365F1] flex items-center justify-center text-xs font-medium mr-2">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            className="flex-1"
            data-testid="popup-permission-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={onProceed}
            className="flex-1 bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
            data-testid="popup-permission-proceed"
          >
            Continue
          </Button>
        </div>

        {/* Popup Blocked Help */}
        <p className="text-xs text-gray-500 text-center mt-4">
          If popup is blocked, click the popup icon in your browser's address bar
        </p>
      </div>
    </div>
  );
};

export default PopupPermissionDialog;
