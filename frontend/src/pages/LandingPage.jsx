import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sparkles, Zap, Calendar, BarChart3, Users, Shield, Check } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: 'AI-Powered Captions',
      description: 'Generate viral social media captions in seconds with GPT-4o',
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'Smart Thumbnails',
      description: 'Create eye-catching thumbnails with AI image generation',
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: 'Multi-Platform Scheduler',
      description: 'Schedule posts across Instagram, X, YouTube, LinkedIn, TikTok',
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Analytics Dashboard',
      description: 'Track performance metrics and optimize your content strategy',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Team Collaboration',
      description: 'Manage content creation with your team seamlessly',
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Brand Kit',
      description: 'Maintain consistent brand voice and visual identity',
    },
  ];

  const pricingPlans = [
    {
      name: 'Starter',
      price: '$5',
      period: '/month',
      description: 'Perfect for solo creators starting out',
      features: [
        '100 posts per month',
        'AI caption generation',
        '1 team member',
        'Basic analytics (7-day)',
        'Single platform publishing',
      ],
    },
    {
      name: 'Creator',
      price: '$10',
      period: '/month',
      description: 'For growing creators and influencers',
      features: [
        '500 posts per month',
        'AI captions & thumbnails',
        '3 team members',
        'Advanced analytics (30-day)',
        'Multi-platform scheduling',
        'Content calendar',
      ],
      popular: true,
    },
    {
      name: 'Agency',
      price: '$49',
      period: '/month',
      description: 'For agencies managing multiple clients',
      features: [
        '5,000 posts per month',
        'Full AI suite',
        '10 team members',
        'White-label options',
        'A/B testing',
        'Priority support',
        'Multi-account management',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-white/20 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-heading font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#6365F1] to-[#8B5CF6]">CreatorzAi</span>
          </div>
          <Button 
            data-testid="get-started-nav-btn"
            onClick={() => navigate('/auth')} 
            className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] hover:opacity-90 text-white px-6"
          >
            Get Started
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 rounded-full glass mb-6">
            <span className="text-sm font-medium text-[#6365F1]">✨ AI-First Content Creation Platform</span>
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-heading font-bold mb-6 leading-tight">
            Create Viral Content
            <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#6365F1] to-[#8B5CF6]">
              in One Click
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            AI-powered composer, thumbnail generator, and multi-platform scheduler. 
            Publish viral posts across all social media platforms instantly.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              data-testid="hero-get-started-btn"
              size="lg" 
              onClick={() => navigate('/auth')}
              className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] hover:opacity-90 text-white px-8 py-6 text-lg rounded-xl"
            >
              Start Creating for Free
            </Button>
            <Button 
              data-testid="view-demo-btn"
              size="lg" 
              variant="outline"
              className="px-8 py-6 text-lg rounded-xl border-2 border-[#6365F1]/20 hover:border-[#6365F1]/40"
            >
              View Demo
            </Button>
          </div>
          <p className="text-sm text-gray-500 mt-4">No credit card required • 7-day free trial</p>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-6 bg-white/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-heading font-bold mb-4">Powerful Features</h2>
            <p className="text-lg text-gray-600">Everything you need to dominate social media</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="p-8 glass border-white/40 card-hover">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center text-white mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-heading font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-heading font-bold mb-4">Simple, Transparent Pricing</h2>
            <p className="text-lg text-gray-600">Choose the perfect plan for your needs</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {pricingPlans.map((plan, index) => (
              <Card 
                key={index} 
                className={`p-8 relative ${
                  plan.popular 
                    ? 'glass border-2 border-[#6365F1] shadow-2xl shadow-[#6365F1]/20 scale-105' 
                    : 'glass border-white/40'
                } card-hover`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="px-4 py-1 rounded-full bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="text-2xl font-heading font-bold mb-2">{plan.name}</h3>
                  <div className="flex items-baseline mb-2">
                    <span className="text-5xl font-heading font-bold">{plan.price}</span>
                    <span className="text-gray-500 ml-2">{plan.period}</span>
                  </div>
                  <p className="text-gray-600 text-sm">{plan.description}</p>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start">
                      <Check className="w-5 h-5 text-[#00C2A8] mr-2 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button 
                  data-testid={`pricing-${plan.name.toLowerCase()}-btn`}
                  onClick={() => navigate('/auth')}
                  className={`w-full ${
                    plan.popular
                      ? 'bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  } rounded-xl py-6`}
                >
                  Get Started
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 px-6 bg-gradient-to-br from-[#6365F1] to-[#8B5CF6]">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl sm:text-5xl font-heading font-bold mb-6">
            Ready to go viral?
          </h2>
          <p className="text-xl mb-8 text-white/90">
            Join thousands of creators and agencies using CreatorzAi to dominate social media
          </p>
          <Button 
            data-testid="cta-start-free-btn"
            size="lg"
            onClick={() => navigate('/auth')}
            className="bg-white text-[#6365F1] hover:bg-gray-100 px-8 py-6 text-lg rounded-xl font-semibold"
          >
            Start Your Free Trial
          </Button>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-12 px-6 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-xl font-heading font-bold">CreatorzAi</span>
            </div>
            
            <div className="flex gap-6 mb-4 md:mb-0">
              <button
                onClick={() => navigate('/terms')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Terms of Service
              </button>
              <button
                onClick={() => navigate('/privacy')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Privacy Policy
              </button>
            </div>
            
            <p className="text-gray-400 text-sm">© 2025 CreatorzAi. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
