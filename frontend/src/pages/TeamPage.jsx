import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, UserPlus } from 'lucide-react';
import { getUser } from '@/lib/utils';
import { teamAPI } from '@/lib/api';
import { toast } from 'sonner';

const TeamPage = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchMembers();
  }, [user, navigate]);

  const fetchMembers = async () => {
    try {
      const response = await teamAPI.getMembers(user.id);
      setMembers(response.data.members);
    } catch (error) {
      toast.error('Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!email) {
      toast.error('Please enter an email');
      return;
    }

    try {
      await teamAPI.invite(user.id, email, role);
      toast.success('Invitation sent!');
      setEmail('');
      fetchMembers();
    } catch (error) {
      toast.error('Failed to send invitation');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold mb-2">Team Management 👥</h1>
          <p className="text-gray-600">Collaborate with your team members</p>
        </div>

        {/* Invite Form */}
        <Card className="p-6 glass border-white/40 mb-8">
          <h2 className="text-xl font-heading font-semibold mb-4">Invite Team Member</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <Label>Email</Label>
              <Input
                data-testid="invite-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@example.com"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger data-testid="role-select" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="creator">Creator</SelectItem>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button 
            data-testid="send-invite-btn"
            onClick={handleInvite}
            className="mt-4 bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Send Invitation
          </Button>
        </Card>

        {/* Team Members List */}
        <Card className="p-6 glass border-white/40">
          <h2 className="text-xl font-heading font-semibold mb-4">Team Members</h2>
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : members.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">No team members yet. Invite your first member!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {members.map((member) => (
                <div 
                  key={member.id} 
                  data-testid={`team-member-${member.id}`}
                  className="flex items-center justify-between p-4 rounded-lg bg-white/50 border border-gray-200"
                >
                  <div>
                    <p className="font-medium">{member.member_email}</p>
                    <p className="text-sm text-gray-500 capitalize">{member.role}</p>
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full ${
                    member.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {member.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TeamPage;
