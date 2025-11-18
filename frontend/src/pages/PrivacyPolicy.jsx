import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const PrivacyPolicy = () => {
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
          <h1 className="text-4xl font-heading font-bold mb-2">Privacy Policy</h1>
          <p className="text-gray-600 mb-8">Last Updated: November 18, 2024</p>

          <div className="space-y-6 text-gray-700">
            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">1. Introduction</h2>
              <p>
                CreatorzAi ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains 
                how we collect, use, disclose, and safeguard your information when you use our AI-powered social media 
                management platform.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">2. Information We Collect</h2>
              
              <h3 className="text-xl font-semibold mt-4 mb-2">2.1 Information You Provide</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Account Information:</strong> Name, email address, password</li>
                <li><strong>Profile Information:</strong> Profile picture, bio, preferences</li>
                <li><strong>Payment Information:</strong> Billing details (processed securely by third-party providers)</li>
                <li><strong>Content:</strong> Images, videos, captions, and other media you upload</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.2 Information from Connected Social Accounts</h3>
              <p>When you connect your social media accounts, we collect:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Profile information (username, profile picture, follower count)</li>
                <li>Access tokens (to post content on your behalf)</li>
                <li>Analytics data (engagement metrics, impressions, reach)</li>
                <li>Post history and performance data</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.3 Automatically Collected Information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Device information (IP address, browser type, operating system)</li>
                <li>Usage data (pages visited, features used, time spent)</li>
                <li>Cookies and similar tracking technologies</li>
                <li>Error logs and diagnostic data</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">3. How We Use Your Information</h2>
              <p className="mb-2">We use the collected information to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Provide and maintain the Service</li>
                <li>Generate AI-powered captions and thumbnails</li>
                <li>Post content to your connected social media accounts</li>
                <li>Schedule and manage your social media posts</li>
                <li>Provide analytics and insights</li>
                <li>Process payments and manage subscriptions</li>
                <li>Send you updates, newsletters, and marketing communications (with your consent)</li>
                <li>Improve our Service and develop new features</li>
                <li>Detect and prevent fraud and abuse</li>
                <li>Comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">4. AI and Machine Learning</h2>
              <p>
                We use artificial intelligence and machine learning models to:
              </p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>Analyze uploaded images and videos</li>
                <li>Generate relevant captions and hashtags</li>
                <li>Create thumbnail designs</li>
                <li>Suggest optimal posting times</li>
                <li>Provide content recommendations</li>
              </ul>
              <p className="mt-2">
                Your content is processed securely and is not used to train AI models without your explicit consent.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">5. Information Sharing and Disclosure</h2>
              <p className="mb-2">We may share your information with:</p>
              
              <h3 className="text-xl font-semibold mt-4 mb-2">5.1 Third-Party Services</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Social media platforms (Instagram, Facebook, X, TikTok, YouTube, WhatsApp)</li>
                <li>AI service providers (OpenAI for GPT-4 and image generation)</li>
                <li>Payment processors (Stripe, PayPal)</li>
                <li>Analytics providers (Google Analytics)</li>
                <li>Cloud storage providers (AWS, MongoDB)</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.2 Legal Requirements</h3>
              <p>We may disclose your information if required by law or to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Comply with legal processes or government requests</li>
                <li>Protect our rights and property</li>
                <li>Prevent fraud or security threats</li>
                <li>Protect the safety of users</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.3 Business Transfers</h3>
              <p>
                In the event of a merger, acquisition, or sale of assets, your information may be transferred 
                to the acquiring entity.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">6. Data Security</h2>
              <p>
                We implement industry-standard security measures to protect your information:
              </p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>Encryption in transit (TLS/SSL) and at rest (AES-256)</li>
                <li>Secure authentication and authorization</li>
                <li>Regular security audits and updates</li>
                <li>Access controls and monitoring</li>
                <li>Secure token storage for social media accounts</li>
              </ul>
              <p className="mt-2">
                However, no method of transmission over the Internet is 100% secure. We cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">7. Data Retention</h2>
              <p>
                We retain your information for as long as necessary to provide the Service and comply with legal obligations:
              </p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>Account data: Until account deletion + 30 days</li>
                <li>Content (posts, media): 90 days after deletion or as long as needed for scheduled posts</li>
                <li>Analytics data: 2 years</li>
                <li>Payment records: As required by law (typically 7 years)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">8. Your Rights and Choices</h2>
              <p className="mb-2">You have the right to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Access:</strong> Request a copy of your personal information</li>
                <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                <li><strong>Deletion:</strong> Request deletion of your account and data</li>
                <li><strong>Portability:</strong> Export your data in a machine-readable format</li>
                <li><strong>Opt-Out:</strong> Unsubscribe from marketing emails</li>
                <li><strong>Revoke Consent:</strong> Disconnect social media accounts at any time</li>
                <li><strong>Object:</strong> Object to certain processing activities</li>
              </ul>
              <p className="mt-2">
                To exercise these rights, contact us at privacy@creatorzai.com
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">9. Cookies and Tracking</h2>
              <p>We use cookies and similar technologies to:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>Maintain your login session</li>
                <li>Remember your preferences</li>
                <li>Analyze usage patterns</li>
                <li>Provide personalized content</li>
              </ul>
              <p className="mt-2">
                You can control cookies through your browser settings. Disabling cookies may affect Service functionality.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">10. Children's Privacy</h2>
              <p>
                CreatorzAi is not intended for users under 13 years of age. We do not knowingly collect personal 
                information from children. If we learn that we have collected information from a child under 13, 
                we will delete it immediately.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">11. International Data Transfers</h2>
              <p>
                Your information may be transferred to and processed in countries other than your own. We ensure 
                appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">12. California Privacy Rights (CCPA)</h2>
              <p>
                California residents have additional rights under the California Consumer Privacy Act (CCPA), including 
                the right to know what personal information is collected, sold, or disclosed.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">13. GDPR Compliance (EU Users)</h2>
              <p>
                For users in the European Union, we comply with the General Data Protection Regulation (GDPR). 
                You have the right to lodge a complaint with your local supervisory authority.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">14. Changes to This Privacy Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of material changes by email 
                or through the Service. The "Last Updated" date will be revised accordingly.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-heading font-semibold mb-3">15. Contact Us</h2>
              <p>
                If you have questions or concerns about this Privacy Policy or our data practices, please contact us:
              </p>
              <div className="mt-3 space-y-1">
                <p><strong>Email:</strong> privacy@creatorzai.com</p>
                <p><strong>Website:</strong> www.creatorzai.vercel.app</p>
                <p><strong>Data Protection Officer:</strong> dpo@creatorzai.com</p>
              </div>
            </section>
          </div>

          <div className="mt-12 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500 text-center">
              By using CreatorzAi, you consent to the collection and use of information as described in this Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
