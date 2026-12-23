const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';


export async function createArtistProfile(artistData: any) {
  const payload = {
    ...artistData,
    is_approved: false,
  };
  const response = await fetch(`${API_BASE_URL}/api/artists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || 'Failed to create artist profile');
  }

  return response.json();
}

export async function getArtistBySlug(slug: string) {
  const response = await fetch(`${API_BASE_URL}/api/artists/${slug}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Artist not found');
  }

  return response.json();
}

export async function getPendingArtists() {
  const res = await fetch(`${API_BASE_URL}/api/artists/pending`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to fetch pending artists');
  }
  return res.json();
}

export async function approveArtist(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/artists/${id}/approve`, {
    method: 'PUT',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to approve artist');
  }
  return res.json();
}

export async function deleteArtist(slug: string, options?: { adminNotes?: string }) {
  const res = await fetch(`${API_BASE_URL}/api/artists/${slug}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ admin_notes: options?.adminNotes || null }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || 'Failed to delete artist');
  }
}

export async function updateArtist(slug: string, artistData: any) {
  const formData = new FormData();
  Object.entries(artistData || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === 'created_at' || key === 'updated_at' || key === 'deleted_at') return;
    formData.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
  });

  const res = await fetch(`${API_BASE_URL}/api/artists/${slug}`, {
    method: 'PUT',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || 'Failed to update artist');
  }
  return res.json();
}

export interface ProfileOwnershipClaim {
  id: number;
  profile_id: number;
  profile_slug: string;
  profile_name: string;
  profile_type: 'artist' | 'venue' | 'promoter';
  requester_email: string;
  requester_first_name?: string;
  requester_last_name?: string;
  relationship: string;
  evidence_url?: string | null;
  note?: string | null;
  profile_website?: string | null;
  profile_contact_email?: string | null;
}

export async function getPendingProfileOwnershipClaims(): Promise<ProfileOwnershipClaim[]> {
  const response = await fetch(`${API_BASE_URL}/api/artists/profile-claims/admin/pending`, {
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Unable to load ownership claims.');
  return response.json();
}

export async function reviewProfileOwnershipClaim(id: number, decision: 'approve' | 'decline', adminNotes: string) {
  const response = await fetch(`${API_BASE_URL}/api/artists/profile-claims/admin/${id}/review`, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, admin_notes: adminNotes }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || 'Unable to review this ownership claim.');
  }
  return response.json();
}
