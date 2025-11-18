import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Palette } from 'lucide-react';
import { getUser } from '@/lib/utils';
import { brandKitAPI } from '@/lib/api';
import { toast } from 'sonner';

const BrandKitPage = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [brandKit, setBrandKit] = useState(null);
  const [formData, setFormData] = useState({
    brand_name: '',
    colors: [],
    fonts: [],
    voice_tone: 'professional',
    banned_words: [],
    hashtags: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchBrandKit();
  }, [user, navigate]);

  const fetchBrandKit = async () => {
    try {
      const response = await brandKitAPI.get(user.id);
      if (response.data.brandkit) {
        setBrandKit(response.data.brandkit);
        setFormData({
          brand_name: response.data.brandkit.brand_name,
          colors: response.data.brandkit.colors || [],
          fonts: response.data.brandkit.fonts || [],
          voice_tone: response.data.brandkit.voice_tone,
          banned_words: response.data.brandkit.banned_words || [],
          hashtags: response.data.brandkit.hashtags || [],
        });
      }
    } catch (error) {
      toast.error('Failed to load brand kit');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (brandKit) {
        await brandKitAPI.update(user.id, formData);
        toast.success('Brand kit updated!');
      } else {
        await brandKitAPI.create({ ...formData, user_id: user.id });
        toast.success('Brand kit created!');
        fetchBrandKit();
      }
    } catch (error) {
      toast.error('Failed to save brand kit');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold mb-2">Brand Kit 🎨</h1>
          <p className="text-gray-600">Define your brand identity and voice</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <Card className="p-8 glass border-white/40">
            <div className="space-y-6">
              <div>
                <Label>Brand Name</Label>
                <Input
                  data-testid="brand-name-input"
                  value={formData.brand_name}
                  onChange={(e) => setFormData({ ...formData, brand_name: e.target.value })}
                  placeholder="My Brand"
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Voice Tone</Label>
                <Select value={formData.voice_tone} onValueChange={(value) => setFormData({ ...formData, voice_tone: value })}>
                  <SelectTrigger data-testid="voice-tone-select" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="playful">Playful</SelectItem>
                    <SelectItem value="inspirational">Inspirational</SelectItem>
                    <SelectItem value="friendly">Friendly</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Brand Colors (comma separated hex codes)</Label>
                <Input
                  data-testid="brand-colors-input"
                  value={formData.colors.join(', ')}
                  onChange={(e) => setFormData({ ...formData, colors: e.target.value.split(',').map(c => c.trim()) })}
                  placeholder="#6365F1, #00C2A8"
                  className="mt-1"
                />
                <div className="flex gap-2 mt-2">
                  {formData.colors.map((color, i) => (
                    <div key={i} className="w-10 h-10 rounded-lg" style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>

              <div>
                <Label>Approved Hashtags (comma separated)</Label>
                <Input
                  data-testid="hashtags-input"
                  value={formData.hashtags.join(', ')}
                  onChange={(e) => setFormData({ ...formData, hashtags: e.target.value.split(',').map(h => h.trim()) })}
                  placeholder="#brand, #marketing, #social"
                  className="mt-1"
                />
              </div>

              <Button 
                data-testid="save-brandkit-btn"
                onClick={handleSave}
                className="w-full bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
              >
                Save Brand Kit
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BrandKitPage;
