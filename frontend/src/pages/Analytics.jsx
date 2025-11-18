import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { getUser } from '@/lib/utils';
import { analyticsAPI } from '@/lib/api';
import { TrendingUp, Eye, Heart, Share2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

const Analytics = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchAnalytics();
  }, [user, navigate]);

  const fetchAnalytics = async () => {
    try {
      const response = await analyticsAPI.getAnalytics(user.id);
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold mb-2">Analytics 📊</h1>
          <p className="text-gray-600">Track your content performance</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading analytics...</div>
        ) : (
          <div className="space-y-8">
            {/* Summary Stats */}
            <div className="grid md:grid-cols-4 gap-6">
              <Card className="p-6 glass border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
                    <Eye className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-3xl font-heading font-bold mb-1">
                  {analytics?.summary?.total_impressions?.toLocaleString() || 0}
                </div>
                <div className="text-sm text-gray-600">Total Impressions</div>
              </Card>

              <Card className="p-6 glass border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center text-white">
                    <Heart className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-3xl font-heading font-bold mb-1">
                  {analytics?.summary?.total_engagement?.toLocaleString() || 0}
                </div>
                <div className="text-sm text-gray-600">Total Engagement</div>
              </Card>

              <Card className="p-6 glass border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-3xl font-heading font-bold mb-1">
                  {analytics?.summary?.engagement_rate || 0}%
                </div>
                <div className="text-sm text-gray-600">Engagement Rate</div>
              </Card>

              <Card className="p-6 glass border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white">
                    <Share2 className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-3xl font-heading font-bold mb-1">
                  {analytics?.summary?.published_posts || 0}
                </div>
                <div className="text-sm text-gray-600">Published Posts</div>
              </Card>
            </div>

            {/* Top Posts */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-2xl font-heading font-bold mb-6">Top Performing Posts</h2>
              {analytics?.recent_posts && analytics.recent_posts.length > 0 ? (
                <div className="space-y-4">
                  {analytics.recent_posts.map((post) => (
                    <div 
                      key={post.id} 
                      data-testid={`top-post-${post.id}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-white/50 border border-gray-200"
                    >
                      <div className="flex items-center space-x-4">
                        {post.media_url && (
                          <img src={post.media_url} alt="Post" className="w-16 h-16 rounded-lg object-cover" />
                        )}
                        <div>
                          <p className="font-medium text-sm line-clamp-1">
                            {post.caption || 'No caption'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {post.platforms?.join(', ') || 'No platforms'}
                          </p>
                        </div>
                      </div>
                      {post.analytics && (
                        <div className="flex items-center space-x-4 text-sm">
                          <div className="flex items-center space-x-1">
                            <Eye className="w-4 h-4 text-gray-500" />
                            <span>{post.analytics.impressions}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Heart className="w-4 h-4 text-pink-500" />
                            <span>{post.analytics.likes}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <MessageCircle className="w-4 h-4 text-blue-500" />
                            <span>{post.analytics.comments}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Share2 className="w-4 h-4 text-green-500" />
                            <span>{post.analytics.shares}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No published posts yet</p>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
