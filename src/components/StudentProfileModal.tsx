import { useEffect, useState } from 'react';
import { Calendar, GraduationCap, MapPin, X } from 'lucide-react';
import { fetchStudentProfile } from '../lib/api';
import type { PublicStudentProfile } from '../types';
import AvatarBadge from './AvatarBadge';
import ProfilePassportCard from './ProfilePassportCard';

interface StudentProfileModalProps {
  username: string | null;
  onClose: () => void;
  onOpenPassportTab: () => void;
}

export default function StudentProfileModal({
  username,
  onClose,
  onOpenPassportTab,
}: StudentProfileModalProps) {
  const [profile, setProfile] = useState<PublicStudentProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!username) {
      setProfile(null);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setProfile(null);
    fetchStudentProfile(username)
      .then((res) => {
        if (active) setProfile(res.profile);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'This student does not have a public profile yet.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  useEffect(() => {
    if (!username) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [username, onClose]);

  if (!username) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1A17]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-profile-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-2xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden shadow-xl">
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[#EFECE6]">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#3F5E3A]">
              Student Profile
            </p>
            <h2
              id="public-profile-title"
              className="font-serif text-xl font-semibold text-[#1F1A17] truncate"
            >
              @{username}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-9 h-9 rounded-lg border border-[#E5E2DC] flex items-center justify-center text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {loading ? (
            <p className="text-xs text-[#6B625B] py-10 text-center">Loading profile...</p>
          ) : error || !profile ? (
            <div className="rounded-xl bg-[#FAF9F6] border border-dashed border-[#D6CEC0] p-6 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#1F1A17]">No member profile yet</p>
              <p className="text-xs text-[#6B625B]">
                {error || 'Featured community posts don’t have a linked student booklet.'}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-4">
                <AvatarBadge avatar={profile.avatar} size="lg" />
                <div className="min-w-0 space-y-1">
                  <h3 className="font-serif text-xl font-semibold text-[#1F1A17] truncate">
                    {profile.username}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B625B]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={11} />
                      {profile.campus}
                    </span>
                    {profile.major && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap size={11} />
                        {profile.major}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar size={11} />
                      Joined{' '}
                      {new Date(profile.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#3F5E3A] tabular-nums">
                    {profile.postCount} {profile.postCount === 1 ? 'post' : 'posts'}
                    {profile.battleTeam ? ` · Team ${profile.battleTeam}` : ''}
                  </p>
                </div>
              </div>

              {profile.bio && (
                <p className="text-xs text-[#352E2A] leading-relaxed bg-[#FAF9F6] border border-[#ECE8E1] rounded-xl px-3.5 py-2.5 italic">
                  &ldquo;{profile.bio}&rdquo;
                </p>
              )}

              <ProfilePassportCard
                stamps={profile.stamps}
                unlockStats={profile.unlockStats}
                weeklyStreak={profile.weeklyStreak}
                onOpenPassport={() => {
                  onClose();
                  onOpenPassportTab();
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
