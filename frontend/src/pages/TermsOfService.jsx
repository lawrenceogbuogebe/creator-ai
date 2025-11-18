import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const TermsOfService = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50 py-12 px-6">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <h1 className="text-4xl font-heading font-bold mb-2">Terms of Service</h1>
          <p className="text-gray-600 mb-8">Last Updated: November 18, 2024</p>

          <div className="space-y-6 text-gray-700">
            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing and using CreatorzAi ("the Service"), you accept and agree to be bound by the terms 
                and provision of this agreement. If you do not agree to these Terms of Service, please do not use 
                the Service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">2. Description of Service</h2>
              <p>
                CreatorzAi provides AI-powered social media content creation tools, including caption generation, 
                thumbnail creation, and multi-platform scheduling services. The Service allows users to connect 
                their social media accounts and publish content across multiple platforms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">3. User Accounts</h2>
              <p className="mb-2">When you create an account with us, you must provide accurate and complete information. You are responsible for:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Maintaining the security of your account and password</li>
                <li>All activities that occur under your account</li>
                <li>Notifying us immediately of any unauthorized use</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">4. Social Media Account Connection</h2>
              <p className="mb-2">
                By connecting your social media accounts (Instagram, Facebook, X, TikTok, YouTube, WhatsApp), you grant 
                CreatorzAi permission to:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Access your profile information</li>
                <li>Post content on your behalf</li>
                <li>Schedule posts for future publication</li>
                <li>Retrieve analytics and engagement data</li>
              </ul>
              <p className="mt-2">
                You can revoke these permissions at any time by disconnecting your accounts in the settings.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">5. AI-Generated Content</h2>
              <p>
                CreatorzAi uses artificial intelligence to generate captions and thumbnails. While we strive for accuracy 
                and quality, you are responsible for reviewing and approving all AI-generated content before publishing. 
                We are not liable for any content published through the Service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">6. Acceptable Use</h2>
              <p className="mb-2">You agree not to use the Service to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Violate any laws or regulations</li>
                <li>Post harmful, offensive, or inappropriate content</li>
                <li>Spam or harass other users</li>
                <li>Infringe on intellectual property rights</li>
                <li>Distribute malware or viruses</li>
                <li>Attempt to gain unauthorized access to the Service</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">7. Subscription and Payments</h2>
              <p>
                Certain features of the Service require a paid subscription. By subscribing, you agree to pay all fees 
                associated with your chosen plan. Subscriptions automatically renew unless cancelled before the renewal 
                date. Refunds are handled on a case-by-case basis.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">8. Intellectual Property</h2>
              <p>
                The Service and its original content, features, and functionality are owned by CreatorzAi and are protected 
                by international copyright, trademark, patent, trade secret, and other intellectual property laws.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">9. Third-Party Services</h2>
              <p>
                The Service integrates with third-party platforms (Instagram, Facebook, X, etc.). Your use of these 
                platforms is subject to their respective terms of service. We are not responsible for the actions or 
                policies of these third-party services.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">10. Limitation of Liability</h2>
              <p>
                CreatorzAi shall not be liable for any indirect, incidental, special, consequential, or punitive damages 
                resulting from your use of or inability to use the Service. Our total liability shall not exceed the 
                amount you paid for the Service in the past 12 months.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">11. Service Availability</h2>
              <p>
                We strive to provide continuous service but do not guarantee uninterrupted access. The Service may be 
                temporarily unavailable due to maintenance, updates, or technical issues.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">12. Termination</h2>
              <p>
                We reserve the right to terminate or suspend your account at any time, without prior notice, for conduct 
                that violates these Terms or is harmful to other users, us, or third parties.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">13. Changes to Terms</h2>
              <p>
                We reserve the right to modify these Terms at any time. We will notify users of any material changes. 
                Your continued use of the Service after changes constitutes acceptance of the new Terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">14. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which 
                CreatorzAi operates, without regard to its conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">15. Contact Us</h2>
              <p>
                If you have any questions about these Terms of Service, please contact us at:
              </p>
              <p className="mt-2">
                <strong>Email:</strong> legal@creatorzai.com<br />
                <strong>Website:</strong> www.creatorzai.vercel.app
              </p>
            </section>
          </div>

          <div className="mt-12 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500 text-center">
              By using CreatorzAi, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
