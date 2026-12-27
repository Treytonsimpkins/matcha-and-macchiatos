import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ImagePlus, Lock, Sparkles, Trash2, X } from 'lucide-react';
import {
  KAWAII_CHARACTERS,
  STICKER_POSITIONS,
  getCharacterByKey,
  getCharacterProgressText,
  getStickerPositionMeta,
  isCharacterUnlocked,
} from '../catalog/characters';
import { CAMPUS_BUILDING_SUGGESTIONS } from '../catalog/drinks';
import { compressImageFile, createPost, isSafeHttpUrl, updatePost } from '../lib/api';
import type {
  CharacterKey,
  CharacterUnlockStats,
  CommunityPost,
  PostCampus,
  PostCategory,
  StickerPosition,
  StudentUser,
} from '../types';

interface PostModalProps {
  isOpen: boolean;
  user: StudentUser | null;
  unlockStats: CharacterUnlockStats;
  editingPost: CommunityPost | null;
  onClose: () => void;
  onSaved: (post: CommunityPost, isEdit: boolean) => void;
  onRequestAuth: () => void;
}

export default function PostModal({
  isOpen,
  user,
  unlockStats,
  editingPost,
  onClose,
  onSaved,
  onRequestAuth,
}: PostModalProps) {
  const [category, setCategory] = useState<Exclude<PostCategory, 'Weekly Prompt'>>('Study Spots');
  const [campus, setCampus] = useState<PostCampus>('Main Campus');
  const [location, setLocation] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [content, setContent] = useState('');
  const [image, setImage] = useState('');
  const [characterSticker, setCharacterSticker] = useState<CharacterKey | null>(null);
  const [stickerPosition, setStickerPosition] = useState<StickerPosition>('bottom-right');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingPost) {
      setCategory(editingPost.category === 'Weekly Prompt' ? 'Study Spots' : editingPost.category);
      setCampus(editingPost.campus);
      setLocation(editingPost.location);
      setMapUrl(editingPost.mapUrl);
      setContent(editingPost.content);
      setImage(editingPost.image);
      setCharacterSticker(editingPost.characterSticker ?? null);
      setStickerPosition(editingPost.stickerPosition ?? 'bottom-right');
    } else {
      setCategory('Study Spots');
      setCampus(
        user?.campus === 'Downtown Campus' ? 'Downtown Campus' : 'Main Campus'
      );
      setLocation('');
      setMapUrl('');
      setContent('');
      setImage('');
      setCharacterSticker(null);
      setStickerPosition('bottom-right');
    }
  }, [isOpen, editingPost, user]);

  if (!isOpen) return null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setImage(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (mapUrl.trim() && !isSafeHttpUrl(mapUrl)) {
      setError('Google Maps link must start with http:// or https://.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category,
        campus,
        location: location.trim(),
        mapUrl: mapUrl.trim(),
        image,
        characterSticker: image ? characterSticker : null,
        stickerPosition,
        content: content.trim(),
      };

      if (editingPost) {
        const res = await updatePost(editingPost.id, payload);
        onSaved(res.post, true);
      } else {
        const res = await createPost(payload);
        onSaved(res.post, false);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save post.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1A17]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E5E2DC] rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-xl">
        <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-7 pt-5 sm:pt-6 pb-4 border-b border-[#EFECE6] bg-white">
          <div className="min-w-0">
            <h2 id="post-modal-title" className="font-serif text-2xl font-semibold text-[#1F1A17]">
              {editingPost ? 'Edit Community Post' : 'Share a Spot or Brew'}
            </h2>
            <p className="text-xs text-[#6B625B] mt-1">
              {user
                ? `Posting as ${user.username}`
                : 'Sign into a student account to share with campus.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg border border-[#E5E2DC] flex items-center justify-center text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">

        {!user && !editingPost ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-[#6B625B] leading-relaxed">
              Create a free student account or sign in so your study spots, coffee notes, and meal
              trade tips stay linked to your profile—and you can edit or delete them anytime.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestAuth();
                }}
                className="flex-1 bg-[#3F5E3A] hover:bg-[#2F482B] text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
              >
                Create Account / Sign In
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-lg border border-[#E5E2DC] text-sm font-medium text-[#6B625B] hover:text-[#1F1A17]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#FBF4EF] border border-[#EBD1BF] text-xs font-medium text-[#7F411E]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="post-category" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Category
                </label>
                <select
                  id="post-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Exclude<PostCategory, 'Weekly Prompt'>)}
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2.5 text-sm text-[#1F1A17]"
                >
                  <option value="Study Spots">Study Spots</option>
                  <option value="Coffee Corner">Coffee Corner</option>
                  <option value="Meal Hacks">Meal Hacks</option>
                </select>
              </div>
              <div>
                <label htmlFor="post-campus" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                  Campus Area
                </label>
                <select
                  id="post-campus"
                  value={campus}
                  onChange={(e) => setCampus(e.target.value as PostCampus)}
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2.5 text-sm text-[#1F1A17]"
                >
                  <option value="Main Campus">Main Campus</option>
                  <option value="Downtown Campus">Downtown Campus</option>
                  <option value="Off-Campus">Off-Campus</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="post-location" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Building or Spot Name
              </label>
              <input
                id="post-location"
                type="text"
                list="campus-building-datalist"
                required
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. John Peace Library (JPL) 3rd Floor"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
              <datalist id="campus-building-datalist">
                {CAMPUS_BUILDING_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="post-mapurl" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Google Maps Link (Optional)
              </label>
              <input
                id="post-mapurl"
                type="url"
                maxLength={500}
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
              <p className="text-[11px] text-[#6B625B] mt-1">
                Leave blank to auto-generate a Maps search link from the building name.
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Your Photo (Optional, auto-compressed)
              </span>
              {image ? (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden border border-[#E5E2DC] aspect-[16/9] bg-[#F3F1EC]">
                    <img
                      src={image}
                      alt="Selected spot preview"
                      className="w-full h-full object-cover"
                    />
                    {characterSticker && (() => {
                      const stickerChar = getCharacterByKey(characterSticker);
                      const posMeta = getStickerPositionMeta(stickerPosition);
                      if (!stickerChar) return null;
                      return (
                        <div
                          className={`absolute ${posMeta.containerClass} ${posMeta.tiltClass} pointer-events-none`}
                        >
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-1 border border-[#E5DEC9] shadow-lg overflow-hidden">
                            <img
                              src={stickerChar.image}
                              alt={`${stickerChar.name} sticker`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover rounded-xl"
                            />
                          </div>
                        </div>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => {
                        setImage('');
                        setCharacterSticker(null);
                      }}
                      className="absolute top-2.5 right-2.5 z-10 bg-[#1F1A17]/85 hover:bg-[#1F1A17] text-white text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>

                  {/* Kawaii Photo Character Sticker Picker */}
                  <div className="rounded-xl bg-[#FCF9F2] border border-dashed border-[#D8D0C0] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C542B]">
                        <Sparkles size={13} />
                        Add Passport Character Sticker
                      </span>
                      {characterSticker && (
                        <button
                          type="button"
                          onClick={() => setCharacterSticker(null)}
                          className="text-[11px] font-medium text-[#6B625B] hover:text-[#1F1A17] underline underline-offset-2"
                        >
                          Remove sticker
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-0.5">
                      {KAWAII_CHARACTERS.map((char) => {
                        const unlocked =
                          isCharacterUnlocked(char.key, unlockStats) ||
                          editingPost?.characterSticker === char.key;
                        const selected = characterSticker === char.key;
                        return (
                          <button
                            key={char.key}
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              setCharacterSticker(selected ? null : char.key)
                            }
                            title={
                              unlocked
                                ? `Stamp ${char.name} on your photo`
                                : `Unlock: ${char.unlockLabel}`
                            }
                            className={`rounded-xl p-1.5 flex flex-col items-center gap-1 border transition-all ${
                              selected
                                ? `${char.accentBg} border-[#3F5E3A] ring-1 ring-[#3F5E3A]`
                                : unlocked
                                  ? 'bg-white border-[#E5E2DC] hover:border-[#C5BFB6]'
                                  : 'bg-[#F3F1EC] border-dashed border-[#D6CEC0] opacity-75 cursor-not-allowed'
                            }`}
                          >
                            <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-white">
                              <img
                                src={char.image}
                                alt={char.name}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full object-cover ${
                                  unlocked ? '' : 'grayscale opacity-45'
                                }`}
                              />
                              {!unlocked && (
                                <span className="absolute inset-0 flex items-center justify-center bg-[#1F1A17]/20">
                                  <Lock size={11} className="text-white" />
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-medium text-[#352E2A] leading-tight truncate w-full text-center">
                              {unlocked
                                ? char.name.split(' ')[0]
                                : getCharacterProgressText(char, unlockStats)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {characterSticker && (
                      <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                        <span className="text-[11px] font-medium text-[#6B625B]">
                          Corner placement
                        </span>
                        <div className="flex items-center gap-1 p-0.5 bg-[#EFEBE2] rounded-lg">
                          {STICKER_POSITIONS.map((pos) => (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => setStickerPosition(pos.id)}
                              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors whitespace-nowrap ${
                                stickerPosition === pos.id
                                  ? 'bg-white text-[#1F1A17] shadow-2xs'
                                  : 'text-[#6B625B] hover:text-[#1F1A17]'
                              }`}
                            >
                              {pos.shortLabel}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 border border-dashed border-[#CFC9BF] hover:border-[#3F5E3A] bg-[#FAF9F6] rounded-xl py-4 px-4 cursor-pointer transition-colors">
                  <ImagePlus size={18} className="text-[#6B625B]" />
                  <span className="text-xs font-medium text-[#6B625B]">
                    {compressing ? 'Compressing photo...' : 'Choose a photo from your device'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={compressing}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="post-content" className="text-xs font-medium text-[#1F1A17]">
                  Review &amp; Tips
                </label>
                <span className="text-[11px] text-[#6B625B] tabular-nums">
                  {content.length}/1200
                </span>
              </div>
              <textarea
                id="post-content"
                rows={4}
                required
                maxLength={1200}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share seating availability, outlet access, noise level, or how to order your favorite drink..."
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-lg border border-[#E5E2DC] text-sm font-medium text-[#6B625B] hover:text-[#1F1A17] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || compressing}
                className="bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white font-medium py-2.5 px-5 rounded-lg text-sm transition-colors"
              >
                {submitting
                  ? 'Saving...'
                  : editingPost
                    ? 'Save Changes'
                    : 'Publish Post'}
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
