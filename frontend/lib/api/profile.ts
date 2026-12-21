import { apiGet, apiPost, apiPut } from './client';
import { getProfileId } from './profile-id';

export type ProfileDto = {
  id: string;
  name: string;
  ageGroup: string;
  city: string;
  language: 'en' | 'hi';
  healthNotes: string | null;
  updatedAt: string;
};

export type ProfileInput = {
  name: string;
  ageGroup: string;
  city: string;
  language: 'en' | 'hi';
  healthNotes: string | null;
};

export type ConsentDto = {
  purpose: string;
  granted: boolean;
  recordedAt: string | null;
};

const idHeader = () => ({ 'X-Profile-Id': getProfileId() });

export const getProfile = () =>
  apiGet<ProfileDto>('/profile', { headers: idHeader() });

export const saveProfile = (input: ProfileInput) =>
  apiPut<ProfileDto, ProfileInput>('/profile', input, { headers: idHeader() });

export const getConsents = () =>
  apiGet<ConsentDto[]>('/profile/consent', { headers: idHeader() });

export const setConsent = (purpose: 'health_profile' | 'email_reminders' | 'analytics', granted: boolean) =>
  apiPost<ConsentDto, { purpose: string; granted: boolean }>(
    '/profile/consent',
    { purpose, granted },
    { headers: idHeader() },
  );
